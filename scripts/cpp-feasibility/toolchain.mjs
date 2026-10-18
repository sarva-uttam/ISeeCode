// Stage 7E/7F probes: the pinned YoWASP Clang package, the fixed compiler
// flags and limits, and preparation of the files the browser loads. Shared by
// run.mjs (desktop probe) and device-review.mjs (real-device review).

import { readFile, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { gzipSync, brotliCompressSync, constants as zlib } from "node:zlib";
import { readWasmMemoryLimits, setWasmMemoryMaximum } from "../../ui/js/run/wasmMemory.js";

export const PACKAGE = "@yowasp/clang";
export const VERSION = "22.0.0-git20542-10"; // reports clang 22.1.0 (YoWASP llvm-project 9560ae0f)
export const INTEGRITY = "sha512-V31/z9GrJECKeACTDUyvg2llbEUiFi3bxtL5HSg7H/6sydSxdI/AoVAD9F5ozrfLjotWl0B9rghR87m+DUM/zg==";
export const PROGRAM_MAX_PAGES = 1024; // 64 MiB for the compiled program

// Learners control only the source; these flags are fixed by the host.
export const COMPILE_ARGS = [
  "clang++", "-std=c++17", "-O1", "-fno-exceptions", "-fno-color-diagnostics", "-ferror-limit=20",
  // Clang's defaults (1024) let deep instantiation overflow the browser's
  // stack inside the compiler before Clang reports its own error. Measured:
  // in Chromium 192 and 256 still crash the compiler; 128 is a normal error
  // in both browsers (the template-depth section).
  "-ftemplate-depth=128", "-fbracket-depth=256",
  // Trapping sanitizers (no runtime library) stop out-of-bounds array
  // indexing, signed overflow and integer division by zero. They do not stop
  // a null pointer write: WebAssembly has no null page, so it succeeds
  // silently (the runtime-failures section).
  "-fsanitize=undefined", "-fsanitize-trap=undefined",
  `-Wl,--max-memory=${PROGRAM_MAX_PAGES * 65536}`, "-Wl,-z,stack-size=1048576", "-Wl,--stack-first",
  // wasm-ld links a program with no main (wasi-libc refers to it weakly) and
  // it then traps; exporting main lets the frame report a link error instead.
  "-Wl,--export-if-defined=main,--export-if-defined=__main_argc_argv",
];
// Every WASI preview 1 function. Only standard streams, arguments, clocks,
// random and exit are implemented; the rest answer an error (ENOSYS), and with
// no preopened directory there is no file system to reach. Anything not in
// this list (another module, or an unknown name) is refused before running.
export const ALLOWED_IMPORTS = ["args_get", "args_sizes_get", "environ_get", "environ_sizes_get", "clock_res_get", "clock_time_get", "fd_advise", "fd_allocate", "fd_close", "fd_datasync", "fd_fdstat_get", "fd_fdstat_set_flags", "fd_fdstat_set_rights", "fd_filestat_get", "fd_filestat_set_size", "fd_filestat_set_times", "fd_pread", "fd_prestat_get", "fd_prestat_dir_name", "fd_pwrite", "fd_read", "fd_readdir", "fd_renumber", "fd_seek", "fd_sync", "fd_tell", "fd_write", "path_create_directory", "path_filestat_get", "path_filestat_set_times", "path_link", "path_open", "path_readlink", "path_remove_directory", "path_rename", "path_symlink", "path_unlink_file", "poll_oneoff", "proc_exit", "proc_raise", "random_get", "sched_yield", "sock_accept", "sock_recv", "sock_send", "sock_shutdown"];

// Compiled with every program: reports a failed allocation to the host (the
// standard library is built without exceptions, so std::bad_alloc can't be
// thrown and a failure would otherwise be an anonymous trap).
export const SUPPORT = `#include <cstdlib>
#include <new>
extern "C" __attribute__((import_module("iseecode"), import_name("out_of_memory"))) void iseecode_out_of_memory(std::size_t);
void* operator new(std::size_t n) {
    if (void* p = std::malloc(n ? n : 1)) return p;
    iseecode_out_of_memory(n);
    __builtin_trap();
}
void* operator new[](std::size_t n) { return ::operator new(n); }
`;
export const LIMITS = { compileDeadlineMs: 20000, runDeadlineMs: 2000, outputBytes: 64 * 1024, diagnosticsBytes: 16 * 1024 };

export async function ensurePackage() {
  const dir = join(tmpdir(), `iseecode-yowasp-clang-${VERSION}`);
  const pkg = join(dir, "package");
  if (existsSync(join(pkg, "gen", "llvm.core.wasm"))) return pkg;
  await mkdir(dir, { recursive: true });
  const tgz = execFileSync("npm", ["pack", "--silent", `${PACKAGE}@${VERSION}`], { cwd: dir, encoding: "utf8" }).trim().split("\n").pop();
  const actual = "sha512-" + createHash("sha512").update(await readFile(join(dir, tgz))).digest("base64");
  if (actual !== INTEGRITY) throw new Error(`${PACKAGE} tarball integrity mismatch: ${actual}`);
  execFileSync("tar", ["-xzf", tgz], { cwd: dir });
  return pkg;
}

// The bundle is an ES module only because of import.meta.url and its export
// list; Chromium refuses module workers in an opaque-origin frame, so both
// are rewritten into a classic script (no build tool needed).
// capPages: the compiler's memory maximum in 64 KiB pages. With gzip, a .gz
// copy of each file is written as well (GitHub Pages serves gzip, not Brotli).
export async function prepare(pkg, capPages, { gzip = false } = {}) {
  const out = join(pkg, `prepared-${capPages}`);
  await mkdir(out, { recursive: true });
  let bundle = await readFile(join(pkg, "gen", "bundle.js"), "utf8");
  const exportBlock = /export \{\s*Exit,\s*commands,\s*runClang,\s*runLLVM,\s*version\s*\};\s*$/;
  if (!exportBlock.test(bundle)) throw new Error("unexpected bundle export block");
  bundle = bundle.replace(exportBlock, "self.ISeeCodeClang = { Exit, commands, runClang, runLLVM, version };\n");
  const metaCount = bundle.split("import.meta.url").length - 1;
  bundle = bundle.replaceAll("import.meta.url", '"https://clang.invalid/gen/bundle.js"');
  await writeFile(join(out, "clang-classic.js"), bundle);
  const original = await readFile(join(pkg, "gen", "llvm.core.wasm"));
  const originalLimits = readWasmMemoryLimits(original);
  const capped = setWasmMemoryMaximum(original, capPages).bytes;
  await writeFile(join(out, "llvm.core.wasm"), capped);
  for (const f of ["llvm.core2.wasm", "llvm.core3.wasm", "llvm.core4.wasm", "llvm-resources.tar"]) await writeFile(join(out, f), await readFile(join(pkg, "gen", f)));
  const files = {};
  const sizes = {};
  for (const name of ["clang-classic.js", "llvm.core.wasm", "llvm.core2.wasm", "llvm.core3.wasm", "llvm.core4.wasm", "llvm-resources.tar"]) {
    const body = await readFile(join(out, name));
    const digest = createHash("sha256").update(body).digest();
    // Relative to the probe page, so it works under any path prefix.
    files[name === "clang-classic.js" ? "loader" : name] = { path: `clang/${name}`, sha256: digest.toString("hex"), integrity: `sha256-${digest.toString("base64")}` };
    const gz = gzipSync(body, { level: 9 });
    if (gzip) await writeFile(join(out, `${name}.gz`), gz);
    sizes[name] = { bytes: body.length, gzip9: gz.length, brotli11: brotliCompressSync(body, { params: { [zlib.BROTLI_PARAM_QUALITY]: 11, [zlib.BROTLI_PARAM_SIZE_HINT]: body.length } }).length };
  }
  return { dir: out, manifest: { files }, sizes, importMetaRewrites: metaCount, compilerMemory: { original: { min: originalLimits.min, max: originalLimits.max }, capped: capPages } };
}

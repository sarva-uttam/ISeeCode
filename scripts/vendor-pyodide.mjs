#!/usr/bin/env node
// Reproduces ui/vendor/pyodide/ (the Python runtime used by Run) from its
// upstream sources. Not part of the app build: run it only to verify or
// update the vendored files, then review the diff and the printed checksums.
//
//   node scripts/vendor-pyodide.mjs [output-dir]
//
// 1. Downloads pyodide@314.0.7 with `npm pack` and checks the tarball against
//    the registry's published sha512 integrity, then checks the SHA-256 of
//    every file used against the values recorded below.
// 2. Bundles pyodide.mjs + pyodide.asm.mjs into one classic script with a
//    pinned esbuild (build tool only; Chromium refuses module workers in an
//    opaque-origin sandboxed frame, so the loader can't be an ES module).
// 3. Caps the WebAssembly memory maximum of pyodide.asm.wasm at 1024 pages
//    (64 MiB). The original declares 65536 pages (4 GiB) inside the module;
//    only that field changes (same LEB128 width, so no offsets move). The
//    structure is parsed and checked before and after (ui/js/run/wasmMemory.js).
// 4. Copies python_stdlib.zip byte-for-byte.
// 5. Downloads the licence notices of every component in the binary from
//    pinned tags or commits, each checked against a recorded SHA-256, and
//    extracts CPython's licence files from its signed-release tarball
//    (checked against the SHA-256 recorded in python.org's sigstore bundle).
// 6. Prints the SHA-256 of each output for ui/js/run/runtimeManifest.js.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { readWasmMemoryLimits, setWasmMemoryMaximum } from "../ui/js/run/wasmMemory.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(process.argv[2] || join(ROOT, "ui/vendor/pyodide"));

const VERSION = "314.0.7";
const INTEGRITY = "sha512-0YvXxEhfEdpLfb/XkM2BFAeMROq0iMUX2bzzH9pOttyMcWkwq+HbE5uyuGD82LN7y2q+SNvi/6V5JEsOlD2R1A==";
const ESBUILD = "esbuild@0.28.2";
const MEMORY = { min: 480, originalMax: 65536, cappedMax: 1024 };
const ORIGINAL = {
  "pyodide.asm.wasm": "cc36e3cab04fdfc9a63ff13eb52eae2b911bf46c025cc7b281f394bd3de1d5e6",
  "python_stdlib.zip": "fa1957e5777068fc4f7437f96d860ae2fbe9c19732ba06c84e004ec16dd7dd7a",
  "pyodide.mjs": "6f1d60f7bf529beb300f0f47983c921d3982363640ba20af0e38efdddbc66109",
  "pyodide.asm.mjs": "f7cdc8ece80678ceb712f8e65ebe6d3a83203a180c399865f49612a051693635",
};

// Licence notices: [output name, URL, SHA-256]. Versions and commits are the
// ones Pyodide 314.0.7's build pins (Makefile.envs, cpython/Makefile) and the
// Emscripten 5.0.3 ports it links (zlib 1.3.1, bzip2 1.0.6).
const NOTICES = [
  ["pyodide-LICENSE.txt", "https://raw.githubusercontent.com/pyodide/pyodide/314.0.7/LICENSE", "1f256ecad192880510e84ad60474eab7589218784b9a50bc7ceee34c2b91f1d5"],
  ["hiwire-LICENSE.txt", "https://raw.githubusercontent.com/pyodide/hiwire/6a1e67280a15d929ebeceee54a6358c9c8d5f697/LICENSE", "1f256ecad192880510e84ad60474eab7589218784b9a50bc7ceee34c2b91f1d5"],
  ["emscripten-LICENSE.txt", "https://raw.githubusercontent.com/emscripten-core/emscripten/5.0.3/LICENSE", "620a78084fc7ca97c0b5dea9abf891f3ffcadfdbf305276f099c9c4e12fc1d86"],
  ["musl-COPYRIGHT.txt", "https://raw.githubusercontent.com/emscripten-core/emscripten/5.0.3/system/lib/libc/musl/COPYRIGHT", "f9bc4423732350eb0b3f7ed7e91d530298476f8fec0c6c427a1c04ade22655af"],
  ["libcxx-LICENSE.txt", "https://raw.githubusercontent.com/emscripten-core/emscripten/5.0.3/system/lib/libcxx/LICENSE.TXT", "539dd7aed86e8a4f12cbdd0e6c50c189c7d74847e4fecc64ce2c6ee3a01da38b"],
  ["libcxxabi-LICENSE.txt", "https://raw.githubusercontent.com/emscripten-core/emscripten/5.0.3/system/lib/libcxxabi/LICENSE.TXT", "e2b35be49f7284a45b7baca8fc7b3ab7440e7902392b2528a457816b5bb2a15c"],
  ["compiler-rt-LICENSE.txt", "https://raw.githubusercontent.com/emscripten-core/emscripten/5.0.3/system/lib/compiler-rt/LICENSE.TXT", "1a8f1058753f1ba890de984e48f0242a3a5c29a6a8f2ed9fd813f36985387e8d"],
  ["libffi-LICENSE.txt", "https://raw.githubusercontent.com/libffi/libffi/f08493d249d2067c8b3207ba46693dd858f95db3/LICENSE", "2c9c2acb9743e6b007b91350475308aee44691d96aa20eacef8e199988c8c388"],
  ["zstd-LICENSE.txt", "https://raw.githubusercontent.com/python/cpython-source-deps/zstd-1.5.7/LICENSE", "7055266497633c9025b777c78eb7235af13922117480ed5c674677adc381c9d8"],
  ["xz-COPYING.txt", "https://raw.githubusercontent.com/xz-mirror/xz/v5.2.2/COPYING", "c4f8e14fafe458d84808a4cd8b69f94673ebe2bf8fc992291629a69ac12218f8"],
  ["zlib-LICENSE.txt", "https://raw.githubusercontent.com/madler/zlib/v1.3.1/LICENSE", "845efc77857d485d91fb3e0b884aaa929368c717ae8186b66fe1ed2495753243"],
  ["bzip2-LICENSE.txt", "https://raw.githubusercontent.com/emscripten-ports/bzip2/1.0.6/LICENSE", "4919cfb14a73cd64fcef67b107613970cf1659a09aa675dba31314f373bc7204"],
];
const CPYTHON = {
  url: "https://www.python.org/ftp/python/3.14.2/Python-3.14.2.tar.xz",
  sha256: "ce543ab854bc256b61b71e9b27f831ffd1bfd60a479d639f8be7f9757cf573e9",
  files: [
    ["Python-3.14.2/LICENSE", "cpython-LICENSE.txt", "b0e25a78cffb43f4d92de8b61ccfa1f1f98ecbc22330b54b5251e7b6ba010231"],
    ["Python-3.14.2/Doc/license.rst", "cpython-license.rst", "c695d550b135e53e38807e76496d1db17d22c40e461d1f3f354c86188d3305dd"],
  ],
};

const sha256 = (data) => createHash("sha256").update(data).digest("hex");
const check = (label, data, expected) => {
  const actual = sha256(data);
  if (expected && actual !== expected) throw new Error(`${label}: SHA-256 ${actual}, expected ${expected}`);
  return actual;
};
async function download(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

const work = mkdtempSync(join(tmpdir(), "iseecode-pyodide-"));
try {
  // 1. The npm package.
  const tgz = execFileSync("npm", ["pack", "--silent", `pyodide@${VERSION}`], { cwd: work, encoding: "utf8" }).trim();
  const integrity = "sha512-" + createHash("sha512").update(readFileSync(join(work, tgz))).digest("base64");
  if (integrity !== INTEGRITY) throw new Error(`pyodide@${VERSION} integrity mismatch: ${integrity}`);
  console.log(`verified pyodide@${VERSION} (${integrity})`);
  execFileSync("tar", ["-xzf", tgz], { cwd: work });
  const pkg = join(work, "package");
  const originals = {};
  for (const [name, expected] of Object.entries(ORIGINAL)) originals[name] = check(name, readFileSync(join(pkg, name)), expected);

  // 2. The classic-script bundle.
  writeFileSync(join(pkg, "entry.mjs"), 'import { loadPyodide } from "./pyodide.mjs";\nimport createPyodideModule from "./pyodide.asm.mjs";\nglobalThis.ISeeCodePyodide = { loadPyodide, createPyodideModule };\n');
  execFileSync("npx", ["--yes", ESBUILD, "entry.mjs", "--bundle", "--format=iife", "--platform=browser", "--target=es2022", "--external:node:*", "--external:ws", "--legal-comments=inline", "--log-level=error", "--outfile=pyodide-runtime.js"], { cwd: pkg });

  // 3. The memory cap, prepared once here (not rewritten in the browser).
  const original = readFileSync(join(pkg, "pyodide.asm.wasm"));
  const limits = readWasmMemoryLimits(original);
  if (limits.min !== MEMORY.min || limits.max !== MEMORY.originalMax || !limits.exported) throw new Error(`unexpected memory limits in the original binary: ${JSON.stringify(limits)}`);
  const capped = setWasmMemoryMaximum(original, MEMORY.cappedMax);
  const changed = [];
  for (let k = 0; k < original.length; k++) if (original[k] !== capped.bytes[k]) changed.push(k);
  if (capped.bytes.length !== original.length || changed.some((k) => k < limits.maxOffset || k >= limits.maxOffset + limits.maxWidth)) throw new Error("the rewrite touched other bytes");
  new WebAssembly.Module(capped.bytes); // still a valid module
  console.log(`memory: min ${limits.min} pages, max ${limits.max} → ${capped.after.max} pages; ${changed.length} byte(s) changed at offset ${limits.maxOffset}`);

  mkdirSync(join(OUT, "licenses"), { recursive: true });
  writeFileSync(join(OUT, "pyodide-capped.asm.wasm"), capped.bytes);
  copyFileSync(join(pkg, "pyodide-runtime.js"), join(OUT, "pyodide-runtime.js"));
  copyFileSync(join(pkg, "python_stdlib.zip"), join(OUT, "python_stdlib.zip"));

  // 5. Licence notices.
  for (const [file, url, expected] of NOTICES) {
    const body = await download(url);
    check(file, body, expected);
    writeFileSync(join(OUT, "licenses", file), body);
  }
  const cpython = await download(CPYTHON.url);
  check("Python-3.14.2.tar.xz", cpython, CPYTHON.sha256);
  writeFileSync(join(work, "cpython.tar.xz"), cpython);
  execFileSync("tar", ["-xJf", "cpython.tar.xz", ...CPYTHON.files.map(([from]) => from)], { cwd: work });
  for (const [from, file, expected] of CPYTHON.files) {
    const body = readFileSync(join(work, from));
    check(file, body, expected);
    writeFileSync(join(OUT, "licenses", file), body);
  }

  // 6. Checksums.
  console.log("\nOriginal files (npm package):");
  for (const [name, hash] of Object.entries(originals)) console.log(`  ${hash}  ${name}`);
  console.log("\nVendored files (copy into ui/js/run/runtimeManifest.js and ui/vendor/pyodide/README.md):");
  for (const name of ["pyodide-runtime.js", "pyodide-capped.asm.wasm", "python_stdlib.zip"]) {
    const body = readFileSync(join(OUT, name));
    console.log(`  ${sha256(body)}  ${name} (${body.length} bytes)`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

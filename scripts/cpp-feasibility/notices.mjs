// Stage 8A: assembles the licence and notice bundle for the pinned YoWASP
// Clang toolchain from primary upstream sources at the exact revisions the
// toolchain was built from, and checks every file against a pinned SHA-256.
// Not production code; nothing is vendored. Writes to a temporary folder.
//
//   node scripts/cpp-feasibility/notices.mjs [--out DIR]
//
// Any download failure or checksum mismatch fails the run (exit 1). For
// source files whose notice is in the file itself, only the leading comment
// comments near the top are copied into the bundle.

import { mkdir, writeFile, readFile } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { VERSION } from "./toolchain.mjs";

const args = process.argv.slice(2);
const OUT = args.includes("--out") ? args[args.indexOf("--out") + 1] : join(tmpdir(), `iseecode-cpp-notices-${VERSION}`);

const LLVM = "https://raw.githubusercontent.com/llvm/llvm-project/4434dabb69916856b824f68a64b029c67175e532"; // llvmorg-22.1.0
const WASI_LIBC = "https://raw.githubusercontent.com/WebAssembly/wasi-libc/2fc32bc81b9f07f8d9525edea59bfbaf760c06d6"; // wasi-sdk-31/32 tags
const YOWASP = "https://codeberg.org/YoWASP/clang/raw/commit/409b7dfdbd5e"; // release commit of the npm version
const JCO = "https://raw.githubusercontent.com/bytecodealliance/jco/63e64159ff626ab6b2bc0f936161d5d60500a03c"; // jco-v1.15.1
const WASMTIME = "https://raw.githubusercontent.com/bytecodealliance/wasmtime/4b6e96151f53705fc8c245e5d8efef31b0637eed"; // jco's submodule

// where: which shipped file contains the component. kind: "file" (whole
// licence file) or "header" (comments at the top of a source file).
const NOTICES = [
  { component: "YoWASP Clang packaging (lib/api.js in bundle.js)", where: "bundle.js", kind: "file", url: `${YOWASP}/LICENSE.txt`, sha256: "65c6633c2c9effa87f95bfe794d5da07bd3faab2814e4a0a15883e28ec4e543f", licence: "Apache-2.0 (repository LICENSE.txt)" },
  { component: "YoWASP Clang npm README (states the package licence)", where: "package README.md", kind: "file", url: `${YOWASP}/npmjs/README.md`, sha256: "7af9b70e5cc298f4bbcf20788d4e49beb118cc804391fb51c66de1cc270f7480", licence: "states Apache-2.0; package.json says ISC" },
  { component: "@yowasp/runtime 11.0.67 (WASI host in bundle.js)", where: "bundle.js", kind: "npm", spec: "@yowasp/runtime@11.0.67", path: "package/LICENSE.txt", integrity: "sha512-NX7uK0sm5yXCTUD2O7KzyocwNEtQnloCGjPWYX8Cs6OXIA8Y3rgnkwfH6krvryqYFkSuBfJ3fLrKmxopwLOQFw==", sha256: "dfc801f3db426280b60a2808c56b944e48f66025a2fcdd60826ae43084351800", licence: "ISC" },
  { component: "nanotar 0.2.1 (tar reader in bundle.js)", where: "bundle.js", kind: "npm", spec: "nanotar@0.2.1", path: "package/LICENSE", integrity: "sha512-MUrzzDUcIOPbv7ubhDV/L4CIfVTATd9XhDE2ixFeCrM5yp9AlzUpn91JrnN0HD6hksdxvz9IW9aKANz0Bta0GA==", sha256: "46231df5a7733c3f52f11b71f3df61813007745b62b09031acfb45fb42d75082", licence: "MIT" },
  { component: "jco 1.15.1 generated bindings and core3/core4 shims", where: "bundle.js, llvm.core3.wasm, llvm.core4.wasm", kind: "file", url: `${JCO}/LICENSE`, sha256: "268872b9816f90fd8e85db5a28d33f8150ebb8dd016653fb39ef1f94f2686bc5", licence: "Apache-2.0 WITH LLVM-exception" },
  { component: "WASI preview 1 component adapter (wasmtime, committed in jco)", where: "llvm.core2.wasm", kind: "file", url: `${WASMTIME}/LICENSE`, sha256: "268872b9816f90fd8e85db5a28d33f8150ebb8dd016653fb39ef1f94f2686bc5", licence: "Apache-2.0 WITH LLVM-exception" },
  { component: "LLVM 22.1.0", where: "llvm.core.wasm", kind: "file", url: `${LLVM}/llvm/LICENSE.TXT`, sha256: "8d85c1057d742e597985c7d4e6320b015a9139385cff4cbae06ffc0ebe89afee", licence: "Apache-2.0 WITH LLVM-exception; legacy NCSA" },
  { component: "Clang 22.1.0", where: "llvm.core.wasm; resource headers in llvm-resources.tar", kind: "file", url: `${LLVM}/clang/LICENSE.TXT`, sha256: "ebcd9bbf783a73d05c53ba4d586b8d5813dcdf3bbec50265860ccc885e606f47", licence: "Apache-2.0 WITH LLVM-exception; legacy NCSA" },
  { component: "LLD 22.1.0", where: "llvm.core.wasm", kind: "file", url: `${LLVM}/lld/LICENSE.TXT`, sha256: "f7891568956e34643eb6a0db1462db30820d40d7266e2a78063f2fe233ece5a0", licence: "Apache-2.0 WITH LLVM-exception; legacy NCSA" },
  { component: "Henry Spencer regex (llvm/lib/Support)", where: "llvm.core.wasm", kind: "file", url: `${LLVM}/llvm/lib/Support/COPYRIGHT.regex`, sha256: "0424e57d4303164dc59a8509c20dae0518b853692e5c2b0e98b11816fdbc97c7", licence: "BSD-style (Spencer; Regents of the University of California)" },
  { component: "strlcpy (Todd C. Miller, llvm/lib/Support/regstrlcpy.c)", where: "llvm.core.wasm", kind: "header", url: `${LLVM}/llvm/lib/Support/regstrlcpy.c`, sha256: "b717e3355fdca040c161a7a179de9db1c9253da6519e60b77a074cbf5f7d423f", licence: "ISC-style" },
  { component: "BLAKE3 (llvm/lib/Support/BLAKE3)", where: "llvm.core.wasm", kind: "file", url: `${LLVM}/llvm/lib/Support/BLAKE3/LICENSE`, sha256: "6a94bedb8b707ed97f6e310d0d015ab14e0683ffa0a612b02958581b9cc9fc0e", licence: "CC0-1.0 or Apache-2.0" },
  { component: "xxHash (llvm/lib/Support/xxhash.cpp)", where: "llvm.core.wasm", kind: "header", url: `${LLVM}/llvm/lib/Support/xxhash.cpp`, sha256: "b47e89a65e40f34c7e336a58f1902c958b7bd90b3370bd497c8cb788eb40c2d4", licence: "BSD-2-Clause" },
  { component: "ConvertUTF (Unicode, Inc.)", where: "llvm.core.wasm", kind: "header", url: `${LLVM}/llvm/lib/Support/ConvertUTF.cpp`, sha256: "85455b58238689b379a28e7a784b1097e1c63e9b08bcd9617dbd5b1f57f663eb", licence: "Unicode licence (in file)" },
  { component: "Unicode name data (UnicodeNameToCodepointGenerated.cpp)", where: "llvm.core.wasm", kind: "header", url: `${LLVM}/llvm/lib/Support/UnicodeNameToCodepointGenerated.cpp`, sha256: "fdb2e6c531a8f82d2a6ef70b918abd598724fa109f93d4281f1ea1a1f9767f36", licence: "Unicode licence (in file)" },
  { component: "MD5 (Alexander Peslyak, llvm/lib/Support/MD5.cpp)", where: "llvm.core.wasm", kind: "header", url: `${LLVM}/llvm/lib/Support/MD5.cpp`, sha256: "7b7e82f5508a7d5551b78a1140b1d6aa9cba87282168219743cb6377cd5f9acd", licence: "public domain, with a permissive fallback" },
  { component: "libc++ 22.1.0", where: "llvm-resources.tar; linked into learner programs; wasi-sdk 29 copy in llvm.core.wasm", kind: "file", url: `${LLVM}/libcxx/LICENSE.TXT`, sha256: "539dd7aed86e8a4f12cbdd0e6c50c189c7d74847e4fecc64ce2c6ee3a01da38b", licence: "Apache-2.0 WITH LLVM-exception; legacy NCSA/MIT" },
  { component: "libc++abi 22.1.0", where: "llvm-resources.tar; linked into learner programs; wasi-sdk 29 copy in llvm.core.wasm", kind: "file", url: `${LLVM}/libcxxabi/LICENSE.TXT`, sha256: "e2b35be49f7284a45b7baca8fc7b3ab7440e7902392b2528a457816b5bb2a15c", licence: "Apache-2.0 WITH LLVM-exception; legacy NCSA/MIT" },
  { component: "compiler-rt builtins 22.1.0", where: "llvm-resources.tar; linked into learner programs; wasi-sdk 29 copy in llvm.core.wasm", kind: "file", url: `${LLVM}/compiler-rt/LICENSE.TXT`, sha256: "1a8f1058753f1ba890de984e48f0242a3a5c29a6a8f2ed9fd813f36985387e8d", licence: "Apache-2.0 WITH LLVM-exception; legacy NCSA/MIT" },
  { component: "wasi-libc", where: "llvm-resources.tar; linked into learner programs; wasi-sdk 29 copy in llvm.core.wasm", kind: "file", url: `${WASI_LIBC}/LICENSE`, sha256: "2711a8b5a5cdfef0e639f96c1aca12ae23d7d64a02d0507f1bdf14d2b27bbc3a", licence: "Apache-2.0 WITH LLVM-exception, Apache-2.0, MIT" },
  { component: "wasi-libc: Apache-2.0", where: "as above", kind: "file", url: `${WASI_LIBC}/LICENSE-APACHE`, sha256: "a60eea817514531668d7e00765731449fe14d059d3249e0bc93b36de45f759f2", licence: "Apache-2.0" },
  { component: "wasi-libc: Apache-2.0 WITH LLVM-exception", where: "as above", kind: "file", url: `${WASI_LIBC}/LICENSE-APACHE-LLVM`, sha256: "268872b9816f90fd8e85db5a28d33f8150ebb8dd016653fb39ef1f94f2686bc5", licence: "Apache-2.0 WITH LLVM-exception" },
  { component: "wasi-libc: MIT", where: "as above", kind: "file", url: `${WASI_LIBC}/LICENSE-MIT`, sha256: "23f18e03dc49df91622fe2a76176497404e46ced8a715d9d2b67a7446571cca3", licence: "MIT" },
  { component: "musl (in wasi-libc)", where: "as above", kind: "file", url: `${WASI_LIBC}/libc-top-half/musl/COPYRIGHT`, sha256: "f9bc4423732350eb0b3f7ed7e91d530298476f8fec0c6c427a1c04ade22655af", licence: "MIT (with listed public-domain parts)" },
  { component: "cloudlibc (in wasi-libc)", where: "as above", kind: "file", url: `${WASI_LIBC}/libc-bottom-half/cloudlibc/LICENSE`, sha256: "c8b789cf5a746611e6300a0cc7750dbf92b61912a709d04e639245f7290656d0", licence: "BSD-2-Clause" },
  { component: "musl-fts (in wasi-libc)", where: "as above", kind: "file", url: `${WASI_LIBC}/fts/musl-fts/COPYING`, sha256: "55af87e4017668f54467a3380e7ebbac5e672d8c763bfe95e6fc882a6fdc4046", licence: "BSD-3-Clause" },
  { component: "dlmalloc (wasi-libc's default allocator)", where: "as above", kind: "header", url: `${WASI_LIBC}/dlmalloc/src/malloc.c`, sha256: "9e7ce51d813331ae87ef235f6ca2d5ce2167692e30bb51a173513e3754a67f8f", licence: "CC0 / public domain (in file)" },
  { component: "emmalloc (optional wasi-libc allocator)", where: "as above, if selected at build", kind: "header", url: `${WASI_LIBC}/emmalloc/emmalloc.c`, sha256: "c5b52c424c9101ba9b2d1338997e1758c9fdf369ab0450d9b72e9544fe482166", licence: "MIT or NCSA (in file)" },
];

const sha256 = (b) => createHash("sha256").update(b).digest("hex");

// The comments near the top of a source file (a licence can follow the
// project's own header in a second comment), at most 120 lines.
function leadingComments(text) {
  const out = [];
  let inBlock = false;
  for (const line of text.split("\n").slice(0, 220)) {
    const t = line.trim();
    if (inBlock || t.startsWith("/*")) {
      out.push(line);
      inBlock = inBlock ? !t.includes("*/") : !t.slice(2).includes("*/");
    } else if (t.startsWith("//")) out.push(line);
    if (out.length >= 120) break;
  }
  return out.join("\n").trim();
}

async function fetchBytes(n, work) {
  if (n.kind !== "npm") {
    for (let attempt = 1; ; attempt++) {
      try {
        const res = await fetch(n.url);
        if (!res.ok) throw new Error(`${n.url}: HTTP ${res.status}`);
        return Buffer.from(await res.arrayBuffer());
      } catch (error) {
        if (attempt >= 3) throw error;
        await new Promise((r) => setTimeout(r, 2000 * attempt));
      }
    }
  }
  const tgz = execFileSync("npm", ["pack", "--silent", n.spec], { cwd: work, encoding: "utf8" }).trim().split("\n").pop();
  const integrity = "sha512-" + createHash("sha512").update(await readFile(join(work, tgz))).digest("base64");
  if (integrity !== n.integrity) throw new Error(`${n.spec}: tarball integrity mismatch ${integrity}`);
  return execFileSync("tar", ["-xzOf", tgz, n.path], { cwd: work });
}

await mkdir(join(OUT, "files"), { recursive: true });
const work = join(OUT, "npm");
await mkdir(work, { recursive: true });
const report = [];
let failed = false;
const parts = [`Third-party notices for the YoWASP Clang toolchain @yowasp/clang@${VERSION}`, "Assembled by scripts/cpp-feasibility/notices.mjs from pinned upstream revisions. Not a legal review.", ""];
for (const [i, n] of NOTICES.entries()) {
  try {
    const bytes = await fetchBytes(n, work);
    const actual = sha256(bytes);
    if (actual !== n.sha256) throw new Error(`checksum mismatch: ${actual}`);
    const text = n.kind === "header" ? leadingComments(bytes.toString("utf8")) : bytes.toString("utf8");
    const name = `${String(i + 1).padStart(2, "0")}-${(n.url || n.spec).split("/").slice(-2).join("-").replace(/[^A-Za-z0-9._-]/g, "_")}.txt`;
    await writeFile(join(OUT, "files", name), text);
    parts.push("=".repeat(78), n.component, `Shipped in: ${n.where}`, `Licence: ${n.licence}`, `Source: ${n.url || `${n.spec} ${n.path}`}`, `SHA-256 of source file: ${n.sha256}`, "=".repeat(78), "", text, "");
    report.push({ component: n.component, ok: true, bytes: bytes.length, extracted: text.length });
  } catch (error) {
    failed = true;
    report.push({ component: n.component, ok: false, error: String(error.message || error) });
  }
}
await writeFile(join(OUT, "THIRD-PARTY-NOTICES.txt"), parts.join("\n"));
console.log(JSON.stringify({ out: OUT, files: report.length, failed, report }, null, 2));
process.exit(failed ? 1 : 0);

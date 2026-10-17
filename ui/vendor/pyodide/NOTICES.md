# Third-party notices: the Python runtime

The files in this folder contain software by others. Their licences are in
[`licenses/`](licenses/), each downloaded from the pinned upstream tag or
commit named below and checked against the SHA-256 recorded here (by
`scripts/vendor-pyodide.mjs`). Pyodide's own licence (MPL-2.0) does **not**
cover every component, so each is listed separately.

This list was built from Pyodide 314.0.7's build files (`Makefile.envs`,
`cpython/Makefile`, `cpython/Setup.local`) and checked against the strings
in the binary. It is a good-faith record, not legal advice.

## In `pyodide-capped.asm.wasm`, `pyodide-runtime.js` and `python_stdlib.zip`

| Component | Version | Licence | Notice file | SHA-256 of notice | Source of notice |
|---|---|---|---|---|---|
| Pyodide (runtime, loader, `_pyodide` Python package) | 314.0.7 | MPL-2.0 | `pyodide-LICENSE.txt` | `1f256ecad192880510e84ad60474eab7589218784b9a50bc7ceee34c2b91f1d5` | github.com/pyodide/pyodide, tag `314.0.7`, `LICENSE` |
| hiwire (Pyodide's JavaScript reference table) | commit `6a1e672` | MPL-2.0 | `hiwire-LICENSE.txt` | `1f256ecad192880510e84ad60474eab7589218784b9a50bc7ceee34c2b91f1d5` | github.com/pyodide/hiwire at that commit, `LICENSE` |
| CPython (interpreter and standard library) | 3.14.2 | PSF License Version 2 (with the historical BeOpen, CNRI and CWI terms) | `cpython-LICENSE.txt` | `b0e25a78cffb43f4d92de8b61ccfa1f1f98ecbc22330b54b5251e7b6ba010231` | `Python-3.14.2.tar.xz` from python.org (SHA-256 `ce543ab8…f573e9`, matching python.org's sigstore bundle), `LICENSE` |
| Software incorporated in CPython: libmpdec (`decimal`), expat (`xml`), HACL* (`hashlib`, `hmac`), mimalloc, the Mersenne Twister (`random`), SipHash, dtoa and others listed there | as shipped with 3.14.2 | various permissive licences, reproduced in full | `cpython-license.rst` | `c695d550b135e53e38807e76496d1db17d22c40e461d1f3f354c86188d3305dd` | same tarball, `Doc/license.rst` (its OpenSSL section doesn't apply: `_ssl` and `_hashlib` are not built into this runtime) |
| Emscripten (generated JavaScript runtime and system libraries) | 5.0.3 | MIT or University of Illinois/NCSA | `emscripten-LICENSE.txt` | `620a78084fc7ca97c0b5dea9abf891f3ffcadfdbf305276f099c9c4e12fc1d86` | github.com/emscripten-core/emscripten, tag `5.0.3`, `LICENSE` |
| musl libc (Emscripten's C library) | as in Emscripten 5.0.3 | MIT | `musl-COPYRIGHT.txt` | `f9bc4423732350eb0b3f7ed7e91d530298476f8fec0c6c427a1c04ade22655af` | same tag, `system/lib/libc/musl/COPYRIGHT` |
| libc++ | as in Emscripten 5.0.3 | Apache-2.0 with LLVM exception | `libcxx-LICENSE.txt` | `539dd7aed86e8a4f12cbdd0e6c50c189c7d74847e4fecc64ce2c6ee3a01da38b` | same tag, `system/lib/libcxx/LICENSE.TXT` |
| libc++abi | as in Emscripten 5.0.3 | Apache-2.0 with LLVM exception | `libcxxabi-LICENSE.txt` | `e2b35be49f7284a45b7baca8fc7b3ab7440e7902392b2528a457816b5bb2a15c` | same tag, `system/lib/libcxxabi/LICENSE.TXT` |
| compiler-rt | as in Emscripten 5.0.3 | Apache-2.0 with LLVM exception | `compiler-rt-LICENSE.txt` | `1a8f1058753f1ba890de984e48f0242a3a5c29a6a8f2ed9fd813f36985387e8d` | same tag, `system/lib/compiler-rt/LICENSE.TXT` |
| dlmalloc (Emscripten's memory allocator) | as in Emscripten 5.0.3 | public domain (CC0), by Doug Lea | no file needed | | `system/lib/dlmalloc.c` |
| libffi (`ctypes`) | commit `f08493d` | MIT | `libffi-LICENSE.txt` | `2c9c2acb9743e6b007b91350475308aee44691d96aa20eacef8e199988c8c388` | github.com/libffi/libffi at that commit, `LICENSE` |
| zstd (`compression.zstd`) | 1.5.7 | BSD (dual-licensed BSD or GPLv2; used under BSD) | `zstd-LICENSE.txt` | `7055266497633c9025b777c78eb7235af13922117480ed5c674677adc381c9d8` | github.com/python/cpython-source-deps, tag `zstd-1.5.7`, `LICENSE` |
| liblzma from XZ Utils (`lzma`) | 5.2.2 | public domain (liblzma) | `xz-COPYING.txt` | `c4f8e14fafe458d84808a4cd8b69f94673ebe2bf8fc992291629a69ac12218f8` | github.com/xz-mirror/xz, tag `v5.2.2`, `COPYING` |
| zlib (`zlib`, `gzip`, `zipfile`) | 1.3.1 (Emscripten port) | zlib licence | `zlib-LICENSE.txt` | `845efc77857d485d91fb3e0b884aaa929368c717ae8186b66fe1ed2495753243` | github.com/madler/zlib, tag `v1.3.1`, `LICENSE` |
| bzip2 (`bz2`) | 1.0.6 (Emscripten port) | bzip2 licence (BSD-style) | `bzip2-LICENSE.txt` | `4919cfb14a73cd64fcef67b107613970cf1659a09aa675dba31314f373bc7204` | github.com/emscripten-ports/bzip2, tag `1.0.6`, `LICENSE` |
| SQLite (`sqlite3`) | 3.39.0 | public domain (sqlite.org/copyright.html) | no file needed | | `sqlite-autoconf-3390000` |

Pyodide's `ws` npm dependency (for Node.js) is not included: the bundle marks
it external. esbuild 0.28.2 (MIT) was used only to bundle the loader; none of
it is shipped.

## Source code for the MPL-2.0 parts

MPL-2.0 section 3.2 asks that recipients of the executable form are told how
to get the source. The source of Pyodide 314.0.7 and hiwire is at
<https://github.com/pyodide/pyodide/tree/314.0.7> and
<https://github.com/pyodide/hiwire/tree/6a1e67280a15d929ebeceee54a6358c9c8d5f697>.
ISeeCode's changes to the distributed files are described in
[README.md](README.md): the loader is bundled into one script (no source
changes), and the WebAssembly binary's declared memory maximum is lowered
(two bytes; no source changes).

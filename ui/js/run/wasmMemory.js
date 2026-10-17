// Reads (and, for the vendoring script only, rewrites) the memory limits
// declared inside a WebAssembly binary. Used in three places:
//   - scripts/vendor-pyodide.mjs caps the vendored Pyodide binary's memory
//     maximum once, when the file is prepared;
//   - the Python sandbox frame re-reads the limits of the bytes it is about
//     to compile and refuses to run unless they are exactly the expected ones;
//   - the unit tests.
// Both functions are self-contained (no module scope) because the frame
// receives readWasmMemoryLimits as source text.
//
// Only the structure needed is parsed: section headers, the import section
// (to make sure no memory is imported, which would let the loader supply a
// memory with other limits), the memory section and the export section.
// Anything unexpected throws; callers treat that as a refusal.

export function readWasmMemoryLimits(input) {
  "use strict";
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  let i = 0;
  const fail = (message) => {
    throw new Error(`WebAssembly memory check: ${message}`);
  };
  const byte = () => {
    if (i >= bytes.length) fail("unexpected end of file");
    return bytes[i++];
  };
  // Unsigned LEB128, at most 5 bytes (32 bits).
  const u32 = () => {
    let result = 0;
    let shift = 0;
    for (let n = 0; n < 5; n++) {
      const b = byte();
      result += (b & 0x7f) * 2 ** shift;
      if (!(b & 0x80)) return result;
      shift += 7;
    }
    return fail("malformed number");
  };
  const skip = (n) => {
    if (i + n > bytes.length) fail("unexpected end of file");
    i += n;
  };
  const name = () => {
    const length = u32();
    skip(length);
  };
  const limits = () => {
    const flags = byte();
    if (flags & ~0x07) fail("unknown limits flags");
    const min = u32();
    let max = null;
    let maxOffset = null;
    let maxWidth = null;
    if (flags & 1) {
      maxOffset = i;
      max = u32();
      maxWidth = i - maxOffset;
    }
    return { flags, min, max, maxOffset, maxWidth };
  };

  if (bytes.length < 8 || bytes[0] !== 0x00 || bytes[1] !== 0x61 || bytes[2] !== 0x73 || bytes[3] !== 0x6d) fail("not a WebAssembly binary");
  if (bytes[4] !== 1 || bytes[5] !== 0 || bytes[6] !== 0 || bytes[7] !== 0) fail("unsupported WebAssembly version");
  i = 8;

  let importedMemories = 0;
  let memories = null;
  let memorySections = 0;
  let exportedMemory = false;
  while (i < bytes.length) {
    const id = byte();
    const size = u32();
    const start = i;
    const end = start + size;
    if (end > bytes.length) fail("section runs past the end of the file");
    if (id === 2) {
      const count = u32();
      for (let n = 0; n < count; n++) {
        name();
        name();
        const kind = byte();
        if (kind === 0) u32();
        else if (kind === 1) {
          byte();
          limits();
        } else if (kind === 2) {
          importedMemories += 1;
          limits();
        } else if (kind === 3) {
          byte();
          byte();
        } else if (kind === 4) {
          byte();
          u32();
        } else fail("unknown import kind");
      }
      if (i !== end) fail("import section size mismatch");
    } else if (id === 5) {
      memorySections += 1;
      const count = u32();
      memories = [];
      for (let n = 0; n < count; n++) memories.push(limits());
      if (i !== end) fail("memory section size mismatch");
    } else if (id === 7) {
      const count = u32();
      for (let n = 0; n < count; n++) {
        name();
        const kind = byte();
        const index = u32();
        if (kind === 2 && index === 0) exportedMemory = true;
      }
      if (i !== end) fail("export section size mismatch");
    }
    i = end;
  }

  if (importedMemories) fail("the module imports a memory");
  if (memorySections !== 1 || !memories || memories.length !== 1) fail("expected exactly one memory");
  const memory = memories[0];
  if (memory.flags !== 1) fail("the memory must be a plain 32-bit memory with a maximum");
  return { min: memory.min, max: memory.max, maxOffset: memory.maxOffset, maxWidth: memory.maxWidth, exported: exportedMemory };
}

// Returns a copy of the binary with the memory maximum set to maxPages,
// keeping the LEB128 width so no offsets move. Re-reads the result.
export function setWasmMemoryMaximum(input, maxPages) {
  const before = readWasmMemoryLimits(input);
  if (!Number.isInteger(maxPages) || maxPages < before.min) throw new Error(`maximum ${maxPages} pages is below the declared minimum ${before.min}`);
  if (maxPages >= 2 ** (7 * before.maxWidth)) throw new Error("the new maximum doesn't fit in the existing field");
  const original = input instanceof Uint8Array ? input : new Uint8Array(input);
  const out = new Uint8Array(original); // a copy (Buffer#slice would share memory)
  for (let k = 0; k < before.maxWidth; k++) {
    out[before.maxOffset + k] = (Math.floor(maxPages / 2 ** (7 * k)) & 0x7f) | (k < before.maxWidth - 1 ? 0x80 : 0);
  }
  const after = readWasmMemoryLimits(out);
  if (after.max !== maxPages || after.min !== before.min || after.maxOffset !== before.maxOffset) throw new Error("rewrite check failed");
  for (let k = 0; k < out.length; k++) {
    if (out[k] !== original[k] && (k < before.maxOffset || k >= before.maxOffset + before.maxWidth)) throw new Error("rewrite changed other bytes");
  }
  return { bytes: out, before, after };
}

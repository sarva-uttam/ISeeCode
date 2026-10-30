// KM1 media preparation: builds the characters' transparent derivatives
// (Mr. Bwoo, the walker; Ms. Bloo, the friend) from the owner's original
// chroma-key clips, exactly as assets/kid/km1-manifest.json records them
// (source file and checksum, frame ranges, key colour, still frame, and each
// character's crop), and checks every prepared frame for green fringes, lost
// detail and anything touching the edge of the box (a cropped hand, hair or
// shoe). A clip's ranges ([first, end) source frames) are joined in order.
//
//   node scripts/kid-media.mjs <ffmpeg> [--check-only]
//
// The originals in assets/kid/source/ are never modified. Output, per state:
// the manifest's media.src (VP9 with alpha, no audio) and media.still (the
// reduced-motion still). A Windows ffmpeg.exe under WSL is supported (paths
// are converted with wslpath).
import { spawn, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [ffmpeg, flag] = process.argv.slice(2);
if (!ffmpeg) {
  console.error("usage: node scripts/kid-media.mjs <ffmpeg> [--check-only]");
  process.exit(2);
}
const windows = ffmpeg.toLowerCase().endsWith(".exe");
const path = (p) => (windows ? execFileSync("wslpath", ["-w", resolve(ROOT, p)]).toString().trim() : resolve(ROOT, p));
const manifest = JSON.parse(readFileSync(resolve(ROOT, "assets/kid/km1-manifest.json"), "utf8"));
const prep = manifest.preparation;

function run(args, { capture = false } = {}) {
  return new Promise((done, fail) => {
    const p = spawn(ffmpeg, ["-v", "error", "-y", ...args]);
    const chunks = [];
    if (capture) p.stdout.on("data", (d) => chunks.push(d));
    p.stderr.on("data", (d) => process.stderr.write(d));
    p.on("close", (code) => (code ? fail(new Error(`ffmpeg exited ${code}`)) : done(Buffer.concat(chunks))));
  });
}

// The character's box in the source (one per character, the same for all
// its clips: one scale, one foot line).
const cropOf = (entry) => prep.actors[entry.actor].crop;

// The key, applied at the source's full resolution before scaling. The
// blend leaves a faint residue (alpha 1-2 of 255) over the background,
// which is cleared to fully transparent.
const keyOnly = (src) =>
  `chromakey=${src.key}:${prep.key.similarity}:${prep.key.blend},despill=type=green,format=rgba,lut=a='if(lt(val\,${prep.key.clearBelow})\,0\,val)'`;
const keyChain = (src, [cx, cy, cw, ch]) => `crop=${cw}:${ch}:${cx}:${cy},${keyOnly(src)}`;

// Scaling can leave alpha 1 of 255 over the background; cleared again.
const clear = `format=rgba,lut=a='if(lt(val\\,${prep.key.clearBelow})\\,0\\,val)'`;

// Selects the clip's ranges and renumbers them as one continuous clip.
const selectRanges = (src) =>
  `select='${src.ranges.map(([from, to]) => `between(n\\,${from}\\,${to - 1})`).join("+")}',setpts=N/(${src.fps}*TB)`;

async function build(state, entry) {
  const src = entry.source;
  const crop = cropOf(entry);
  const [ow, oh] = prep.actors[entry.actor].output;
  const select = selectRanges(src);
  await run(["-i", path(src.file), "-an", "-vf", `${select},${keyChain(src, crop)},scale=${ow}:${oh}:flags=lanczos,${clear},format=yuva420p`,
    "-r", String(src.fps), "-c:v", "libvpx-vp9", "-pix_fmt", "yuva420p", "-auto-alt-ref", "0", "-crf", String(prep.crf), "-b:v", "0", "-row-mt", "1", path(entry.media.src)]);
  await run(["-i", path(src.file), "-vf", `select='eq(n\\,${src.still})',${keyChain(src, crop)},scale=${ow}:${oh}:flags=lanczos,format=rgba`, "-frames:v", "1", path(entry.media.still)]);
}

// Every frame of the range, keyed at full resolution: counts of (a) visible
// pixels still tinted green (a fringe), (b) character pixels (far from the
// key colour in the original) that the key made transparent, and (c)
// visible pixels on the edge of the box.
async function check(entry) {
  const src = entry.source;
  const [cx, cy, cw, ch] = cropOf(entry);
  const select = `${selectRanges(src)},crop=${cw}:${ch}:${cx}:${cy}`;
  const n = cw * ch;
  const keyed = await run(["-i", path(src.file), "-vf", `${select},${keyOnly(src)}`, "-f", "rawvideo", "-"], { capture: true });
  const orig = await run(["-i", path(src.file), "-vf", `${select},format=rgb24`, "-f", "rawvideo", "-"], { capture: true });
  const key = [1, 3, 5].map((i) => parseInt(src.key.slice(1 + i, 3 + i), 16));
  let worstFringe = 0;
  let worstLost = 0;
  let worstResidue = 0;
  let edge = 0;
  const frames = keyed.length / (n * 4);
  for (let f = 0; f < frames; f++) {
    let fringe = 0;
    let lost = 0;
    let residue = 0;
    for (let i = 0; i < n; i++) {
      const k = (f * n + i) * 4;
      const o = (f * n + i) * 3;
      const [r, g, b, a] = [keyed[k], keyed[k + 1], keyed[k + 2], keyed[k + 3]];
      if (a > 32 && g > Math.max(r, b) + 40) fringe++;
      const far = Math.abs(orig[o] - key[0]) + Math.abs(orig[o + 1] - key[1]) + Math.abs(orig[o + 2] - key[2]) > 200;
      if (far && a < 128) lost++;
      if (!far && a > 0 && a < 16) residue++;
      const x = i % cw;
      if (a > 32 && (x === 0 || x === cw - 1 || i < cw || i >= n - cw)) edge++;
    }
    worstResidue = Math.max(worstResidue, residue);
    worstFringe = Math.max(worstFringe, fringe);
    worstLost = Math.max(worstLost, lost);
  }
  return { frames, worstFringe, worstLost, worstResidue, edge, size: n };
}

for (const [state, entry] of Object.entries(manifest.states)) {
  if (!entry.source) {
    console.log(`${state}: no owner clip (${entry.missing})`);
    continue;
  }
  const sha = createHash("sha256").update(readFileSync(resolve(ROOT, entry.source.file))).digest("hex");
  if (sha !== entry.source.sha256) throw new Error(`${state}: ${entry.source.file} doesn't match its recorded checksum`);
  if (flag !== "--check-only") await build(state, entry);
  const result = await check(entry);
  console.log(`${state}: frames ${entry.source.ranges.map((r) => r.join("-")).join(" + ")} (${result.frames}); worst frame: ${result.worstFringe} green-fringe pixels, ${result.worstLost} character pixels lost, ${result.worstResidue} faint background pixels (of ${result.size}); ${result.edge} visible pixels on the box's edge`);
  if (result.edge) throw new Error(`${state}: the character touches the edge of its box`);
}

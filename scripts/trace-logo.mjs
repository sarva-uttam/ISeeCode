// R7: vector versions of the supplied logo (assets/iseecode-logo.png), made
// by tracing the artwork itself, not by redrawing it. Usage:
//   node scripts/trace-logo.mjs
// writes assets/iseecode-logo-light.svg, assets/iseecode-logo-dark.svg and
// assets/iseecode-icon.svg.
//
// How: the PNG is decoded (8-bit RGBA, no external library); each opaque
// pixel is assigned to one of the artwork's two colours (the navy wordmark
// or the blue "See" and symbol) by its hue; for each colour, the outline of
// its alpha (anti-aliased edges included) is traced at the 50% level with
// marching squares, which places every edge between pixels, and simplified
// within 0.25 px of the source. Shapes with holes (the counters of e, o,
// d) are filled with the even-odd rule. The light version keeps the
// artwork's own colours; the dark version uses the same recolouring as
// iseecode-logo-dark.png (assets/README.md): navy to white, blue to
// #4A8BFF. The icon is the symbol (everything left of the wordmark),
// centred in a square, as iseecode-icon.png is.

import { readFileSync, writeFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SOURCE = join(ROOT, "assets/iseecode-logo.png");

function decodePng(buffer) {
  if (buffer.readUInt32BE(0) !== 0x89504e47) throw new Error("not a PNG");
  let offset = 8;
  let width = 0;
  let height = 0;
  const idat = [];
  while (offset < buffer.length) {
    const length = buffer.readUInt32BE(offset);
    const type = buffer.toString("ascii", offset + 4, offset + 8);
    const data = buffer.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      if (data[8] !== 8 || data[9] !== 6 || data[12] !== 0) throw new Error("only 8-bit RGBA, non-interlaced PNGs");
    } else if (type === "IDAT") idat.push(data);
    else if (type === "IEND") break;
    offset += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * 4;
  const pixels = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const a = x >= 4 ? pixels[y * stride + x - 4] : 0;
      const b = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const c = x >= 4 && y > 0 ? pixels[(y - 1) * stride + x - 4] : 0;
      let value = line[x];
      if (filter === 1) value += a;
      else if (filter === 2) value += b;
      else if (filter === 3) value += (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        value += pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      pixels[y * stride + x] = value & 255;
    }
  }
  return { width, height, pixels };
}

// Which of the two colours a pixel belongs to: blue (the "See" and the
// symbol) is strongly blue and bright; navy is dark.
const isBlue = (r, g, b) => b > 150 && b - r > 90;

// Marching squares on a field (0..1 per pixel, sampled at pixel centres),
// at level 0.5. Returns closed loops of points in pixel coordinates.
function trace(field, width, height) {
  const at = (x, y) => (x < 0 || y < 0 || x >= width || y >= height ? 0 : field[y * width + x]);
  const segments = new Map();
  const key = (p) => `${p[0].toFixed(4)},${p[1].toFixed(4)}`;
  const lerp = (x0, y0, v0, x1, y1, v1) => {
    const t = (0.5 - v0) / (v1 - v0);
    return [x0 + (x1 - x0) * t + 0.5, y0 + (y1 - y0) * t + 0.5];
  };
  const add = (a, b) => {
    const k = key(a);
    if (!segments.has(k)) segments.set(k, []);
    segments.get(k).push(b);
  };
  for (let y = -1; y < height; y++) {
    for (let x = -1; x < width; x++) {
      const v0 = at(x, y);
      const v1 = at(x + 1, y);
      const v2 = at(x + 1, y + 1);
      const v3 = at(x, y + 1);
      const index = (v0 >= 0.5 ? 8 : 0) | (v1 >= 0.5 ? 4 : 0) | (v2 >= 0.5 ? 2 : 0) | (v3 >= 0.5 ? 1 : 0);
      if (index === 0 || index === 15) continue;
      const top = () => lerp(x, y, v0, x + 1, y, v1);
      const right = () => lerp(x + 1, y, v1, x + 1, y + 1, v2);
      const bottom = () => lerp(x, y + 1, v3, x + 1, y + 1, v2);
      const left = () => lerp(x, y, v0, x, y + 1, v3);
      // Edges oriented so that "inside" is on the same side throughout.
      const table = {
        1: [[left, bottom]], 2: [[bottom, right]], 3: [[left, right]], 4: [[right, top]],
        5: [[left, top], [right, bottom]], 6: [[bottom, top]], 7: [[left, top]], 8: [[top, left]],
        9: [[top, bottom]], 10: [[top, right], [bottom, left]], 11: [[top, right]], 12: [[right, left]],
        13: [[right, bottom]], 14: [[bottom, left]],
      };
      for (const [from, to] of table[index]) add(from(), to());
    }
  }
  const loops = [];
  for (const [startKey, list] of segments) {
    while (list.length) {
      const loop = [startKey.split(",").map(Number)];
      let next = list.pop();
      while (next) {
        const k = key(next);
        if (k === startKey) break;
        loop.push(next);
        const options = segments.get(k);
        next = options && options.length ? options.pop() : null;
      }
      if (loop.length > 2) loops.push(loop);
    }
  }
  return loops;
}

// Douglas–Peucker on a closed loop.
function simplify(points, epsilon) {
  const dp = (pts) => {
    if (pts.length < 3) return pts;
    const [ax, ay] = pts[0];
    const [bx, by] = pts[pts.length - 1];
    const len = Math.hypot(bx - ax, by - ay) || 1e-9;
    let max = 0;
    let index = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const d = Math.abs((by - ay) * pts[i][0] - (bx - ax) * pts[i][1] + bx * ay - by * ax) / len;
      if (d > max) {
        max = d;
        index = i;
      }
    }
    if (max <= epsilon) return [pts[0], pts[pts.length - 1]];
    return [...dp(pts.slice(0, index + 1)).slice(0, -1), ...dp(pts.slice(index))];
  };
  const half = Math.floor(points.length / 2);
  return [...dp(points.slice(0, half + 1)).slice(0, -1), ...dp([...points.slice(half), points[0]]).slice(0, -1)];
}

const pathData = (loops, dx, dy) =>
  loops.map((loop) => `M${loop.map(([x, y]) => `${(x - dx).toFixed(2)} ${(y - dy).toFixed(2)}`).join("L")}Z`).join("");

const { width, height, pixels } = decodePng(readFileSync(SOURCE));
const navy = new Float32Array(width * height);
const blue = new Float32Array(width * height);
let minX = width;
let minY = height;
let maxX = 0;
let maxY = 0;
const sums = { navy: [0, 0, 0, 0], blue: [0, 0, 0, 0] };
for (let i = 0; i < width * height; i++) {
  const [r, g, b, a] = pixels.subarray(i * 4, i * 4 + 4);
  if (!a) continue;
  const layer = isBlue(r, g, b) ? "blue" : "navy";
  (layer === "blue" ? blue : navy)[i] = a / 255;
  if (a > 200) {
    const s = sums[layer];
    s[0] += r;
    s[1] += g;
    s[2] += b;
    s[3] += 1;
  }
  if (a >= 128) {
    const x = i % width;
    const y = (i / width) | 0;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
}
const hex = ([r, g, b, n]) => `#${[r, g, b].map((v) => Math.round(v / n).toString(16).padStart(2, "0")).join("")}`;
const colours = { navy: hex(sums.navy), blue: hex(sums.blue) };

const EPS = 0.25;
const navyLoops = trace(navy, width, height).map((l) => simplify(l, EPS));
const blueLoops = trace(blue, width, height).map((l) => simplify(l, EPS));

// The same frame as the header PNGs (640 × 109): the visible artwork (alpha
// at least 50%, 634 × 103 there) plus a 3 px margin at that size.
const scale = 634 / (maxX - minX + 1);
const margin = 3 / scale;
const box = { x: minX - margin, y: minY - margin, w: maxX - minX + 1 + 2 * margin, h: maxY - minY + 1 + 2 * margin };
const svg = (fill) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${box.w.toFixed(2)} ${box.h.toFixed(2)}" role="img" aria-label="ISeeCode">` +
  `<path fill="${fill.navy}" fill-rule="evenodd" d="${pathData(navyLoops, box.x, box.y)}"/>` +
  `<path fill="${fill.blue}" fill-rule="evenodd" d="${pathData(blueLoops, box.x, box.y)}"/></svg>\n`;
writeFileSync(join(ROOT, "assets/iseecode-logo-light.svg"), svg(colours));
writeFileSync(join(ROOT, "assets/iseecode-logo-dark.svg"), svg({ navy: "#ffffff", blue: "#4a8bff" }));

// The icon: the blue shapes left of the first navy shape (the wordmark's I).
const navyLeft = Math.min(...navyLoops.flat().map(([x]) => x));
const symbol = blueLoops.filter((loop) => Math.max(...loop.map(([x]) => x)) < navyLeft);
const sx = symbol.flat().map(([x]) => x);
const sy = symbol.flat().map(([, y]) => y);
const [x0, x1, y0, y1] = [Math.min(...sx), Math.max(...sx), Math.min(...sy), Math.max(...sy)];
const side = Math.max(x1 - x0, y1 - y0) * 1.08;
const cx = (x0 + x1) / 2;
const cy = (y0 + y1) / 2;
writeFileSync(
  join(ROOT, "assets/iseecode-icon.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side.toFixed(2)} ${side.toFixed(2)}"><path fill="${colours.blue}" fill-rule="evenodd" d="${pathData(symbol, cx - side / 2, cy - side / 2)}"/></svg>\n`
);
console.log(JSON.stringify({ source: `${width}x${height}`, colours, navyLoops: navyLoops.length, blueLoops: blueLoops.length, symbolLoops: symbol.length, box: { w: +box.w.toFixed(1), h: +box.h.toFixed(1), aspect: +(box.w / box.h).toFixed(3) } }));

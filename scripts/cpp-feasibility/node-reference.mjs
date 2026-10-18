// Stage 7E probe: the same YoWASP Clang build under Node.js, for comparison
// with the browsers (not a browser measurement). Prints one JSON line.
//   node node-reference.mjs <bundle.js> <compile args JSON> <source>
import { pathToFileURL } from "node:url";

const [bundlePath, argsJson, source] = process.argv.slice(2);
const { runClang } = await import(pathToFileURL(bundlePath).href);
const args = JSON.parse(argsJson);
let peak = 0;
const timer = setInterval(() => (peak = Math.max(peak, process.memoryUsage().rss)), 50);
const quiet = { stdout: () => {}, stderr: () => {} };
const t0 = performance.now();
await runClang(["clang++", "--version"], {}, quiet);
const loadMs = Math.round(performance.now() - t0);
const compiles = [];
for (let i = 0; i < 4; i++) {
  const t = performance.now();
  await runClang([...args, "main.cpp", "-o", "main.wasm"], { "main.cpp": source }, quiet);
  compiles.push(Math.round(performance.now() - t));
}
clearInterval(timer);
console.log(JSON.stringify({ loadAndVersionMs: loadMs, compileMs: compiles, peakRssMiB: Math.round(peak / 1048576) }));

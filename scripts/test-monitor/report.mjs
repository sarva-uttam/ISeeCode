// Lists failed tests (and, with --all-runtime, every runtime test) with
// the machine conditions over each test's time window, from a run made by
// scripts/test-monitor/run.sh (TEST-RELIABILITY.md).
// usage: node scripts/test-monitor/report.mjs <out-dir> [--all-runtime]
import { readFileSync, existsSync } from "node:fs";

const dir = process.argv[2];
const all = process.argv.includes("--all-runtime");
const report = JSON.parse(readFileSync(`${dir}/results.json`, "utf8"));
const samples = existsSync(`${dir}/sched.jsonl`) ? readFileSync(`${dir}/sched.jsonl`, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];

const tests = [];
(function walk(suite, path) {
  for (const s of suite.suites || []) walk(s, [...path, s.title]);
  for (const spec of suite.specs || []) for (const t of spec.tests) for (const r of t.results) tests.push({ title: [...path, spec.title].join(" › "), project: t.projectName, status: r.status, start: Date.parse(r.startTime), ms: r.duration, notes: (t.annotations || []).concat(r.annotations || []).filter((a) => a.type === "timing").map((a) => a.description).join(' '), error: r.error?.message?.split("\n").slice(0, 3).join(" | ") });
})(report, []);

const counts = {};
for (const t of tests) counts[t.status] = (counts[t.status] || 0) + 1;
console.log("results:", counts, "stats:", report.stats);

function window(t0, t1) {
  const w = samples.filter((s) => s.t >= t0 && s.t <= t1);
  if (!w.length) return "no samples";
  const minAvail = Math.min(...w.map((s) => s.availMB));
  const swapIn = w.reduce((a, s) => a + s.swapIn, 0), swapOut = w.reduce((a, s) => a + s.swapOut, 0);
  const maxLag = Math.max(...w.map((s) => s.lag ?? 0));
  const maxRunnable = Math.max(...w.map((s) => Number(s.load.split(" ")[3].split("/")[0])));
  // Per-thread totals over the window, for the busiest/most-waiting threads.
  const per = new Map();
  for (const s of w) for (const [eng, pid, pcomm, tid, comm, run, wait, flt] of s.threads) {
    const k = `${eng}:${pcomm}/${comm}#${tid}`;
    const v = per.get(k) || { run: 0, wait: 0, flt: 0 };
    v.run += run; v.wait += wait; v.flt += flt; per.set(k, v);
  }
  const top = [...per].sort((a, b) => b[1].wait - a[1].wait).slice(0, 6).map(([k, v]) => `${k} run=${v.run} wait=${v.wait} flt=${v.flt}`);
  const totalWait = [...per.values()].reduce((a, v) => a + v.wait, 0), totalRun = [...per.values()].reduce((a, v) => a + v.run, 0);
  return `maxSamplerLag=${maxLag}ms minAvail=${minAvail}MB swapIn=${swapIn} swapOut=${swapOut} maxRunnable=${maxRunnable} browserRun=${totalRun}ms browserWait=${totalWait}ms\n      ${top.join("\n      ")}`;
}

for (const t of tests) {
  const runtime = /run|interactive|practice/i.test(t.project);
  if (t.status === "passed" && !(all && runtime)) continue;
  if (t.status === "skipped") continue;
  console.log(`\n[${t.status}] ${t.project} ${t.title} (${(t.ms / 1000).toFixed(1)} s, at ${new Date(t.start).toISOString().slice(11, 19)})`);
  if (t.error) console.log("   ", t.error.slice(0, 400));
  if (t.notes) console.log("    timing:", t.notes);
  console.log("   ", window(t.start, t.start + t.ms));
}

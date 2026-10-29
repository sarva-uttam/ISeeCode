// Samples every browser thread started by Playwright (command line under
// ms-playwright) every INTERVAL ms: CPU time and
// run-queue wait from /proc/<pid>/task/<tid>/schedstat, major faults from
// stat; plus system MemAvailable, swap traffic and how late this sampler's
// own timer fired. One JSON line per sample (TEST-RELIABILITY.md).
// usage: node scripts/test-monitor/sampler.mjs <out.jsonl>
import { readFileSync, readdirSync, appendFileSync, writeFileSync } from "node:fs";

const out = process.argv[2];
const INTERVAL = 200;
writeFileSync(out, "");
let prev = new Map();
let prevSwap = null;
let lastTick = Date.now();

const read = (p) => { try { return readFileSync(p, "utf8"); } catch { return null; } };

function browserPids() {
  const pids = [];
  for (const d of readdirSync("/proc")) {
    if (!/^\d+$/.test(d)) continue;
    const cmd = read(`/proc/${d}/cmdline`);
    if (cmd && cmd.includes("ms-playwright")) pids.push(d);
  }
  return pids;
}

function sample() {
  const t = Date.now();
  // How late this timer fired: a whole-VM pause (WSL2 descheduled by the
  // host) shows here even though no Linux thread waited on a run queue.
  const lag = t - lastTick - INTERVAL;
  lastTick = t;
  const threads = [];
  const next = new Map();
  for (const pid of browserPids()) {
    const pcomm = (read(`/proc/${pid}/comm`) || "").trim();
    const engine = (read(`/proc/${pid}/cmdline`) || "").includes("firefox") ? "ff" : "cr";
    let tids = [];
    try { tids = readdirSync(`/proc/${pid}/task`); } catch { continue; }
    for (const tid of tids) {
      const ss = read(`/proc/${pid}/task/${tid}/schedstat`);
      const st = read(`/proc/${pid}/task/${tid}/stat`);
      if (!ss || !st) continue;
      const [run, wait] = ss.trim().split(" ").map(Number);
      const rest = st.slice(st.lastIndexOf(")") + 2).split(" ");
      const comm = st.slice(st.indexOf("(") + 1, st.lastIndexOf(")"));
      const majflt = Number(rest[9]);
      const key = `${pid}/${tid}`;
      next.set(key, { run, wait, majflt });
      const p = prev.get(key);
      if (!p) continue;
      const dRun = (run - p.run) / 1e6, dWait = (wait - p.wait) / 1e6, dFlt = majflt - p.majflt;
      if (dRun > 20 || dWait > 20 || dFlt > 0) threads.push([engine, Number(pid), pcomm, Number(tid), comm, Math.round(dRun), Math.round(dWait), dFlt]);
    }
  }
  prev = next;
  const mem = read("/proc/meminfo");
  const avail = Number(/MemAvailable:\s+(\d+)/.exec(mem)[1]) >> 10;
  const vm = read("/proc/vmstat");
  const swap = [Number(/pswpin (\d+)/.exec(vm)[1]), Number(/pswpout (\d+)/.exec(vm)[1])];
  const dSwap = prevSwap ? [swap[0] - prevSwap[0], swap[1] - prevSwap[1]] : [0, 0];
  prevSwap = swap;
  const load = read("/proc/loadavg").split(" ").slice(0, 4).join(" ");
  appendFileSync(out, JSON.stringify({ t, lag, availMB: avail, swapIn: dSwap[0], swapOut: dSwap[1], load, threads }) + "\n");
}

setInterval(sample, INTERVAL);

// Telling the application's own pauses from the test machine's
// (TEST-RELIABILITY, 29 Oct 2026). A responsiveness limit is about the
// application: its code must not block the page's main thread. But a
// machine can stop a browser process outright (memory reclaim, or Windows
// paging out the WSL virtual machine), which no code in the page can cause
// or avoid, and the R7 full runs failed on pauses like that.
//
// So the watch runs two clocks in the page: one on the main thread, and a
// reference in a dedicated worker the application never uses. When both
// stop at the same time, the process or machine was stopped; when only the
// main thread stops, the page's own work blocked it. The application is
// held to its limit for the part of a main-thread pause during which the
// reference was still ticking. Times are epoch milliseconds
// (performance.timeOrigin + performance.now()) so pauses from both clocks
// can be compared.

const TICK_MS = 20;
// A clock that misses its tick by more than this is recorded as stopped.
const STOPPED_MS = 100;

export async function startStallWatch(page) {
  await page.evaluate(({ TICK_MS, STOPPED_MS }) => {
    const clock = () => performance.timeOrigin + performance.now();
    const main = [];
    let last = clock();
    const timer = setInterval(() => {
      const now = clock();
      if (now - last > TICK_MS + STOPPED_MS) main.push([last, now]);
      last = now;
    }, TICK_MS);
    const source = `const clock = () => performance.timeOrigin + performance.now();
      const gaps = []; let last = clock();
      setInterval(() => { const now = clock(); if (now - last > ${TICK_MS + STOPPED_MS}) gaps.push([last, now]); last = now; }, ${TICK_MS});
      onmessage = () => postMessage(gaps);`;
    const worker = new Worker(URL.createObjectURL(new Blob([source], { type: "text/javascript" })));
    window.__stallWatch = {
      stop: () =>
        new Promise((resolve) => {
          clearInterval(timer);
          worker.onmessage = (event) => {
            worker.terminate();
            resolve({ main, reference: event.data });
          };
          worker.postMessage("gaps");
        }),
    };
  }, { TICK_MS, STOPPED_MS });
}

// Returns the main thread's worst pause as { totalMs, appMs, machineMs,
// endedAt }: appMs is the part during which the reference worker kept
// ticking, machineMs the part during which it was stopped too.
export async function stopStallWatch(page) {
  const { main, reference } = await page.evaluate(() => window.__stallWatch.stop());
  let worst = { totalMs: 0, appMs: 0, machineMs: 0, endedAt: 0 };
  for (const [start, end] of main) {
    const machine = reference.reduce((sum, [s, e]) => sum + Math.max(0, Math.min(end, e) - Math.max(start, s)), 0);
    const app = end - start - machine;
    if (app > worst.appMs || (app === worst.appMs && end - start > worst.totalMs)) {
      worst = { totalMs: Math.round(end - start), appMs: Math.round(app), machineMs: Math.round(machine), endedAt: Math.round(end) };
    }
  }
  return worst;
}

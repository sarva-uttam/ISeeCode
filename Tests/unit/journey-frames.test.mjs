// HOME-SCROLL-JOURNEY: the frame store (ui/js/views/journey/frames.js) with
// a stand-in network and decoder: download order, the limit on requests at
// once, the limit on decoded frames, and releasing everything on leaving.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createFrameStore } from "../../ui/js/views/journey/frames.js";

function fakeEnvironment() {
  const env = { requests: [], open: 0, maxOpen: 0, pending: [], decodedLive: 0, maxDecodedLive: 0, aborted: 0 };
  globalThis.fetch = (url, { signal }) => {
    env.requests.push(url);
    env.open++;
    env.maxOpen = Math.max(env.maxOpen, env.open);
    return new Promise((resolve, reject) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        env.open--;
        resolve({ ok: true, status: 200, blob: async () => ({ size: 100, url }) });
      };
      signal.addEventListener("abort", () => {
        if (settled) return;
        settled = true;
        env.open--;
        env.aborted++;
        env.pending.splice(env.pending.indexOf(finish), 1);
        reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
      });
      env.pending.push(finish);
    });
  };
  globalThis.createImageBitmap = async () => {
    env.decodedLive++;
    env.maxDecodedLive = Math.max(env.maxDecodedLive, env.decodedLive);
    return { close: () => env.decodedLive-- };
  };
  // Answers the oldest open request.
  env.answer = async (n = 1) => {
    for (let i = 0; i < n && env.pending.length; i++) env.pending.shift()();
    await new Promise((r) => setTimeout(r, 0));
  };
  return env;
}

const indexOf = (url) => Number(url.match(/(\d+)$/)[1]);

test("downloads the opening frames first, at most four at a time, each once", async () => {
  const env = fakeEnvironment();
  const store = createFrameStore({ count: 40, url: (i) => `f${i}`, first: [0, 1, 2, 3, 4, 5, 30], concurrency: 4 });
  store.start();
  assert.equal(env.requests.length, 4);
  while (env.pending.length) await env.answer(1);
  assert.equal(env.maxOpen, 4);
  const order = env.requests.map(indexOf);
  assert.deepEqual(order.slice(0, 7), [0, 1, 2, 3, 4, 5, 30]);
  assert.equal(new Set(order).size, 40);
  assert.equal(order.length, 40);
  assert.equal(store.stats().loaded, 40);
});

test("after the opening frames, the nearest to the wanted frame come next, ahead first", async () => {
  const env = fakeEnvironment();
  const store = createFrameStore({ count: 100, url: (i) => `f${i}`, first: [0], concurrency: 1 });
  store.start();
  store.want(50, 1);
  for (let i = 0; i < 5; i++) await env.answer(1);
  assert.deepEqual(env.requests.map(indexOf).slice(0, 5), [0, 50, 51, 49, 52]);
});

test("never more decoded frames than the limit (plus the one on screen and those being decoded), whatever is asked", async () => {
  const env = fakeEnvironment();
  // At rest: 5 + the one on screen; while decoding: 3 more at most.
  const store = createFrameStore({ count: 60, url: (i) => `f${i}`, concurrency: 6, maxDecoded: 5, decodeConcurrency: 3 });
  store.start();
  while (env.pending.length) await env.answer(6);
  for (let i = 0; i < 60; i++) {
    store.want(i, 1);
    await new Promise((r) => setTimeout(r, 0));
    if (store.get(i)) store.pin(i);
    assert.ok(env.decodedLive <= 6, `at ${i}: ${env.decodedLive} decoded`);
    // Many requests before any decode finishes: still bounded.
    store.want((i * 17) % 60, 1);
    store.want((i * 31) % 60, -1);
  }
  for (let i = 59; i >= 0; i -= 7) {
    store.want(i, -1);
    await new Promise((r) => setTimeout(r, 0));
    assert.ok(env.decodedLive <= 6);
  }
  assert.ok(env.maxDecodedLive <= 9, `peak ${env.maxDecodedLive}`);
  store.want(0, -1);
  await new Promise((r) => setTimeout(r, 0));
  assert.ok(store.get(0), "the wanted frame is decoded");
});

test("leaving releases every decoded frame and cancels pending downloads; finished ones are kept", async () => {
  const env = fakeEnvironment();
  const store = createFrameStore({ count: 30, url: (i) => `f${i}`, concurrency: 3, maxDecoded: 4 });
  store.start();
  await env.answer(3);
  store.want(0, 1);
  await new Promise((r) => setTimeout(r, 0));
  assert.ok(env.decodedLive > 0);
  const loaded = store.stats().loaded;
  store.release();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(env.decodedLive, 0);
  assert.equal(env.aborted, 3);
  assert.equal(store.stats().decoded, 0);
  assert.equal(store.stats().loaded, loaded);
  // Returning resumes from what is missing.
  const before = env.requests.length;
  store.start();
  assert.ok(env.requests.slice(before).every((u) => indexOf(u) >= loaded));
});

test("a failed frame is reported once and not asked for again", async () => {
  fakeEnvironment();
  const failures = [];
  globalThis.fetch = async (url) => (url === "f2" ? { ok: false, status: 404 } : { ok: true, status: 200, blob: async () => ({ size: 1 }) });
  const store = createFrameStore({ count: 5, url: (i) => `f${i}`, concurrency: 2, onFailure: (i) => failures.push(i) });
  store.start();
  await new Promise((r) => setTimeout(r, 10));
  assert.deepEqual(failures, [2]);
  assert.equal(store.failed(2), true);
  assert.equal(store.stats().loaded, 4);
});

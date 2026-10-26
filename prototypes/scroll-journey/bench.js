// HOME-SCROLL-JOURNEY prototype: frame sequence versus video seeking.
// Scrolling scrubs the chosen mode; window.bench() measures both in this
// browser and returns the numbers recorded in docs/product/HOME-SCROLL-JOURNEY.md.

const FRAMES = 240;
const FPS = 24;
const frameUrl = (i) => `../../assets/home/journey/${String(i).padStart(3, "0")}.webp`;
const VIDEO_URL = "journey-vp9-g6.webm";

const params = new URLSearchParams(location.search);
const mode = params.get("mode") === "video" ? "video" : "frames";
document.getElementById("mode").textContent = mode;
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const frameOut = document.getElementById("frame");
const pendingOut = document.getElementById("pending");

function fit() {
  canvas.width = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 1.5));
  canvas.height = Math.round(canvas.clientHeight * Math.min(devicePixelRatio, 1.5));
}
function draw(source, w, h) {
  const scale = Math.max(canvas.width / w, canvas.height / h);
  const dw = w * scale;
  const dh = h * scale;
  ctx.drawImage(source, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
}
const scrollFrame = () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  return Math.round((Math.min(max, Math.max(0, scrollY)) / max) * (FRAMES - 1));
};

async function loadBlobs() {
  const t0 = performance.now();
  let bytes = 0;
  const blobs = new Array(FRAMES);
  let next = 0;
  // Six requests at a time.
  await Promise.all(
    Array.from({ length: 6 }, async () => {
      while (next < FRAMES) {
        const i = next++;
        const blob = await (await fetch(frameUrl(i))).blob();
        bytes += blob.size;
        blobs[i] = blob;
      }
    })
  );
  return { blobs, bytes, ms: performance.now() - t0 };
}

async function loadVideo() {
  const blob = await (await fetch(VIDEO_URL)).blob();
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = URL.createObjectURL(blob);
  await new Promise((resolve, reject) => {
    video.addEventListener("loadeddata", resolve, { once: true });
    video.addEventListener("error", () => reject(new Error("video error")), { once: true });
  });
  return { video, bytes: blob.size };
}

const nextPaint = (video) =>
  new Promise((resolve) => (video && "requestVideoFrameCallback" in video ? video.requestVideoFrameCallback(() => resolve()) : requestAnimationFrame(() => resolve())));

async function seek(video, i) {
  const done = new Promise((resolve) => video.addEventListener("seeked", resolve, { once: true }));
  video.currentTime = (i + 0.5) / FPS;
  await done;
  // A frame callback may never come when the seek lands on the frame
  // already shown; don't wait more than two animation frames for it.
  await Promise.race([nextPaint(video), new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))]);
}

// --- Interactive scrubbing ------------------------------------------------------

async function startFrames() {
  const { blobs } = await loadBlobs();
  const cache = new Map();
  let shown = -1;
  let busy = false;
  let wanted = 0;
  async function update() {
    wanted = scrollFrame();
    if (busy || wanted === shown) return;
    busy = true;
    const i = wanted;
    pendingOut.value = "1";
    let bitmap = cache.get(i);
    if (!bitmap) {
      bitmap = await createImageBitmap(blobs[i]);
      cache.set(i, bitmap);
      if (cache.size > 16) {
        const [oldest, old] = cache.entries().next().value;
        cache.delete(oldest);
        old.close();
      }
    }
    draw(bitmap, bitmap.width, bitmap.height);
    shown = i;
    frameOut.value = String(i);
    pendingOut.value = "0";
    busy = false;
    if (scrollFrame() !== shown) requestAnimationFrame(update);
  }
  addEventListener("scroll", () => requestAnimationFrame(update), { passive: true });
  update();
}

async function startVideo() {
  const { video } = await loadVideo();
  let seeking = false;
  async function update() {
    if (seeking) return;
    seeking = true;
    const i = scrollFrame();
    pendingOut.value = "1";
    await seek(video, i);
    draw(video, video.videoWidth, video.videoHeight);
    frameOut.value = String(i);
    pendingOut.value = "0";
    seeking = false;
    if (scrollFrame() !== i) update();
  }
  addEventListener("scroll", update, { passive: true });
  update();
}

// --- Measurements -------------------------------------------------------------

function stats(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const at = (p) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
  const round = (n) => Math.round(n * 10) / 10;
  return { n: values.length, median: round(at(0.5)), p95: round(at(0.95)), max: round(sorted.at(-1)) };
}

// Forward one frame at a time, back again, then 40 jumps (the same for
// both modes).
function sequence() {
  const seq = [];
  for (let i = 0; i < FRAMES; i++) seq.push(i);
  for (let i = FRAMES - 2; i >= 0; i--) seq.push(i);
  let seed = 7;
  for (let n = 0; n < 40; n++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    seq.push(seed % FRAMES);
  }
  return seq;
}

const SMALL = { resizeWidth: 80, resizeHeight: 45 };
const probe = new OffscreenCanvas(80, 45);
const probeCtx = probe.getContext("2d", { willReadFrequently: true });
function pixels(source) {
  probeCtx.drawImage(source, 0, 0, 80, 45);
  return probeCtx.getImageData(0, 0, 80, 45).data;
}
function difference(a, b) {
  let sum = 0;
  for (let k = 0; k < a.length; k += 4) sum += Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2]);
  return sum / (a.length * 0.75);
}

window.bench = async function bench() {
  fit();
  const seq = sequence();
  const result = { userAgent: navigator.userAgent, viewport: [innerWidth, innerHeight], devicePixelRatio, canvas: [canvas.width, canvas.height] };

  const { blobs, bytes, ms } = await loadBlobs();
  result.framesDownload = { bytes, ms: Math.round(ms) };
  const decode = [];
  const decodeDraw = [];
  for (const i of seq.slice(0, 120)) {
    const t0 = performance.now();
    const bitmap = await createImageBitmap(blobs[i]);
    const t1 = performance.now();
    draw(bitmap, bitmap.width, bitmap.height);
    decodeDraw.push(performance.now() - t0);
    decode.push(t1 - t0);
    bitmap.close();
  }
  result.frameDecode = stats(decode);
  result.frameDecodeAndDraw = stats(decodeDraw);
  const cached = await createImageBitmap(blobs[120]);
  const drawOnly = [];
  for (let n = 0; n < 60; n++) {
    const t0 = performance.now();
    draw(cached, cached.width, cached.height);
    drawOnly.push(performance.now() - t0);
  }
  cached.close();
  result.cachedDraw = stats(drawOnly);

  // References for checking which frame the video shows.
  const refs = await Promise.all(blobs.map(async (blob) => {
    const bitmap = await createImageBitmap(blob, SMALL);
    const data = pixels(bitmap);
    bitmap.close();
    return data;
  }));

  try {
    const { video, bytes: videoBytes } = await loadVideo();
    result.videoBytes = videoBytes;
    result.requestVideoFrameCallback = "requestVideoFrameCallback" in video;
    const forward = [];
    const backward = [];
    const jumps = [];
    let wrong = 0;
    const offsets = {};
    let previous = -1;
    for (const [n, i] of seq.entries()) {
      const t0 = performance.now();
      await seek(video, i);
      const elapsed = performance.now() - t0;
      if (n < FRAMES) forward.push(elapsed);
      else if (n < FRAMES * 2 - 1) backward.push(elapsed);
      else jumps.push(elapsed);
      draw(video, video.videoWidth, video.videoHeight);
      // Which reference frame is closest to what the video shows.
      const shown = pixels(video);
      let best = i;
      let bestDiff = Infinity;
      for (let k = Math.max(0, i - 3); k <= Math.min(FRAMES - 1, i + 3); k++) {
        const d = difference(shown, refs[k]);
        if (d < bestDiff) {
          bestDiff = d;
          best = k;
        }
      }
      // Frames that barely change can't be told apart; only count a
      // mismatch when the wanted frame differs clearly from the match.
      if (best !== i && difference(refs[best], refs[i]) > 1.5) {
        wrong++;
        offsets[best - i] = (offsets[best - i] || 0) + 1;
      }
      previous = i;
    }
    result.videoSeekForward = stats(forward);
    result.videoSeekBackward = stats(backward);
    result.videoSeekJump = stats(jumps);
    result.videoWrongFrames = { wrong, of: seq.length, offsets, last: previous };
  } catch (error) {
    result.videoError = String(error);
  }
  return result;
};

addEventListener("resize", fit);
fit();
if (!params.has("bench")) (mode === "video" ? startVideo : startFrames)();

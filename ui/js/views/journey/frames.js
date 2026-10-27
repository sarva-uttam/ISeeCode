// Home's journey: the footage's frames (HOME-SCROLL-JOURNEY).
//
// Downloading: the opening frames come first (the arrival and the settled
// frame, then the held frames), then the rest, nearest to where the
// visitor is first, at most `concurrency` requests at a time. Each frame
// is kept compressed once downloaded (all 240 are about 2 MB).
//
// Decoding: only a few frames are kept decoded (`maxDecoded` bitmaps of
// 1280 × 720, about 3.7 MB each, plus the one on screen): the one wanted
// and the next few in the direction of travel (at the transition's own
// stride when it moves faster than one frame per draw). When more are decoded,
// those furthest from the wanted frame are released. At most
// `decodeConcurrency` decodes run at once; a frame skipped while they are
// busy is asked for again on the next draw (onReady). So at most
// maxDecoded + 1 + decodeConcurrency frames (12 by default, about 44 MB)
// are ever decoded, never all 240.

export function createFrameStore({ count, url, first = [], concurrency = 4, maxDecoded = 8, decodeConcurrency = 3, onReady = () => {}, onFailure = () => {} }) {
  const blobs = new Array(count).fill(null);
  const failed = new Set();
  const decoded = new Map();
  const decoding = new Map();
  const loading = new Set();
  const order = [...new Set(first)];
  let focus = 0;
  let direction = 1;
  let active = false;
  let controller = null;
  let generation = 0;
  let pinned = -1;

  // The next frame to download: the opening ones in their order, then the
  // nearest to the wanted frame, ahead of it before behind it.
  function nextToLoad() {
    for (const i of order) if (!blobs[i] && !loading.has(i) && !failed.has(i)) return i;
    for (let d = 0; d < count; d++) {
      for (const i of [focus + d * direction, focus - d * direction]) {
        if (i >= 0 && i < count && !blobs[i] && !loading.has(i) && !failed.has(i)) return i;
      }
    }
    return -1;
  }

  function pump() {
    while (active && loading.size < concurrency) {
      const i = nextToLoad();
      if (i < 0) return;
      load(i);
    }
  }

  async function load(i) {
    loading.add(i);
    const mine = generation;
    try {
      const response = await fetch(url(i), { signal: controller.signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      if (mine !== generation) return;
      blobs[i] = blob;
      onReady(i, "loaded");
      if (Math.abs(i - focus) <= 3) ensureDecoded(i);
    } catch (error) {
      if (mine !== generation || error?.name === "AbortError") return;
      failed.add(i);
      onFailure(i, error);
    } finally {
      if (mine === generation) {
        loading.delete(i);
        pump();
      }
    }
  }

  function ensureDecoded(i) {
    if (i < 0 || i >= count || decoded.has(i) || decoding.has(i) || !blobs[i] || decoding.size >= decodeConcurrency) return;
    const mine = generation;
    const job = createImageBitmap(blobs[i])
      .then((bitmap) => {
        decoding.delete(i);
        if (mine !== generation) {
          bitmap.close();
          return;
        }
        decoded.set(i, bitmap);
        trim();
        onReady(i, "decoded");
      })
      .catch((error) => {
        decoding.delete(i);
        if (mine !== generation) return;
        failed.add(i);
        onFailure(i, error);
      });
    decoding.set(i, job);
  }

  // Releases the decoded frames furthest from the wanted one, never the
  // one on screen (it is drawn again after a resize).
  function trim() {
    while (decoded.size > maxDecoded) {
      let far = -1;
      let distance = -1;
      for (const i of decoded.keys()) {
        if (i === pinned) continue;
        const d = Math.abs(i - focus);
        if (d > distance) {
          distance = d;
          far = i;
        }
      }
      decoded.get(far).close();
      decoded.delete(far);
    }
  }

  return {
    // Starts (or resumes) downloading.
    start() {
      if (active) return;
      active = true;
      controller = new AbortController();
      pump();
    },
    // Says which frame is wanted and which way the visitor is going: that
    // frame and the next three are decoded, one behind kept ready. stride:
    // how many frames the footage moves per drawn frame (a fast transition
    // skips frames, so those decoded ahead are the ones it will draw).
    want(i, dir = direction, stride = 1) {
      focus = i;
      direction = dir < 0 ? -1 : 1;
      const step = Math.max(1, Math.round(stride)) * direction;
      for (const k of [i, i + step, i + 2 * step, i + 3 * step, i - direction]) ensureDecoded(k);
      pump();
    },
    get: (i) => decoded.get(i) || null,
    // The frame on screen: kept decoded.
    pin(i) {
      pinned = i;
    },
    has: (i) => !!blobs[i],
    failed: (i) => failed.has(i),
    // Stops downloading (the page is hidden); finished frames are kept.
    pause() {
      active = false;
    },
    resume() {
      if (!controller) return this.start();
      active = true;
      pump();
    },
    // Leaving Home: pending downloads are cancelled and every decoded
    // frame is released; the compressed frames stay for a return visit.
    release() {
      active = false;
      generation++;
      controller?.abort();
      controller = null;
      loading.clear();
      decoding.clear();
      for (const bitmap of decoded.values()) bitmap.close();
      decoded.clear();
      pinned = -1;
    },
    stats: () => ({ loaded: blobs.filter(Boolean).length, bytes: blobs.reduce((n, b) => n + (b ? b.size : 0), 0), decoded: decoded.size, loading: loading.size, failed: failed.size }),
  };
}

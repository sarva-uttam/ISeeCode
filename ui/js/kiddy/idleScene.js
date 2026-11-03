// Kiddy Mode: the idle Chat scene's decorative media (Kiddy idle-screen
// checkpoint, 3 November 2026; contract in kid-mode/IDLE-SCENE.md).
//
// The owner will supply a 20-second seamless loop of the characters
// walking, relaxing and doing their own actions, with a matching poster.
// Until then there is no media: the scene shows a plain palette background
// (kiddy-chat.css) and says so in data-media="pending". Nothing here makes
// up a picture or a video.
//
// When a video is configured it plays muted, inline and looping, with no
// controls and no sound, only while it can be seen: the page is visible,
// the Chat scene is on screen, motion is allowed, and the viewer hasn't
// paused it. Anything else pauses it; stop() releases it (no source, no
// element left behind). Reduced motion shows the poster (or the still).
// A video or poster that fails falls back to the next layer down: video →
// poster → still → palette.

export const IDLE_SCENE = Object.freeze({
  // The owner's loop (WebM or MP4), its poster (the loop's first frame) and
  // an optional still for reduced motion. null: not supplied yet.
  video: null,
  poster: null,
  still: null,
  // What the loop must be (for the record; not enforced here).
  seconds: 20,
});

// Tests can supply media through window.__iseecodeKiddyScene (set before
// the page loads), as other Kiddy checkpoints have used test hooks.
export function sceneConfig(win = globalThis) {
  const hook = win.__iseecodeKiddyScene;
  return hook && typeof hook === "object" ? { ...IDLE_SCENE, ...hook } : IDLE_SCENE;
}

export function createIdleScene({ layer, pauseBtn, config = sceneConfig(), motionReduced = () => true, doc = document }) {
  let video = null;
  let userPaused = false;
  let failed = { video: false, poster: false, still: false };
  let mounted = false;

  // The picture used when the video isn't playing: the poster, or the
  // still, or none (the palette background).
  function pictureSrc() {
    if (motionReduced() && config.still && !failed.still) return config.still;
    if (config.poster && !failed.poster) return config.poster;
    if (config.still && !failed.still) return config.still;
    return null;
  }

  let img = null;
  function showPicture() {
    const src = pictureSrc();
    if (!src) {
      img?.remove();
      img = null;
      return false;
    }
    if (!img) {
      img = doc.createElement("img");
      img.className = "kscene-picture";
      img.alt = "";
      img.decoding = "async";
      img.addEventListener("error", () => {
        if (img.getAttribute("src") === config.poster) failed.poster = true;
        else failed.still = true;
        showPicture();
        report();
      });
      layer.append(img);
    }
    if (img.getAttribute("src") !== src) img.src = src;
    return true;
  }

  function canPlay() {
    return mounted && Boolean(config.video) && !failed.video && !motionReduced() && !userPaused && doc.visibilityState === "visible" && layer.getClientRects().length > 0;
  }

  function ensureVideo() {
    if (video) return video;
    video = doc.createElement("video");
    video.className = "kscene-video";
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("muted", "");
    video.setAttribute("aria-hidden", "true");
    video.setAttribute("tabindex", "-1");
    video.disablePictureInPicture = true;
    video.preload = "auto";
    if (config.poster && !failed.poster) video.poster = config.poster;
    video.addEventListener("error", () => {
      failed.video = true;
      releaseVideo();
      update();
    });
    video.src = config.video;
    layer.prepend(video);
    return video;
  }

  function releaseVideo() {
    if (!video) return;
    video.pause();
    video.removeAttribute("src");
    video.load();
    video.remove();
    video = null;
  }

  // What the scene shows, for styling and tests: playing, paused, still
  // (a picture without motion), or pending (no media: the palette).
  function report() {
    let state = "pending";
    if (video && !video.paused) state = "playing";
    else if (video) state = "paused";
    else if (img) state = "still";
    layer.dataset.media = state;
    const hasVideo = Boolean(config.video) && !failed.video && !motionReduced();
    pauseBtn.hidden = !hasVideo;
    pauseBtn.setAttribute("aria-pressed", String(userPaused));
    pauseBtn.setAttribute("aria-label", userPaused ? "Play the background animation" : "Pause the background animation");
    pauseBtn.dataset.state = userPaused ? "paused" : "playing";
  }

  function update() {
    if (!mounted) return report();
    if (canPlay()) {
      const v = ensureVideo();
      img?.remove();
      img = null;
      const playing = v.play();
      playing?.catch?.(() => {
        // Autoplay refused or the source can't play: the picture instead.
        if (video === v && v.paused) {
          releaseVideo();
          showPicture();
          report();
        }
      });
      playing?.then?.(report);
    } else {
      // A paused video keeps its frame while it is still in view and only
      // the viewer paused it; otherwise it is released.
      if (video && userPaused && doc.visibilityState === "visible" && layer.getClientRects().length > 0 && !motionReduced()) video.pause();
      else releaseVideo();
      if (!video) showPicture();
    }
    report();
  }

  pauseBtn.addEventListener("click", () => {
    userPaused = !userPaused;
    update();
  });
  const onVisibility = () => update();
  doc.addEventListener("visibilitychange", onVisibility);

  return {
    // The scene is in the page (Chat with no lesson).
    mount() {
      mounted = true;
      update();
    },
    // The scene has left the page (a lesson, Normal): nothing plays or
    // stays loaded.
    unmount() {
      mounted = false;
      releaseVideo();
      img?.remove();
      img = null;
      report();
    },
    update,
    get video() {
      return video;
    },
    get state() {
      return layer.dataset.media;
    },
  };
}

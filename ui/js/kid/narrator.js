// KM1 (Kid Mode development preview): narration behind one adapter, keyed
// by stable message IDs (kid-mode/locales/<locale>/km1.json). Every line is
// shown as a caption; a line with an approved recording in the asset
// manifest also plays it. Until recordings arrive there are none, and the
// parent reads the captions aloud (the parent introduction says so). No
// speech synthesis: no substitute voice is generated.

const words = (text) => text.trim().split(/\s+/).length;

export function fillMessage(template, values) {
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in values ? String(values[key]) : match));
}

export function createNarrator({ messages, names = {}, clips = {}, clock, base = "", onLine = () => {}, onProblem = () => {} }) {
  let soundOn = true;
  let last = null;
  let audio = null;

  function text(id, values = {}) {
    if (!(id in messages)) throw new Error(`KM1: no message ${id}`);
    return fillMessage(messages[id], { ...names, ...values });
  }

  // A caption stays long enough to be read aloud to a child.
  const readingMs = (line) => (words(line) <= 1 ? 900 : 1400 + 380 * words(line));

  function stopAudio() {
    if (!audio) return;
    audio.pause();
    audio.removeAttribute("src");
    audio = null;
  }

  // Plays the line's recording, if there is one; resolves when it ends or
  // fails (a failed clip is skipped: its caption already shows).
  function playClip(id, signal) {
    const src = clips[id];
    if (!src || !soundOn) return Promise.resolve();
    stopAudio();
    const element = new Audio(base + src);
    audio = element;
    return new Promise((resolve) => {
      const done = () => {
        signal?.removeEventListener("abort", cancel);
        resolve();
      };
      const cancel = () => {
        if (audio === element) stopAudio();
        done();
      };
      element.addEventListener("ended", done, { once: true });
      element.addEventListener("error", () => {
        onProblem("sound", id);
        done();
      }, { once: true });
      signal?.addEventListener("abort", cancel, { once: true });
      element.play().catch(() => {
        onProblem("sound", id);
        done();
      });
    });
  }

  async function say(id, values, signal) {
    const caption = text(id, values);
    last = { id, values };
    onLine({ id, text: caption });
    await Promise.all([clock.wait(readingMs(caption), signal), playClip(id, signal)]);
  }

  return {
    say,
    text,
    // Hear it again: the most recent line, again.
    repeat: (signal) => (last ? say(last.id, last.values, signal) : Promise.resolve()),
    get last() {
      return last;
    },
    pause: () => audio?.pause(),
    resume: () => audio?.play().catch(() => {}),
    stop: stopAudio,
    setSound(on) {
      soundOn = on;
      if (!on) stopAudio();
    },
    get soundOn() {
      return soundOn;
    },
    hasRecording: (id) => Boolean(clips[id]),
  };
}

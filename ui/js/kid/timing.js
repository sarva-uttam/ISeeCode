// KM1 (Kid Mode development preview): every duration the activity decides,
// in one place (plan, section 3). The activity, not a clip, ends each
// action: a clip that is shorter stays on its last frame, one that is
// longer is cut. Wave and Celebrate are long enough for the owner's
// one-shot clips to be seen whole (assets/kid/km1-manifest.json; a unit
// test checks each clip fits).

export const TIMING = Object.freeze({
  // One Step: the walker moves one square.
  MOVE_MS: 800,
  // KM3: a short beat after each repeated Step, so each is its own
  // movement.
  REPEAT_GAP_MS: 250,
  // Watch again's slow replay.
  SLOW_MOVE_MS: 1500,
  // One Wave, on the walker's square: the whole gesture, rise to lowering.
  WAVE_MS: 3000,
  SLOW_WAVE_MS: 3600,
  // The celebration after a child's own success (at least; F01 may be longer).
  CELEBRATE_MS: 3700,
  // Back to the start square before a play, after Stop and Try again.
  RETURN_MS: 400,
  // The guide's tap on a control.
  TAP_MS: 700,
  // A practice prompt's hint, after this long without a new card.
  HINT_AFTER_MS: 8000,
});

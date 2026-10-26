// What draws the companion (HOME-COMPANION). The stage (stage.js) only
// talks to this interface, so a real model can replace the picture without
// changing the page logic:
//
//   capabilities  { turn, eyes, gestures }: what the drawing can really do
//   apply(pose)   draw one frame: { facing, rotate, lift, squash, scale,
//                 look, yaw, gesture }; unsupported fields are ignored
//   dispose()     release anything held
//
// Only the static fallback exists: the owner's concept picture
// (assets/companion/companion-fallback.webp). It is flat, so it cannot
// turn, move its eyes or gesture with its arms; those capabilities are
// false and the stage doesn't fake them (no spinning of the flat picture).
// It can be mirrored to face the content beside it, lifted, squashed a
// little for a boop and tilted in the picture plane. A model adapter
// (companion-v1.glb with named clips, see docs/product/HOME-COMPANION.md)
// would set the capabilities and implement yaw, look and gesture.

export function createFallbackFigure(element) {
  const picture = element.querySelector(".companion-figure");
  return {
    kind: "fallback",
    capabilities: Object.freeze({ turn: false, eyes: false, gestures: false }),
    // The picture faces slightly to the screen's left; "right" mirrors it.
    apply({ facing = "left", rotate = 0, lift = 0, squash = 0, scale = 1 } = {}) {
      const flip = facing === "right" ? -1 : 1;
      const sx = scale * (1 + squash * 0.6);
      const sy = scale * (1 - squash);
      picture.style.transform = `translateY(${lift.toFixed(2)}px) rotate(${rotate.toFixed(2)}deg) scale(${(flip * sx).toFixed(4)}, ${sy.toFixed(4)})`;
    },
    dispose() {
      picture.style.transform = "";
    },
  };
}

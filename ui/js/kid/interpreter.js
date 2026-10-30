// KM1 "Step by step" (Kid Mode development preview): the picture
// instructions' interpreter. A pure function of the plan and the stage, so
// the activity's state, never an animation or video, decides where the
// walker goes, in which order, and what the outcome is
// (kid-mode/lessons/KM1-FIRST-ACTIVITY.md, sections 2 and 5).

export const SQUARES = 5;
export const MAX_CARDS = 4;
export const CARDS = ["step", "wave"];

// Every plan the card buttons can make is valid; anything else is a
// programming error (a system failure, never a missed goal).
export function checkPlan(plan, part) {
  if (!Array.isArray(plan) || plan.length > MAX_CARDS) throw new TypeError("KM1: a plan holds at most 4 cards");
  const allowed = part === "A" ? ["step"] : CARDS;
  for (const card of plan) if (!allowed.includes(card)) throw new TypeError(`KM1: unknown card ${card}`);
}

// Returns the actions in order (one per card: where the walker was and
// is, and for a wave whether the friend sees it) and the outcome:
// "success", or one of the four valid plans that miss the goal: "short",
// "past", "nowave" or "waveearly" (Part B only).
export function runPlan(plan, { home, part }) {
  checkPlan(plan, part);
  if (!Number.isInteger(home) || home < 1 || home >= SQUARES) throw new RangeError("KM1: home must be on squares 1-4");
  let at = 0;
  let wavedAtHome = false;
  let waved = false;
  const actions = plan.map((card, index) => {
    const from = at;
    if (card === "step") at = Math.min(at + 1, SQUARES - 1);
    const seen = card === "wave" && part === "B" && at === home;
    if (card === "wave") waved = true;
    if (seen) wavedAtHome = true;
    return { card, index, from, to: at, seen };
  });
  let outcome;
  if (at < home) outcome = "short";
  else if (at > home) outcome = "past";
  else if (part !== "B") outcome = "success";
  else if (wavedAtHome) outcome = "success";
  else outcome = waved ? "waveearly" : "nowave";
  return { actions, end: at, outcome };
}

// Show me (hint rung 4): the guide's edits from the child's plan to the
// answer. It removes cards from the end until what is left starts the
// answer, then adds the rest, so the plan never holds more than 4 cards.
export function fixSteps(plan, answer) {
  const steps = [];
  const work = [...plan];
  const startsAnswer = () => work.length <= answer.length && work.every((card, i) => card === answer[i]);
  while (!startsAnswer()) {
    work.pop();
    steps.push({ do: "remove" });
  }
  for (const card of answer.slice(work.length)) steps.push({ do: "add", card });
  return steps;
}

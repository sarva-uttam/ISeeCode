// KM1 "Step by step" (Kid Mode development preview): the picture
// instructions' interpreter. A pure function of the plan and the stage, so
// the activity's state, never an animation or video, decides where the
// walker goes, in which order, and what the outcome is
// (kid-mode/lessons/KM1-FIRST-ACTIVITY.md, sections 2 and 5).
//
// KM3 "Do it again" adds one card, Repeat Step, in Part "C"
// (kid-mode/lessons/KM3-DO-IT-AGAIN.md, section 4): { type: "repeat",
// card: "step", count } with a count of 2 or 3. It is expanded into
// ordinary Steps before anything runs, so one repeated Step is exactly one
// Step.

export const SQUARES = 5;
export const MAX_CARDS = 4;
export const CARDS = ["step", "wave"];
// Repeat Step's counts.
export const COUNTS = [2, 3];
// The expanded-action limits (KM3, section 5). The path has four squares
// after the start, so a plan holds at most 4 Steps, counting each repeated
// Step; and at most 6 actions in all (the most four cards can make within
// 4 Steps, e.g. Repeat Step × 3 and three Waves). A plan over either limit
// is refused whole, never cut short.
export const MAX_STEPS = SQUARES - 1;
export const MAX_ACTIONS = 6;

export const repeatCard = (count) => ({ type: "repeat", card: "step", count });
export const isRepeat = (card) => card !== null && typeof card === "object" && card.type === "repeat";
// A card as text ("step", "wave", "repeat:2"): the plan's data attribute
// and comparisons.
export const cardKey = (card) => (isRepeat(card) ? `repeat:${card.count}` : String(card));

// Every plan the card buttons can make is valid; anything else is a
// programming error (a system failure, never a missed goal).
export function checkPlan(plan, part) {
  if (!Array.isArray(plan) || plan.length > MAX_CARDS) throw new TypeError("KM1: a plan holds at most 4 cards");
  const allowed = part === "A" ? ["step"] : CARDS;
  for (const card of plan) {
    if (isRepeat(card)) {
      if (part !== "C") throw new TypeError("KM1: Repeat Step is a KM3 card");
      const keys = Object.keys(card).sort().join(",");
      if (keys !== "card,count,type" || card.card !== "step" || !COUNTS.includes(card.count)) throw new TypeError(`KM3: a Repeat Step card repeats Step 2 or 3 times (${JSON.stringify(card)})`);
    } else if (!allowed.includes(card)) throw new TypeError(`KM1: unknown card ${typeof card === "object" ? JSON.stringify(card) : card}`);
  }
  const { steps, actions } = planSize(plan);
  if (steps > MAX_STEPS || actions > MAX_ACTIONS) throw new RangeError(`KM3: a plan holds at most ${MAX_STEPS} Steps and ${MAX_ACTIONS} actions`);
}

// How many Steps and actions a plan makes once expanded (cards assumed
// valid).
export function planSize(plan) {
  let steps = 0;
  let actions = 0;
  for (const card of plan) {
    const n = isRepeat(card) ? card.count : 1;
    actions += n;
    if (card === "step" || isRepeat(card)) steps += n;
  }
  return { steps, actions };
}

// Whether the plan stays within the limits: the editor asks before adding
// a card or changing a count.
export const withinLimits = (plan) => {
  const { steps, actions } = planSize(plan);
  return plan.length <= MAX_CARDS && steps <= MAX_STEPS && actions <= MAX_ACTIONS;
};

// The plan as ordinary actions, in order: each has the card it comes from
// (index) and, for a repeated Step, which time it is (iteration, 1-based)
// of how many (of).
export function expand(plan) {
  const out = [];
  plan.forEach((card, index) => {
    if (isRepeat(card)) for (let i = 1; i <= card.count; i++) out.push({ card: card.card, index, iteration: i, of: card.count });
    else out.push({ card, index });
  });
  return out;
}

// Returns the actions in order (one per card, or per repeated Step: where
// the walker was and is, and for a wave whether the friend sees it) and
// the outcome: "success", or one of the four valid plans that miss the
// goal: "short", "past", "nowave" or "waveearly" (Parts B and C).
export function runPlan(plan, { home, part }) {
  checkPlan(plan, part);
  if (!Number.isInteger(home) || home < 1 || home >= SQUARES) throw new RangeError("KM1: home must be on squares 1-4");
  const waving = part !== "A";
  let at = 0;
  let wavedAtHome = false;
  let waved = false;
  const actions = expand(plan).map((step, k) => {
    const from = at;
    if (step.card === "step") at = Math.min(at + 1, SQUARES - 1);
    const seen = step.card === "wave" && waving && at === home;
    if (step.card === "wave") waved = true;
    if (seen) wavedAtHome = true;
    return { ...step, k, from, to: at, seen };
  });
  let outcome;
  if (at < home) outcome = "short";
  else if (at > home) outcome = "past";
  else if (!waving) outcome = "success";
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

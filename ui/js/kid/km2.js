// KM2 "Spot it. Fix it." (Kid Mode development preview): the activity's
// language-neutral definition and its pure repair logic
// (kid-mode/lessons/KM2-SPOT-IT.md). Like km1.js it names message IDs,
// never words (kid-mode/locales/en/km2.json), and each stage says what it
// teaches and requires, so Tests/unit/kid.test.mjs can check that nothing
// is asked for before it has been taught and demonstrated.
//
// The board, the cards and the outcome are KM1's (interpreter.js): one Step
// moves one square, Wave happens where the walker stands, and the friend greets
// only a wave on the home square. Each repair task gives a supplied plan
// with a bug; any plan the interpreter says reaches the goal is accepted.
//
// The one new interaction is choosing a card: tap a card in the plan to
// choose it, and Remove takes the chosen card away (with nothing chosen,
// Remove takes the last card, as in KM1). Cards are still added at the end.

import { runPlan, MAX_CARDS } from "./interpreter.js";
import { RECOVERY } from "./km1.js";

// What every KM2 stage can assume from KM1 (its prerequisite): the
// controls KM1 teaches.
export const FROM_KM1 = ["speaker", "goal", "step", "wave", "plan", "play", "stop", "remove", "tryagain", "watch", "help", "friend", "order"];

export const STAGES = [
  {
    id: "bug",
    n: 1,
    home: 2,
    part: "B",
    teaches: ["bug"],
    requires: [],
    async run(ctx) {
      await ctx.say("km2.intro.1");
      await ctx.say("km2.intro.bug");
      await ctx.say("km2.intro.debug");
      await ctx.say("km2.intro.simple");
    },
  },
  {
    // A. Demonstration: waved too early. The guide shows the goal and the
    // plan, plays it, compares, then chooses the early Wave, removes it and
    // adds Wave at the end, and plays the fixed plan.
    id: "demo",
    n: 2,
    home: 2,
    part: "B",
    teaches: ["choose"],
    requires: ["play", "remove", "wave"],
    supplied: ["step", "wave", "step"],
    answer: ["step", "step", "wave"],
    async run(ctx) {
      ctx.showFriend(true);
      ctx.lightHome(true);
      await ctx.say("km2.goal");
      ctx.lightHome(false);
      await ctx.setPlan(this.supplied);
      await ctx.say("km2.demo.plan");
      await ctx.say("km2.demo.predict");
      await ctx.pause(1500);
      await ctx.say("km2.demo.run");
      await ctx.guideTap("play");
      ctx.pose("think");
      await ctx.say("km2.demo.result");
      await ctx.say("km2.demo.bug");
      ctx.reveal("choose");
      await ctx.say("km2.choose.intro");
      await ctx.guideChoose(1);
      await ctx.teach("remove", "km2.choose.remove");
      await ctx.guideTap("remove");
      await ctx.teach("wave", "km2.demo.wavelast");
      await ctx.guideTap("wave");
      await ctx.say("km2.demo.test");
      await ctx.guideTap("play");
      await ctx.say("km2.demo.fixed");
      await ctx.say("km2.demo.debugged");
      await ctx.resetPlan();
    },
  },
  {
    // B. Guided repair 1: one Step missing, and the Wave too early.
    id: "fix1",
    n: 3,
    home: 2,
    part: "B",
    teaches: [],
    requires: ["play", "choose", ...RECOVERY],
    practice: true,
    guided: true,
    supplied: ["step", "wave"],
    answer: ["step", "step", "wave"],
    async run(ctx) {
      await ctx.repairTask("km2.fix1.goal");
    },
  },
  {
    // C. Guided repair 2: one Step too many.
    id: "fix2",
    n: 4,
    home: 2,
    part: "B",
    teaches: [],
    requires: ["play", "choose", ...RECOVERY],
    practice: true,
    guided: true,
    supplied: ["step", "step", "step", "wave"],
    answer: ["step", "step", "wave"],
    async run(ctx) {
      await ctx.repairTask("km2.fix2.goal");
    },
  },
  {
    // D. Independent repair: the early wave again, home one square further.
    id: "indep",
    n: 5,
    home: 3,
    part: "B",
    teaches: [],
    requires: ["play", "choose", ...RECOVERY],
    practice: true,
    independent: true,
    supplied: ["step", "step", "wave", "step"],
    answer: ["step", "step", "step", "wave"],
    async run(ctx) {
      await ctx.say("km1.home.moved");
      await ctx.repairTask("km2.indep.goal");
    },
  },
  {
    id: "finish",
    n: 6,
    home: 3,
    part: "B",
    teaches: ["playagain"],
    requires: [],
    keepPlan: true,
    async run(ctx) {
      await ctx.say("km2.finish.1");
      ctx.reveal("playagain");
      await ctx.teach("playagain", "km1.finish.again");
      await ctx.only(["playagain"]);
    },
  },
];

// Why a valid plan missed (said after the child's play and after Watch
// again): message IDs, in order.
export function reasons(result, home) {
  const early = result.actions.some((a) => a.card === "wave" && a.to < home);
  switch (result.outcome) {
    case "short":
      return [home - result.end === 1 ? "km2.why.short1" : "km1.why.short", ...(early ? ["km2.why.alsowave"] : [])];
    case "past":
      return ["km1.why.past"];
    case "waveearly":
      return ["km1.why.wave"];
    case "nowave":
      return ["km1.why.nowave"];
    default:
      return [];
  }
}

// What to change in the plan as it is now (the guided prompts and Help's
// third rung). Never the supplied plan: it is worked out from the current
// cards, so it stays right after any edit.
//   early: the first Wave before home (index), to remove;
//   extra: a Step that walks past home (index), to remove;
//   short: one more Step is needed (added at the end);
//   wave:  home is reached; Wave goes last;
//   full:  a card must go first, and none is clearly wrong (index: last);
//   works: the plan reaches the goal.
export function diagnose(plan, home) {
  const result = runPlan(plan, { home, part: "B" });
  if (result.outcome === "success") return { kind: "works" };
  const early = result.actions.find((a) => a.card === "wave" && a.to < home);
  if (early) return { kind: "early", index: early.index };
  const extra = result.actions.find((a) => a.card === "step" && a.to > home);
  if (extra) return { kind: "extra", index: extra.index };
  // Every card left is needed; what's missing goes on the end.
  if (plan.length >= MAX_CARDS) return { kind: "full", index: plan.length - 1 };
  if (result.end < home) return { kind: "short" };
  return { kind: "wave" };
}

// Show me: the guide's edits from the plan as it is now to the answer,
// with the controls the child has: choose a card and Remove it, then add
// cards at the end. Cards that already start the answer, in order, are
// kept; every other card is removed first, so the plan never holds more
// than 4 cards.
export function repairSteps(plan, answer) {
  const keep = [];
  let j = 0;
  plan.forEach((card, i) => {
    if (j < answer.length && card === answer[j]) {
      keep.push(i);
      j += 1;
    }
  });
  const steps = [];
  // Remove from the right, so the earlier positions don't move.
  for (let i = plan.length - 1; i >= 0; i--) if (!keep.includes(i)) steps.push({ do: "remove", index: i });
  for (const card of answer.slice(j)) steps.push({ do: "add", card });
  return steps;
}

export const CONTROLS = ["speaker", "step", "wave", "choose", "play", "stop", "remove", "tryagain", "watch", "help", "playagain"];

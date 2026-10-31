// KM3 "Do it again" (Kid Mode development preview): the activity's
// language-neutral definition and its pure guidance logic
// (kid-mode/lessons/KM3-DO-IT-AGAIN.md). Like km1.js and km2.js it names
// message IDs, never words (kid-mode/locales/en/km3.json), and each stage
// says what it teaches and requires, so Tests/unit/kid.test.mjs can check
// that nothing is asked for before it has been taught and demonstrated.
//
// The board is KM1's. The one new card is Repeat Step (interpreter.js,
// Part "C"): it repeats Step 2 or 3 times, each repeat one ordinary Step.
// Any plan the interpreter says reaches the goal is accepted; a plan of
// separate Steps that works is a success too, and the child is offered,
// never told, to try it with Repeat.

import { runPlan, isRepeat, repeatCard, cardKey, withinLimits, COUNTS, MAX_CARDS } from "./interpreter.js";
import { RECOVERY } from "./km1.js";
import { FROM_KM1 } from "./km2.js";

// What every KM3 stage can assume: KM1's controls, and KM2's choosing a
// card in the plan.
export const FROM_EARLIER = [...FROM_KM1, "choose"];

export const STAGES = [
  {
    // Introduction: the two plans side by side, Step, Step and Repeat Step
    // × 2, with the two Steps the Repeat card makes shown one at a time.
    id: "again",
    n: 1,
    home: 2,
    part: "C",
    teaches: [],
    requires: [],
    async run(ctx) {
      await ctx.say("km3.intro.1");
      ctx.compare("plain");
      await ctx.say("km3.intro.look");
      await ctx.compareCount("plain", "km3.intro.steps");
      await ctx.compareCount("repeat", "km3.intro.repeat");
      ctx.compare("both");
      await ctx.say("km3.intro.same");
      await ctx.say("km3.intro.means");
      ctx.compare(null);
    },
  },
  {
    // Demonstration: Step, Step, Wave runs; then the guide builds Repeat
    // Step × 2, Wave and runs it, counting each repeated Step.
    id: "demo",
    n: 2,
    home: 2,
    part: "C",
    teaches: ["repeat", "count"],
    requires: ["step", "wave", "play"],
    async run(ctx) {
      ctx.showFriend(true);
      ctx.lightHome(true);
      await ctx.say("km2.goal");
      ctx.lightHome(false);
      await ctx.say("km3.demo.known");
      for (const card of ["step", "step", "wave"]) await ctx.guideTap(card);
      await ctx.guideTap("play", { count: true });
      await ctx.say("km3.demo.worked");
      await ctx.resetPlan();
      ctx.reveal("repeat");
      await ctx.teach("repeat", "km3.repeat.intro");
      await ctx.guideTap("repeat");
      await ctx.say("km3.repeat.card");
      ctx.reveal("count");
      await ctx.teach("count", "km3.count.intro");
      await ctx.guideTap("count2");
      await ctx.say("km3.count.two");
      await ctx.teach("wave", "km3.demo.wave");
      await ctx.guideTap("wave");
      await ctx.say("km3.demo.watch");
      await ctx.guideTap("play", { count: true });
      await ctx.say("km3.demo.same");
      await ctx.resetPlan();
    },
  },
  {
    // Guided practice 1: Repeat Step, choose 2, Wave, Play.
    id: "g1",
    n: 3,
    home: 2,
    part: "C",
    teaches: [],
    requires: ["repeat", "count", "wave", "play", ...RECOVERY],
    practice: true,
    guided: true,
    // The guided prompts ask for the count to be chosen even though a new
    // Repeat card already says 2.
    confirmCount: true,
    async run(ctx) {
      await ctx.say("km3.g1.goal");
      await ctx.practice();
    },
  },
  {
    // Guided practice 2: home three Steps away. The guide changes a count
    // from 2 to 3, then the child builds Repeat Step × 3, Wave.
    id: "g2",
    n: 4,
    home: 3,
    part: "C",
    teaches: [],
    requires: ["repeat", "count", "wave", "play", ...RECOVERY],
    practice: true,
    guided: true,
    async run(ctx) {
      await ctx.say("km1.home.moved");
      await ctx.say("km3.g2.three");
      await ctx.guideTap("repeat");
      await ctx.teach("count", "km3.count.change");
      await ctx.guideTap("count3");
      await ctx.say("km3.count.three");
      await ctx.resetPlan();
      await ctx.say("km3.g2.goal");
      await ctx.practice();
    },
  },
  {
    // On their own: home stays three Steps away, so the count must be
    // chosen (a new card says 2).
    id: "indep",
    n: 5,
    home: 3,
    part: "C",
    teaches: [],
    requires: ["repeat", "count", "wave", "play", ...RECOVERY],
    practice: true,
    independent: true,
    async run(ctx) {
      ctx.lightHome(true);
      await ctx.say("km3.indep.goal");
      ctx.lightHome(false);
      await ctx.practice();
    },
  },
  {
    id: "finish",
    n: 6,
    home: 3,
    part: "C",
    teaches: ["playagain"],
    requires: [],
    keepPlan: true,
    async run(ctx) {
      await ctx.say("km3.finish.1");
      ctx.reveal("playagain");
      await ctx.teach("playagain", "km1.finish.again");
      await ctx.only(["playagain"]);
    },
  },
];

// The plan Show me builds: Repeat Step as many times as home is away,
// then Wave.
export const answer = (home) => [repeatCard(home), "wave"];

// Why a valid plan missed (said after the child's play and after Watch
// again): message IDs, in order.
export function reasons(result, plan, home) {
  const early = result.actions.some((a) => a.card === "wave" && a.to < home);
  switch (result.outcome) {
    case "short":
      return ["km3.why.short", ...(early ? ["km2.why.alsowave"] : [])];
    case "past":
      return [plan.some(isRepeat) ? "km3.why.toomany" : "km1.why.past"];
    case "waveearly":
      return ["km3.why.wave"];
    case "nowave":
      return ["km1.why.nowave"];
    default:
      return [];
  }
}

// The edits a child can make: change the count of the Repeat card the
// count controls change (the last one, with no card chosen), take a card
// away, or add one at the end. In this order, so that of two equally
// short ways the count comes first.
function edits(plan) {
  const out = [];
  const last = plan.map(isRepeat).lastIndexOf(true);
  if (last >= 0) for (const count of COUNTS) if (count !== plan[last].count) out.push({ do: "count", index: last, count });
  plan.forEach((card, index) => out.push({ do: "remove", index, card: isRepeat(card) ? "repeat" : card }));
  if (plan.length < MAX_CARDS) for (const card of ["repeat", "wave", "step"]) out.push({ do: "add", card });
  return out;
}

export function applyEdit(plan, edit) {
  if (edit.do === "count") return plan.map((card, i) => (i === edit.index ? repeatCard(edit.count) : card));
  if (edit.do === "remove") return plan.filter((_, i) => i !== edit.index);
  return [...plan, edit.card === "repeat" ? repeatCard(2) : edit.card];
}

const works = (plan, home) => runPlan(plan, { home, part: "C" }).outcome === "success";

// The shortest edits from the plan to one that reaches the goal, among
// plans within the limits (never more than four cards or Steps). goal:
// "repeat", any working plan with a Repeat card; "answer", Show me's plan.
export function pathTo(plan, home, goal = "repeat") {
  const target = cardKeys(answer(home));
  const done = (p) => (goal === "answer" ? cardKeys(p) === target : p.some(isRepeat) && works(p, home));
  const seen = new Set([cardKeys(plan)]);
  let frontier = [{ plan, path: [] }];
  while (frontier.length) {
    const next = [];
    for (const { plan: p, path } of frontier) {
      if (done(p)) return path;
      for (const edit of edits(p)) {
        const q = applyEdit(p, edit);
        const key = cardKeys(q);
        if (seen.has(key) || !withinLimits(q)) continue;
        seen.add(key);
        next.push({ plan: q, path: [...path, edit] });
      }
    }
    frontier = next;
  }
  return null;
}

const cardKeys = (plan) => plan.map(cardKey).join(",");

// What to do next with the plan as it is now (the guided prompts and
// Help's third rung). Never worked out from where the task started.
//   works: the plan reaches the goal (with or without Repeat): test it;
//   count: tap this count (for the Repeat card at index);
//   remove: choose the card at index and take it away;
//   add: add this card at the end.
// How many edits the plan is from the goal (0: it works, with Repeat or
// without).
export const distance = (plan, home) => (works(plan, home) ? 0 : pathTo(plan, home).length);

export function nextMove(plan, home) {
  if (works(plan, home)) return { kind: "works" };
  const path = pathTo(plan, home);
  const [edit] = path;
  return { kind: edit.do, ...edit, distance: path.length };
}

// Show me: the guide's edits from the plan as it is now to Repeat Step,
// then Wave.
export const showSteps = (plan, home) => pathTo(plan, home, "answer");

export const CONTROLS = ["speaker", "step", "wave", "repeat", "count2", "count3", "choose", "play", "stop", "remove", "tryagain", "watch", "help", "goon", "playagain"];

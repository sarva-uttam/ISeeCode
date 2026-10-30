// KM1 "Step by step" (Kid Mode development preview): the activity's
// language-neutral definition. It names message IDs, never words (the words
// are in kid-mode/locales/<locale>/km1.json), and each stage says what it
// teaches and what it requires, so Tests/unit/kid.test.mjs can check that
// nothing is asked for before it has been taught and demonstrated
// (kid-mode/lessons/KM1-FIRST-ACTIVITY.md, section 3).
//
// run(ctx) is the stage's script. ctx is supplied by ui/js/kid/kidView.js;
// every await in a script can be cancelled (Restart, leaving the view).

// The controls a child needs to recover from a plan that misses, taught
// before any stage where a miss can happen.
export const RECOVERY = ["watch", "help", "tryagain", "remove"];

const say = (ctx, ...ids) => ids.reduce((p, id) => p.then(() => ctx.say(id)), Promise.resolve());

export const STAGES = [
  {
    id: "meet",
    n: 1,
    home: 2,
    part: "A",
    teaches: ["goal"],
    requires: [],
    async run(ctx) {
      await ctx.say("km1.meet.1");
      ctx.pose("point");
      ctx.lightHome(true);
      await ctx.say("km1.meet.2");
      ctx.lightHome(false);
      ctx.pose("idle");
      await ctx.say("km1.meet.3");
    },
  },
  {
    id: "hear",
    n: 2,
    home: 2,
    part: "A",
    teaches: ["speaker"],
    requires: [],
    errorless: true,
    async run(ctx) {
      ctx.reveal("speaker");
      await ctx.teach("speaker", "km1.hear.1");
      await ctx.only(["speaker"]);
    },
  },
  {
    id: "stepdemo",
    n: 3,
    home: 2,
    part: "A",
    teaches: ["step", "plan", "play"],
    requires: [],
    async run(ctx) {
      ctx.reveal("step", "plan");
      await ctx.teach("step", "km1.step.intro");
      await ctx.say("km1.step.means");
      await ctx.guideTap("step");
      await ctx.say("km1.step.demo.tap");
      ctx.reveal("play");
      await ctx.teach("play", "km1.play.intro");
      await Promise.all([ctx.guideTap("play"), ctx.say("km1.step.demo.watch")]);
      await ctx.resetPlan();
    },
  },
  {
    id: "a1",
    n: 4,
    home: 2,
    part: "A",
    teaches: [],
    requires: ["step", "play"],
    errorless: true,
    answer: ["step", "step"],
    async run(ctx) {
      ctx.spotlight("step");
      await ctx.say("km1.a1.tapstep");
      await ctx.only(["step"]);
      await ctx.say("km1.a1.again");
      await ctx.only(["step"]);
      await ctx.teach("play", "km1.a1.play");
      await ctx.only(["play"]);
      await ctx.succeed();
    },
  },
  {
    id: "remove",
    n: 5,
    home: 2,
    part: "A",
    teaches: ["tryagain", "remove"],
    requires: ["step", "play"],
    errorless: true,
    async run(ctx) {
      await ctx.say("km1.remove.watch");
      for (let i = 0; i < 4; i++) await ctx.guideTap("step");
      await ctx.guideTap("play");
      ctx.pose("think");
      await ctx.say("km1.remove.intro");
      ctx.reveal("tryagain");
      await ctx.teach("tryagain", "km1.tryagain.means");
      await ctx.guideTap("tryagain");
      ctx.reveal("remove");
      await ctx.teach("remove", "km1.remove.means");
      await ctx.guideTap("remove");
      await ctx.say("km1.remove.try");
      await ctx.only(["remove"]);
      await ctx.teach("play", "km1.a1.play");
      await ctx.only(["play"]);
      await ctx.succeed();
    },
  },
  {
    id: "watch",
    n: 6,
    home: 2,
    part: "A",
    teaches: ["watch", "stop"],
    requires: ["play"],
    errorless: true,
    keepPlan: true,
    async run(ctx) {
      ctx.reveal("watch");
      await ctx.teach("watch", "km1.watch.intro");
      await ctx.only(["watch"]);
      ctx.reveal("stop");
      await ctx.teach("play", "km1.stop.intro");
      await ctx.guideStop();
      await ctx.say("km1.stop.means");
      await ctx.resetPlan();
    },
  },
  {
    id: "help",
    n: 7,
    home: 3,
    part: "A",
    teaches: ["help"],
    requires: [],
    errorless: true,
    async run(ctx) {
      await ctx.say("km1.home.moved");
      ctx.reveal("help");
      await ctx.teach("help", "km1.help.intro");
      await ctx.only(["help"]);
      await ctx.say("km1.help.more");
    },
  },
  {
    id: "a2",
    n: 8,
    home: 3,
    part: "A",
    teaches: [],
    requires: ["step", "play", "stop", ...RECOVERY],
    practice: true,
    answer: ["step", "step", "step"],
    // Spoken when the plan has this many cards (until the first Play); the
    // hint follows after 8 s without a new card.
    prompts: [{ say: "km1.a2.ask", hint: "km1.a1.tapstep" }],
    async run(ctx) {
      await ctx.practice();
    },
  },
  {
    id: "wavedemo",
    n: 9,
    home: 2,
    part: "B",
    teaches: ["wave", "friend", "order"],
    requires: ["step", "play", "remove"],
    async run(ctx) {
      await ctx.say("km1.home.moved");
      ctx.showFriend(true);
      await ctx.say("km1.wave.friend");
      ctx.reveal("wave");
      await ctx.teach("wave", "km1.wave.intro");
      await ctx.say("km1.wave.means");
      for (const card of ["step", "step", "wave"]) await ctx.guideTap(card);
      await ctx.guideTap("play");
      await ctx.say("km1.wave.demo.right");
      for (let i = 0; i < 3; i++) await ctx.guideTap("remove");
      for (const card of ["wave", "step", "step"]) await ctx.guideTap(card);
      await ctx.guideTap("play", {
        onAction: async (action) => {
          if (action.card === "wave" && !action.seen) await ctx.say("km1.wave.demo.wrong");
        },
      });
      ctx.pose("think");
      await ctx.say("km1.order");
      await ctx.resetPlan();
    },
  },
  {
    id: "b",
    n: 10,
    home: 2,
    part: "B",
    teaches: [],
    requires: ["step", "wave", "play", "stop", ...RECOVERY],
    practice: true,
    answer: ["step", "step", "wave"],
    prompts: [
      { say: "km1.b.first", hint: "km1.a1.tapstep" },
      { say: "km1.b.next", hint: "km1.a1.tapstep" },
      { say: "km1.b.last", hint: "km1.b.tapwave" },
      { say: "km1.a1.play" },
    ],
    async run(ctx) {
      await ctx.say("km1.b.goal");
      await ctx.practice();
    },
  },
  {
    id: "indep",
    n: 11,
    home: 3,
    part: "B",
    teaches: [],
    requires: ["step", "wave", "play", "stop", ...RECOVERY],
    practice: true,
    independent: true,
    answer: ["step", "step", "step", "wave"],
    async run(ctx) {
      await say(ctx, "km1.home.moved", "km1.indep.goal");
      await ctx.practice();
    },
  },
  {
    id: "finish",
    n: 12,
    home: 3,
    part: "B",
    teaches: ["playagain"],
    requires: [],
    keepPlan: true,
    async run(ctx) {
      await ctx.say("km1.finish.1");
      ctx.reveal("playagain");
      await ctx.teach("playagain", "km1.finish.again");
      await ctx.only(["playagain"]);
    },
  },
];

// Controls the child can be asked to use, and what teaches each.
export const CONTROLS = ["speaker", "step", "wave", "play", "stop", "remove", "tryagain", "watch", "help", "playagain"];

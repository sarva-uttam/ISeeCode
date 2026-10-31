// Writes kid-mode/locales/en/KM1-RECORDING-LIST.md (and KM2's and KM3's
// below): every narration clip in KM1-SCRIPT.md as one numbered list for
// the voice review (number, ID,
// exact spoken wording with the names filled in, trigger, how it plays,
// what is on screen, pronunciation, file name), checked against the English
// messages.
//   node scripts/kid-recording-list.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const script = readFileSync(resolve(ROOT, "kid-mode/locales/en/KM1-SCRIPT.md"), "utf8");
const { messages, names } = JSON.parse(readFileSync(resolve(ROOT, "kid-mode/locales/en/km1.json"), "utf8"));
// The spoken words: the names filled in, as in the captions.
const spoken = (wording) => wording.replace(/\{(walker|friend)\}/g, (_, n) => names[n]);

// How each line plays (ui/js/kid/kidView.js, km1.js). By default a line
// plays in order: the activity waits for it before going on.
const CUT_SHORT = "Cut short if the child acts (taps a card or control) while it plays.";
const PLAYS = {
  "km1.a1.tapstep": "In order in stage 4; as an 8 s hint (stages 8, 10), cut short if the child acts.",
  "km1.a1.play": "In order in stages 4 and 5; as a stage 10 prompt, cut short if the child acts.",
  "km1.a2.ask": CUT_SHORT,
  "km1.b.first": CUT_SHORT,
  "km1.b.next": CUT_SHORT,
  "km1.b.last": CUT_SHORT,
  "km1.b.tapwave": CUT_SHORT,
  "km1.fb.retry": CUT_SHORT,
  "km1.fb.full": CUT_SHORT,
  "km1.fb.empty": CUT_SHORT,
  "km1.fb.stopped": CUT_SHORT,
  "km1.fb.success": "In order, alongside Celebrate (at least 3.7 s).",
  "km1.fb.system": "Shown with Restart; nothing follows until Restart.",
};
const NUMBER_PLAYS = "In order when Help counts; in Watch again, one per Step as the walker moves, each cutting off the one before.";

// What is on screen while it plays: the control or visual it refers to.
const VISUAL = {
  "km1.meet.1": "Mr. Bwoo, Idle, start square",
  "km1.meet.2": "Mr. Bwoo Point (Idle stands in); home lit",
  "km1.meet.3": "Scene",
  "km1.hear.1": "Speaker (spotlit)",
  "km1.step.intro": "Step card (spotlit)",
  "km1.step.means": "Step card",
  "km1.step.demo.tap": "Pointer taps Step; card enters slot 1",
  "km1.play.intro": "Play (spotlit), pointer taps it",
  "km1.step.demo.watch": "Mr. Bwoo Step, one square",
  "km1.a1.tapstep": "Step card",
  "km1.a1.again": "Step card; plan slot 2",
  "km1.a1.play": "Play",
  "km1.remove.watch": "Pointer: Step ×4, Play",
  "km1.remove.intro": "Mr. Bwoo Think, past home",
  "km1.remove.means": "Remove (spotlit), pointer taps it",
  "km1.remove.try": "Remove",
  "km1.watch.intro": "Watch again (spotlit)",
  "km1.home.moved": "Home moving to its new square",
  "km1.help.intro": "Help (spotlit)",
  "km1.help.more": "Help",
  "km1.a2.ask": "Plan; Step card",
  "km1.wave.friend": "Ms. Bloo at home, resting",
  "km1.wave.intro": "Wave card (spotlit)",
  "km1.wave.means": "Wave card",
  "km1.wave.demo.right": "Mr. Bwoo Wave at home; Ms. Bloo greeting (waves back)",
  "km1.wave.demo.wrong": "Mr. Bwoo Wave on the start square; Ms. Bloo resting (no greeting)",
  "km1.order": "Plan cards in order; Mr. Bwoo Think",
  "km1.b.goal": "Home and Ms. Bloo",
  "km1.b.first": "Plan slot 1",
  "km1.b.next": "Plan slot 2",
  "km1.b.last": "Plan slot 3",
  "km1.b.tapwave": "Wave card",
  "km1.indep.goal": "Home and Ms. Bloo",
  "km1.finish.1": "Mr. Bwoo Celebrate at home",
  "km1.finish.again": "Play again, Grown-ups",
  "km1.tryagain.means": "Try again (spotlit); Mr. Bwoo returns",
  "km1.stop.intro": "Play turning into Stop (spotlit)",
  "km1.stop.means": "Mr. Bwoo back on the start square",
  "km1.fb.success": "Mr. Bwoo Celebrate",
  "km1.fb.retry": "Mr. Bwoo Think; Watch again and Help",
  "km1.fb.help": "Help",
  "km1.fb.replay": "Watch again; slow replay follows",
  "km1.fb.full": "Full plan; Remove",
  "km1.fb.empty": "Empty plan; Step card",
  "km1.fb.system": "Scene dimmed; Restart",
  "km1.fb.stopped": "Mr. Bwoo back on the start square",
  "km1.hint.goal": "Home lit; Mr. Bwoo Point (Idle stands in)",
  "km1.hint.count": "Squares lighting in turn",
  "km1.hint.wavelast": "Wave card",
  "km1.hint.steps": "Step cards lighting in turn",
  "km1.hint.show": "Pointer fixes the plan",
  "km1.hint.yourturn": "Plan; Mr. Bwoo on the start square",
};
const NUMBER_VISUAL = "The square or Step card being counted";
const WHY_VISUAL = "Mr. Bwoo where the slow replay ended";

// Pronunciation and delivery.
function pronounce(r) {
  const notes = [];
  for (const n of r.names) notes.push(`Says "${names[n]}": how it is spoken awaits the owner's confirmation.`);
  if (/\b(Step|Steps|Wave|Play|Remove|Help|Stop)\b/.test(r.wording) && !/^km1\.num\./.test(r.id)) notes.push("Card and control names as ordinary words.");
  if (r.id.startsWith("km1.num.")) notes.push("Counting: level, about 0.5 s.");
  if (r.wording.trim().endsWith("?")) notes.push("A real question; leave a pause.");
  if (r.id === "km1.step.means" || r.id === "km1.wave.means") notes.push("Short pause at the colon.");
  if (r.id === "km1.watch.intro") notes.push("\"Watch again\" is the button's name.");
  return notes.join(" ") || "—";
}

const rows = [];
for (const line of script.split("\n")) {
  const m = /^\| ([CFHNW])(\d+)( ✱)? \| `([a-z0-9.]+)` \| ([^|]+) \|(.*)$/.exec(line);
  if (!m) continue;
  const [, group, num, name, id, wording, rest] = m;
  const cells = rest.split("|").map((c) => c.trim()).filter(Boolean);
  let trigger = cells[0] || "";
  if (group === "N") trigger = "Counting: Help's rungs 2 and 3 (H02, H04) and Watch again, one number per Step.";
  if (group === "W") trigger = `After Watch again's slow replay of a missed play: ${trigger}.`;
  if (messages[id] !== wording.trim()) throw new Error(`${id}: the script and km1.json differ`);
  const plays = group === "N" ? NUMBER_PLAYS : PLAYS[id] || "In order: the activity waits for it.";
  const visual = group === "N" ? NUMBER_VISUAL : group === "W" ? WHY_VISUAL : VISUAL[id];
  if (!visual) throw new Error(`${id}: no visual`);
  const used = [...wording.matchAll(/\{(walker|friend)\}/g)].map((x) => x[1]);
  if (Boolean(name) !== used.length > 0) throw new Error(`${id}: ✱ must mark exactly the clips that say a name`);
  const row = { no: `${group}${num}`, id, wording: spoken(wording.trim()), trigger, name: Boolean(name), names: [...new Set(used)], plays, visual };
  row.say = pronounce(row);
  rows.push(row);
}
const order = "CFHNW";
rows.sort((a, b) => order.indexOf(a.no[0]) - order.indexOf(b.no[0]) || Number(a.no.slice(1)) - Number(b.no.slice(1)));
// The script says 60; a different count is reported, never padded.
if (rows.length !== 60) throw new Error(`the script says 60 clips; found ${rows.length}`);
for (const id of [...Object.keys(PLAYS), ...Object.keys(VISUAL)]) if (!rows.some((r) => r.id === id)) throw new Error(`${id}: not in the script`);

const cell = (s) => s.replace(/\|/g, "\\|");
const out = [
  "# KM1 \"Step by step\": recording list (for the voice review)",
  "",
  "Generated by `scripts/kid-recording-list.mjs` from",
  "[KM1-SCRIPT.md](KM1-SCRIPT.md) (revision 4), checked word for word against",
  "`km1.json`. **Nothing has been recorded.** Recording starts only after the",
  "owner approves this list and the voice (D3).",
  "",
  "- **What to record:** one clip per row, the exact wording, in one adult",
  "  voice. The brief's audio requirements are in",
  "  [KM1-ASSET-BRIEF.md](../../lessons/KM1-ASSET-BRIEF.md), section 7.",
  "- **File names:** each file is named after its ID: `assets/kid/audio/en/<ID>.ogg`.",
  `- **Names:** the owner confirmed the characters' names: ${names.walker} (the walker) and ${names.friend} (the friend).`,
  `  The wording below is what is spoken, names filled in. The ${rows.filter((r) => r.name).length} rows marked ✱ say a name`,
  `  (${rows.filter((r) => r.names.includes("walker")).length} with ${names.walker}'s, ${rows.filter((r) => r.names.includes("friend")).length} with ${names.friend}'s). How the names are spoken **awaits the owner's`,
  "  confirmation**; these rows aren't recorded until then.",
  "- **Once recorded:** each clip is listed in `assets/kid/km1-manifest.json`",
  "  under `narration`, and the narration adapter plays it with its caption.",
  "- **Hear it again (the speaker)** replays the latest line from its start.",
  "  It always interrupts whatever line is playing; lines never queue behind",
  "  it. A new line likewise stops the one before it.",
  `- **Count:** ${rows.length} clips (C ${rows.filter((r) => r.no[0] === "C").length}, F ${rows.filter((r) => r.no[0] === "F").length}, H ${rows.filter((r) => r.no[0] === "H").length}, N ${rows.filter((r) => r.no[0] === "N").length}, W ${rows.filter((r) => r.no[0] === "W").length}), the total the script states.`,
  "",
  "| # | No. | ID | Exact wording | Trigger | How it plays | On screen | Pronunciation | File |",
  "|---|---|---|---|---|---|---|---|---|",
  ...rows.map((r, i) => `| ${i + 1} | ${r.no}${r.name ? " ✱" : ""} | \`${r.id}\` | ${cell(r.wording)} | ${cell(r.trigger)} | ${cell(r.plays)} | ${cell(r.visual)} | ${cell(r.say)} | \`${r.id}.ogg\` |`),
  "",
];
writeFileSync(resolve(ROOT, "kid-mode/locales/en/KM1-RECORDING-LIST.md"), out.join("\n"));
console.log(`${rows.length} clips written`);

// KM2 "Spot it. Fix it." and KM3 "Do it again": their scripts' rows
// already give the trigger, what is on screen and how each line plays;
// each list adds the spoken wording (names filled in), pronunciation and
// the file name. Clips an earlier activity has are not listed again.
for (const [km, title, json] of [["KM2", "Spot it. Fix it.", "km2.json"], ["KM3", "Do it again", "km3.json"]]) {
  const script2 = readFileSync(resolve(ROOT, `kid-mode/locales/en/${km}-SCRIPT.md`), "utf8");
  const messages2 = JSON.parse(readFileSync(resolve(ROOT, `kid-mode/locales/en/${json}`), "utf8")).messages;
  const revision = /Revision (\d+)/.exec(script2)?.[1];
  const rows2 = [];
  for (const line of script2.split("\n")) {
    const m = /^\| ([CFGHW])(\d+)( ✱)? \| `([a-z0-9.]+)` \| ([^|]+) \|(.*)$/.exec(line);
    if (!m) continue;
    const [, group, num, name, id, wording, rest] = m;
    const [trigger, visual, plays] = rest.split("|").map((c) => c.trim()).filter(Boolean);
    if (messages2[id] !== wording.trim()) throw new Error(`${id}: ${km}-SCRIPT.md and ${json} differ`);
    const used = [...wording.matchAll(/\{(walker|friend)\}/g)].map((x) => x[1]);
    if (Boolean(name) !== used.length > 0) throw new Error(`${id}: ✱ must mark exactly the clips that say a name`);
    if (!trigger || !visual || !plays) throw new Error(`${id}: trigger, on screen and how it plays are all needed`);
    const notes = [...new Set(used)].map((n) => `Says "${names[n]}": how it is spoken awaits the owner's confirmation.`);
    if (/\b(Step|Steps|Wave|Play|Remove|Repeat)\b/.test(wording)) notes.push("Card and control names as ordinary words.");
    if (/\b[23]\b/.test(wording)) notes.push("Numbers spoken as words.");
    if (wording.trim().endsWith("?") || /\?/.test(wording)) notes.push("A real question; leave a pause.");
    rows2.push({ no: `${group}${num}`, id, wording: spoken(wording.trim()), trigger, visual, plays, name: Boolean(name), say: notes.join(" ") || "—" });
  }
  const stated = Number(/## 2\. Narration clips \((\d+)\)/.exec(script2)?.[1]);
  if (rows2.length !== stated) throw new Error(`${km}-SCRIPT.md says ${stated} clips; found ${rows2.length}`);
  const count = (g) => rows2.filter((r) => r.no[0] === g).length;
  const reused = km === "KM2" ? "(\"You did it!\", the reasons, \"Let me show you.\", the numbers and others) are in KM1's list" : "(\"You did it!\", \"Let me show you.\", the numbers, KM2's prompts and others) are in KM1's and KM2's lists";
  const out2 = [
    `# ${km} "${title}": recording list (for the voice review)`,
    "",
    "Generated by `scripts/kid-recording-list.mjs` from",
    `[${km}-SCRIPT.md](${km}-SCRIPT.md) (revision ${revision}), checked word for word against`,
    `\`${json}\`. **Nothing has been recorded**, and no voice is chosen (D3).`,
    "",
    "- **File names:** `assets/kid/audio/en/<ID>.ogg`.",
    `- **Names:** the wording is what is spoken, names filled in. The ${rows2.filter((r) => r.name).length} rows marked ✱ say a name; how the names are spoken **awaits the owner's confirmation**.`,
    "- **Hear it again** replays the latest line from its start and interrupts whatever is playing; lines never queue. \"Cut short\" lines stop when the child acts.",
    `- **Clips reused** ${reused} and aren't listed again: ${km}-SCRIPT.md, section 4.`,
    `- **Count:** ${rows2.length} new clips (C ${count("C")}, F ${count("F")}, G ${count("G")}, H ${count("H")}, W ${count("W")}).`,
    "",
    "| # | No. | ID | Exact wording | Trigger | How it plays | On screen | Pronunciation | File |",
    "|---|---|---|---|---|---|---|---|---|",
    ...rows2.map((r, i) => `| ${i + 1} | ${r.no}${r.name ? " ✱" : ""} | \`${r.id}\` | ${cell(r.wording)} | ${cell(r.trigger)} | ${cell(r.plays)} | ${cell(r.visual)} | ${cell(r.say)} | \`${r.id}.ogg\` |`),
    "",
  ];
  writeFileSync(resolve(ROOT, `kid-mode/locales/en/${km}-RECORDING-LIST.md`), out2.join("\n"));
  console.log(`${km}: ${rows2.length} clips written`);
}

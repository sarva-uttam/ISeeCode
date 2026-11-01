// Kiddy Mode: the workspace regions a lesson step or contextual tutorial may
// point at. Lesson content names these ids, never selectors, so content
// can't reach arbitrary parts of the page; scripts/kiddy-content.mjs checks
// every id a step or tutorial uses against this list and index.html.
export const TARGETS = {
  chat: { selector: "#learningPanel", name: "Chat" },
  editor: { selector: "#editorRoot", name: "the code editor" },
  runButton: { selector: "#runBtn", name: "Run" },
  output: { selector: "#outputDrawer", name: "Output" },
  explainButton: { selector: "#explainBtn", name: "Explain" },
  chatTab: { selector: "#liveTab", name: "the Chat tab" },
  walkthroughTab: { selector: "#walkTab", name: "the Walkthrough tab" },
  documents: { selector: ".doc-strip", name: "the document tabs" },
  fileSave: { selector: ".editor-toolbar .toolbar-group:first-child", name: "File and Save" },
  languages: { selector: "#navLanguagesBtn", name: "Languages" },
};

// How a step uses attention (kid-mode/K3-CHAT-WORKSPACE.md):
//   conversation  Chat bright, the rest dimmed
//   feature       Chat and the target bright, the target outlined, a tip
//                 pointing at it
//   action        Chat and the target bright while the learner works; no tip
//   review        Chat and the target (usually Output) bright and outlined
export const ATTENTION = ["conversation", "feature", "action", "review"];

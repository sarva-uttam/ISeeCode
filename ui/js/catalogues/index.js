// Language registry. One place records, per language, how source is
// structured, which catalogue explains it, and which capabilities are
// verified. Explanation, diagnostics and execution are separate capabilities:
// a language can be explainable without being runnable.

import { cppLexicon } from "./cpp/lexicon.js";
import { cppCatalogue } from "./cpp/catalogue.js";
import { pythonLexicon } from "./python/lexicon.js";
import { pythonCatalogue } from "./python/catalogue.js";
import { javascriptLexicon } from "./javascript/lexicon.js";
import { javascriptCatalogue } from "./javascript/catalogue.js";
import { csharpLexicon } from "./csharp/lexicon.js";
import { csharpCatalogue } from "./csharp/catalogue.js";
import { DOTNET_RUNTIME, PYODIDE_RUNTIME, QUICKJS_RUNTIME } from "../run/runtimeManifest.js";

const RUN_UNAVAILABLE =
  "Running {label} code is not available yet. ISeeCode can explain your code without running it.";

export const LANGUAGES = [
  {
    id: "cpp",
    label: "C++",
    fileExtensions: [".cpp", ".cc", ".cxx", ".hpp", ".h"],
    structure: "brace",
    lexicon: cppLexicon,
    catalogue: cppCatalogue,
    capabilities: { explain: "starter", diagnostics: "structural", run: null },
  },
  {
    id: "python",
    label: "Python",
    fileExtensions: [".py"],
    structure: "indent",
    lexicon: pythonLexicon,
    catalogue: pythonCatalogue,
    // Verified in Stage 7D: Pyodide in a sandboxed frame and worker.
    capabilities: { explain: "starter", diagnostics: "structural", run: PYODIDE_RUNTIME },
  },
  {
    id: "javascript",
    label: "JavaScript",
    fileExtensions: [".js", ".mjs"],
    structure: "brace",
    lexicon: javascriptLexicon,
    catalogue: javascriptCatalogue,
    // Verified in Stage 7B: QuickJS in a sandboxed frame and worker.
    capabilities: { explain: "starter", diagnostics: "structural", run: QUICKJS_RUNTIME },
  },
  {
    id: "csharp",
    label: "C#",
    fileExtensions: [".cs"],
    structure: "brace",
    lexicon: csharpLexicon,
    catalogue: csharpCatalogue,
    // Verified in Stage 8B: Roslyn and the .NET browser runtime in a
    // sandboxed frame with separate compiler and program workers.
    capabilities: { explain: "starter", diagnostics: "structural", run: DOTNET_RUNTIME },
  },
];

const BY_ID = new Map(LANGUAGES.map((language) => [language.id, language]));

export const DEFAULT_LANGUAGE_ID = "cpp";

export function getLanguage(id) {
  const language = BY_ID.get(id);
  if (!language) throw new Error(`Unknown language: ${id}`);
  return language;
}

export function isLanguageId(id) {
  return BY_ID.has(id);
}

// Execution is reported only when a verified runtime exists for the language.
export function runAvailability(id) {
  const language = getLanguage(id);
  if (language.capabilities.run) return { available: true, runtime: language.capabilities.run };
  return { available: false, message: RUN_UNAVAILABLE.replace("{label}", language.label) };
}

export function languageForFileName(name) {
  const lower = String(name || "").toLowerCase();
  return LANGUAGES.find((language) => language.fileExtensions.some((ext) => lower.endsWith(ext))) || null;
}

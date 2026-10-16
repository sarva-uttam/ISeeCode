// Advisory language detection. The result is only ever used to offer
// "This looks like Python. Switch to Python?" — it never changes the selected
// language, the catalogue used or the explanations shown.

const SIGNALS = {
  cpp: [
    [/^\s*#include\s*[<"]/m, 6],
    [/\bstd::/, 5],
    [/\bcout\s*<</, 6],
    [/\bcin\s*>>/, 6],
    [/^\s*using\s+namespace\s+std\s*;/m, 6],
    [/\bint\s+main\s*\(/, 5],
    [/\bendl\b/, 3],
  ],
  python: [
    [/^\s*def\s+\w+\s*\(.*\)\s*:/m, 6],
    [/^\s*(if|elif|while|for)\b[^\n{;]*:\s*$/m, 4],
    [/^\s*elif\b/m, 6],
    [/^\s*print\s*\([^\n]*\)\s*$/m, 3],
    [/^\s*(from\s+\w+\s+)?import\s+\w+\s*$/m, 3],
    [/\bTrue\b|\bFalse\b|\bNone\b/, 2],
    [/^\s*#(?!include)/m, 1],
    [/\bin\s+range\s*\(/, 5],
    [/=\s*input\s*\(/, 4],
  ],
  javascript: [
    [/\bconsole\.log\s*\(/, 6],
    [/^\s*(let|const|var)\s+[A-Za-z_$][\w$]*\s*=/m, 4],
    [/^\s*function\s+\w+\s*\(/m, 5],
    [/=>\s*[{(\w]/, 3],
    [/===|!==/, 4],
    [/\bdocument\.|\bwindow\./, 5],
  ],
  csharp: [
    [/\bConsole\.(WriteLine|Write|ReadLine)\s*\(/, 6],
    [/^\s*using\s+System(\.[\w.]+)?\s*;/m, 6],
    [/\bstatic\s+void\s+Main\s*\(/, 6],
    [/^\s*namespace\s+[\w.]+/m, 4],
    [/\bstring\s+\w+\s*=/, 2],
    [/\b(public|private)\s+(static\s+)?(void|int|string)\s+\w+\s*\(/, 3],
    [/\bvar\s+\w+\s*=/, 1],
  ],
};

export function scoreLanguages(source) {
  const text = String(source || "");
  const scores = {};
  for (const [id, signals] of Object.entries(SIGNALS)) {
    scores[id] = signals.reduce((total, [pattern, weight]) => total + (pattern.test(text) ? weight : 0), 0);
  }
  return scores;
}

// Returns the language id to suggest, or null. A suggestion needs clear
// evidence for another language and little evidence for the selected one.
export function suggestLanguage(source, selectedId) {
  if (!String(source || "").trim()) return null;
  const scores = scoreLanguages(source);
  let best = null;
  for (const [id, score] of Object.entries(scores)) {
    if (!best || score > scores[best]) best = id;
  }
  if (!best || best === selectedId) return null;
  const bestScore = scores[best];
  const selectedScore = scores[selectedId] ?? 0;
  if (bestScore < 6) return null;
  if (selectedScore * 2 >= bestScore) return null;
  return best;
}

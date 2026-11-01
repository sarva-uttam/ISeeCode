# K1 palette revision: before and after

Real screenshots of the app (2 November 2026), captured by
`scripts/kiddy-palette-screens.mjs`. Each shows real Python source, the real
explanations and real Pyodide output. Nothing is mocked. `before/` is the
first K1 palette, which the owner rejected. `after/` is the revision awaiting
review. Both folders use the same file names, viewports and content, so they
can be compared file by file.

Start with the three side-by-side images:

- `compare-01-light-empty-first-visit.png`: an empty editor on a first
  visit, with the tutorial offer.
- `compare-02-light-python-walkthrough-output.png`: Python code with its
  Walkthrough and real Output.
- `compare-05-dark-python-walkthrough-output.png`: the same in Dark.

| File (in both folders) | Shows |
|---|---|
| `01`, `04` | Empty workspace, first visit, Light and Dark |
| `02`, `03` | Light, with the Walkthrough or Live meaning, plus Output |
| `05`, `06` | Dark, the same |
| `07`, `08` | High contrast, Light and Dark: the palette is set aside |
| `09` | Forced colours (emulated) |
| `10`, `11` | 390 px, Light and Dark: (a) the header and code, (b) Output and Live meaning |
| `12` | Enlarged text: the header wraps without overlapping |
| `13` | The Modes list |
| `14` | Normal after leaving the preview: the same code and Output, Normal's colours |
| `15`, `16` | Visible keyboard focus on Explain; Stop while a program runs |

The palette and its reasoning are in [../../K1-PALETTE.md](../../K1-PALETTE.md).
These screenshots are evidence for the owner's review, not approval.

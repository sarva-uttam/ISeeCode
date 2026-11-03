# Error and feedback catalogue

## Two layers, one truth

Show the supported child explanation first. Keep the exact engine/compiler diagnostic under Technical details. Never replace the actual error with an authored fake traceback. Engine wording, line numbers and underline positions vary; do not hard-code them as universal facts.

Source inspection and actual error category must support a specific diagnosis. A generic pattern such as “there is only one quote character” is insufficient: escaped quotes, comments and apostrophes can be valid. Use the existing lexer/parser where suitable. Unknown changes get the generic path.

| Trigger, confirmed against current source/result | Child wording | Next step | Important limit |
|---|---|---|---|
| Supplied missing-quote practice source | “Our message needs a quote mark at each end. Let’s look for the missing one.” | Insert the quote before existing closing punctuation | The bracket inside an unterminated string is not yet parsed as the call terminator |
| Missing closing round bracket supported by parse result | “An opening round bracket needs its closing partner. Let’s check this instruction.” | Highlight the matching pair in the source | Do not diagnose a missing bracket merely from a quote error |
| Curly quote delimiters with supporting diagnostic | “These curly marks do not work as quotes here. Try straight quote marks.” | Show the two exact straight delimiters | Curly punctuation inside a valid string is not itself an error |
| Undefined name with matching current name lookup | “This name has not been given a value here. Let’s check its spelling.” | Compare declaration/binding with use | Name scope, timing and shadowing can matter; do not always insert a declaration |
| Python indentation parse problem | “These lines need to line up for this group. Let’s compare them.” | Show intended block against current source | Indentation also carries meaning when valid; not all spacing surprises are syntax errors |
| C#/C++ missing semicolon supported by compiler | “This instruction needs its ending semicolon. Let’s find its end.” | Highlight only the relevant statement | Not every closing brace requires a semicolon; class definitions differ across languages |
| Wrong-case method name confirmed | “This name needs the same capital letters as the example.” | Compare exact spelling | print, console.log and Console.WriteLine have different exact spellings |
| Python EOFError at input | “There is no next input line. Add an answer in Program input before trying again.” | Keep source; edit prepared input | A supplied blank line is different from exhausted input |
| C# ReadLine returns null | “There is no next input line. This example checks for that.” | Follow null branch | This is a return value, not automatically an exception |
| Valid false condition or zero loop count | “This check did not choose the message. Let’s look at its value.” | Inspect condition/count | No output may be correct; do not show a syntax error |
| Function defined but not called | “The helper is ready, but no call asks it to work yet.” | Find or add the intended call | Valid silent program; no fake runtime error |
| Current code outside lesson recognition | “This lesson cannot explain this change yet. We can keep your code and look together.” | Preserve work and show normal fallback | Never call valid unfamiliar syntax wrong |
| Stop | “You stopped the program. You can try again when you are ready.” | Leave code and last result clearly labelled | Do not silently restart |
| Runtime load/system failure | “The coding tool could not finish. This is not a mistake in your code.” | Retry where supported or exit | Do not use this for actual learner syntax/runtime errors |

## Generic fallback

“The tool reported a problem with this example. Let’s look at the details together.”

For C++ in ISeeCode, do not imply any compiler diagnostic was observed: use “Let’s inspect this source together.” Teacher-native diagnostics remain in teacher evidence only.

## Help ladder, learner-controlled

1. Restate the intended small goal and highlight the relevant source.
2. Compare with a separate worked example.
3. Offer to demonstrate on a separate copy, with permission.

No timed escalation, compulsory fix, failure counter or deletion of child work. A valid-but-unexpected result is discussed against the child's stated goal, not treated as a language error.

## Recording records

Each micro-lesson contains stable help/feedback IDs in its source and recording inventory. The table here is the editorial decision guide, not an extra set of untracked runtime messages. During integration, any additional rendered caption must receive an ID and inventory entry.

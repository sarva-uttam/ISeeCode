# Kiddy Mode: proposed learning progression

Status: **curriculum preparation for owner review, 2 November 2026.** This
is not permission to build these lessons. Only the first topic has a
complete lesson ([lessons/say-hello](lessons/say-hello/README.md)), and
that is still a proposal. The order will be revised after the pilot is
observed with families (K7). Chibi ideas are written notes only; no
media is integrated.

## How the progression is meant to work

- **Each topic is one or two lessons** in the pilot's shape: demonstrate
  real code, guided change, prediction, the learner's own variation, and
  recovery. Each builds on the previous topic's program, so the code
  grows a little at a time.
- **Python first.** Topics 1–5 are proposed in Python, because its runtime
  is in the app and its syntax has the least punctuation. A child is not
  expected to learn four languages. JavaScript and C# versions can follow
  later as "the same idea, another language" for older children. C++ can
  be explained but not run, so it is not used for lessons that depend on
  Run.
- **Honest expectations.** A 5–6-year-old with a grown-up can be expected
  to make and run small changes and to talk about what changed. Reading
  long code, typing fluently and planning programs alone are not
  expected. Later topics (choices, repetition, reusable instructions)
  will usually need more adult support, and some children will not be
  ready for them. Nothing in Kiddy Mode claims mastery.
- **Reading and number demands** are kept below the coding idea: messages
  are read aloud, numbers stay under 10, and no task needs spelling to be
  correct.

| # | Topic | The coding idea | A concrete example (Python) | Prerequisites | A meaningful prediction or edit | A possible later concept-chibi demonstration (notes only) | Language notes |
|---|---|---|---|---|---|---|---|
| 1 | Output and messages | Code gives instructions; `print` writes a message in Output; changing the message changes the result | `print("Hello!")` | None | Predict what Output shows for a new message; change it to an animal sound | A chibi holding up a sign that changes when the message changes, shown only after a real run | JS `console.log("Hello!")` and C# `Console.WriteLine("Hello!");` add a prefix and a semicolon. C++ `std::cout` can be explained but not run. |
| 2 | More than one line | Lines run in order, from top to bottom | `print("Hello!")`<br>`print("I like cats!")` | 1 | Predict the order in Output; swap two lines and predict again | Two chibis taking turns to speak in line order, following the real Output lines | The same in all four languages; only Python has no semicolons |
| 3 | Names and values | A name can hold a value; `print(name)` writes the value, not the word | `pet = "cat"`<br>`print(pet)` | 1, 2 | Predict `print(pet)` vs `print("pet")`; change the value | A labelled box that a chibi puts a word into (the box is the name; the word is its value) | Python creates a name by assignment. JS needs `let`, C# a type such as `string`; teach those only in their own language. |
| 4 | Changing values | A name's value can change; what is printed depends on the value at that moment | `score = 1`<br>`print(score)`<br>`score = 2`<br>`print(score)` | 3 | Predict both outputs; move a `print` line and predict again | The chibi swapping the word in the box between two real `print` lines | `=` is assignment, not "equals". Avoid `score = score + 1` until numbers are comfortable. |
| 5 | Choices | `if` runs its lines only when a condition is true | `weather = "rain"`<br>`if weather == "rain":`<br>`    print("Take a coat!")` | 3, 4 | Change the value so the message does or doesn't appear, and predict first | A chibi choosing a coat or sunglasses, showing only the branch the real run took | Python's indentation is meaning; JS and C# use braces. `==` vs `=` needs its own care. |
| 6 | Repetition | A loop repeats its lines; the number decides how many times | `for i in range(3):`<br>`    print("Hop!")` | 2, 5 (indentation) | Predict how many Hop! lines appear; change 3 to 5 | A chibi hopping once per real output line, never more | `range(3)` gives 0, 1, 2: don't print `i` until later. JS and C# loop headers are much longer. |
| 7 | Reusable instructions | A function is a named set of instructions you can use again | `def cheer():`<br>`    print("Hooray!")`<br>`cheer()`<br>`cheer()` | 2, 6 | Predict how many Hooray! lines; add another `cheer()` | A chibi pressing the same "cheer" button twice, each press matching a real call | Define before calling in Python. Parameters and `return` are a later step, not this topic. |

## What each new lesson needs before it is built

The pilot's package, at the same level of detail:

- a lesson source;
- verified code and output;
- reviewed Kiddy wording for the constructs it uses;
- the dialogue with IDs;
- a recording inventory;
- a recognition table separating reliable checks from general help;
- an independent variation that accepts several answers.

Each lesson is reviewed before the next is written (K6).

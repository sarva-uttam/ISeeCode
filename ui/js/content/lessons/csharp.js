import { say, code, term } from "../../catalogues/shared/text.js";

export const csharpLessons = {
  "code-structure": {
    intro: [
      say`Code is written in ${term("lines")}, but C# reads ${term("expressions")}, ${term("statements")} and ${term("blocks")}, and none of them has to match a line. A line break is just space to C#.`,
      say`An ${term("expression")} is a sequence of operands and operators that is evaluated to a value, such as ${code("price * 3", "identifier")}. A ${term("statement")} is a complete command: it performs an action or controls what runs next, such as declaring a variable, assigning to it, calling a method, or choosing with ${code("if", "keyword")}. A ${term("block")} is ${code("{", "delimiter")} … ${code("}", "delimiter")} around a group of statements.`,
      say`These examples are statements. In a program they go inside a method such as ${code("Main", "identifier")}, or directly in the file when the project uses ${term("top-level statements")}. Both are valid C#.`,
    ],
    examples: [
      {
        heading: "An expression inside a statement",
        code: "int price = 4;\nint total = price * 3;",
        caption: say`Line 2 is a ${term("declaration statement")}. The initializer ${code("price * 3", "identifier")} is an expression within that statement: when the statement runs, it is evaluated and the result becomes the starting value of ${code("total", "identifier")}.`,
        annotate: [
          { find: "total", theory: say`The name of the new local variable. It is part of the statement, but not part of the expression.` },
          { find: "int total = price * 3;", show: "int total = … ;", span: "text", label: "Statement", term: "Declaration statement with an initializer", role: "range", theory: say`The whole statement, from ${code("int", "type")} to ${code(";", "delimiter")}: declare ${code("total", "identifier")} and give it a first value.` },
          { find: "price * 3", span: "text", label: "Expression", term: "Arithmetic expression; here the initializer", role: "range", theory: say`Reads ${code("price", "identifier")} and multiplies it by ${code("3", "literal")}. The expression produces a value; the statement stores it.` },
          { find: ";", nth: 1, theory: say`Ends the declaration statement. It belongs to the statement, not to the expression.` },
        ],
      },
      {
        heading: "One statement over two lines",
        code: "int price = 4;\nint total = price * 3\n    + 10;",
        caption: say`Line 2 on its own is not a complete statement: the expression continues with ${code("+ 10", "operator")} on line 3, and the statement ends at the ${code(";", "delimiter")} there.`,
        annotate: [
          { find: "+", label: "Expression continues", theory: say`The line break before it is just space, so ${code("price * 3", "identifier")} and ${code("+ 10", "operator")} form one expression.` },
          { find: ";", nth: 1, theory: say`Here the declaration statement ends, on line 3. C# looks for the ${code(";", "delimiter")}, not for the end of a line.` },
          { find: "int total = price * 3\n    + 10;", show: "int total = … ;", span: "lines", label: "Statement", term: "One declaration statement written over lines 2 and 3", role: "range", theory: say`Splitting a long statement is allowed; the indent on line 3 is only for readability.` },
        ],
      },
      {
        heading: "Two statements on one line",
        code: "int x = 3; int y = 2;",
        caption: say`One line, two declaration statements. One statement per line is the usual style, but it is not a rule of C#.`,
        annotate: [
          { find: "int x = 3;", span: "text", label: "Statement 1", term: "Declaration statement", role: "range", theory: say`A complete statement that ends with its ${code(";", "delimiter")}.` },
          { find: ";", label: "Terminator", theory: say`Ends statement 1, not the line.` },
          { find: "int y = 2;", span: "text", label: "Statement 2", term: "Declaration statement", role: "range", theory: say`A second, separate statement on the same line.` },
        ],
      },
      {
        heading: "A block groups statements",
        intro: say`${code("if (score > 10)", "keyword")} checks a condition, which must be a ${code("bool", "type")}: the code after it runs only when the condition is true. (The Conditions lesson covers ${code("if", "keyword")}.) Here, ${code("score", "identifier")} and ${code("level", "identifier")} are ${code("int", "type")} variables declared earlier, and what runs is a block.`,
        code: "if (score > 10)\n{\n    level = 2;\n    score = 0;\n}",
        caption: say`Five lines. C# style usually puts each brace on its own line, so here the block (lines 2–5) starts on a different line from the ${code("if", "keyword")} statement (lines 1–5). The block holds two statements, and C# treats the block itself as one statement: the body of the ${code("if", "keyword")}.`,
        annotate: [
          { find: "level = 2;", span: "lines", label: "Statement 1", term: "Expression statement: an assignment", role: "range", theory: say`An assignment expression followed by ${code(";", "delimiter")}. Only some expressions can be statements like this: assignments, method calls, ${code("++", "operator")}/${code("--", "operator")}, ${code("new", "keyword")} and ${code("await", "keyword")}.` },
          { find: "score = 0;", span: "lines", label: "Statement 2", term: "Expression statement: an assignment", role: "range", theory: say`The second statement in the block. Statements in a block run in order.` },
          { find: "{\n    level = 2;\n    score = 0;\n}", show: "{ … }", span: "lines", label: "Block", term: "Braces around a group of statements", role: "range", theory: say`From ${code("{", "delimiter")} to the matching ${code("}", "delimiter")}. A variable declared inside a block can be used only inside it. No ${code(";", "delimiter")} is needed after ${code("}", "delimiter")}.` },
          { find: "if (score > 10)\n{\n    level = 2;\n    score = 0;\n}", show: "if (…) { … }", span: "lines", label: "if statement", term: "Selection statement: condition and body", role: "range", theory: say`The whole ${code("if", "keyword")} statement: the condition and its body, the block. It contains the block, which contains the two statements.` },
        ],
      },
    ],
    sections: [
      { heading: "Line, expression, statement, block", body: [
        say`${term("Line")}: how the text is laid out. ${term("Expression")}: evaluated to a value (${code("price * 3", "identifier")}). ${term("Statement")}: a complete command (${code("int total = price * 3;", "type")}). ${term("Block")}: ${code("{ }", "delimiter")} around statements, and itself one statement.`,
      ] },
      { heading: "Not every expression can be a statement", body: [
        say`${code("price * 3;", "identifier")} on its own is an error in C#: it works out a value and does nothing with it. Assignments, method calls, ${code("++", "operator")} and ${code("--", "operator")}, ${code("new", "keyword")} and ${code("await", "keyword")} expressions can stand alone as statements.`,
      ] },
      { heading: "Where semicolons go", body: [
        say`Declaration and expression statements end with ${code(";", "delimiter")}. A block ends with ${code("}", "delimiter")} and needs no semicolon after it.`,
      ] },
    ],
    tryCode: "using System;\n\nint price = 4;\nint total = price * 3\n    + 10;\nint score = 12;\nint level = 1;\nif (score > 10)\n{\n    level = 2;\n    score = 0;\n}\nConsole.WriteLine(level);",
  },

  "parts-of-code": {
    intro: [say`Every piece of a statement has a name.`],
    examples: [
      {
        code: "int total = price * 2;",
        annotate: [
          { find: "int", label: "Keyword (type)", theory: say`A C# ${term("keyword")} that names the 32-bit integer type.` },
          { find: "total", label: "Identifier", theory: say`An ${term("identifier")}: a name you choose.` },
          { find: "=", label: "Operator", theory: say`Introduces the starting value.` },
          { find: "price", label: "Identifier", theory: say`A variable whose value is read.` },
          { find: "*", label: "Operator", theory: say`Multiplies.` },
          { find: "2", label: "Literal", theory: say`A ${term("literal")}: a value written in the code.` },
          { find: ";", label: "Punctuation", theory: say`Ends the statement.` },
        ],
      },
    ],
    sections: [{ heading: "Keywords and class names", body: [say`${code("string", "type")} and ${code("int", "type")} are keywords in C#. ${code("Console", "type")} is a class name from the ${code("System", "identifier")} namespace.`] }],
    tryCode: "int price = 5;\nint total = price * 2;",
  },

  variables: {
    intro: [say`A ${term("variable")} is a named place that stores a value. In C# every variable has a ${term("type")}, fixed when it is declared.`],
    examples: [
      {
        heading: "Creating a variable",
        code: "int age = 45;",
        caption: say`The whole line is a ${term("variable declaration with initialization")}: it creates an ${code("int", "type")} variable named ${code("age", "identifier")} and gives it the starting value ${code("45", "literal")}.`,
        annotate: [
          { find: "int", theory: say`Why it is here: C# must know the variable's type when it is declared. In C#, ${code("int", "type")} is always a 32-bit whole number (System.Int32), and ${code("age", "identifier")} can only ever hold int values.` },
          { find: "age", theory: say`Why it is here: the name lets later lines reach this variable. Names use letters, digits and _, can't start with a digit and are case-sensitive; by convention local variables use camelCase.` },
          { find: "=", term: "The = token introduces the initializer in this declaration", theory: say`Why it is here: it separates the new variable's name from its starting value. “Initializer” is a short teaching label for this role of ${code("=", "operator")}; the initializer itself is ${code("45", "literal")}. The variable is created and given its first value in one step.` },
          { find: "45", term: "Integer literal; here also the whole initializer expression", theory: say`Why it is here: it supplies the starting value. A ${term("literal")} is a value written directly in the code; here it is also the whole initializer expression.` },
          { find: ";", theory: say`Why it is here: C# requires ${code(";", "delimiter")} at the end of this statement. It ends the statement, not the line.` },
        ],
        after: [
          {
            heading: "How the parts work together",
            body: [
              say`${code("int", "type")} fixes the type, ${code("age", "identifier")} names the new variable, ${code("= 45", "literal")} gives it its first value and ${code(";", "delimiter")} ends the statement: one statement that declares and initializes.`,
              say`${code("int age;", "type")} would declare ${code("age", "identifier")} without a value. C# then won't let you read it until it has definitely been given one.`,
            ],
          },
        ],
      },
      {
        heading: "Changing it later",
        code: "int age = 45;\nage = 46;",
        caption: say`Line 1 creates ${code("age", "identifier")}. Line 2 is an ${term("assignment")}: no type in front, so no new variable; the existing one is given the value ${code("46", "literal")}.`,
        annotate: [
          { find: "age", nth: 1, theory: say`Refers to the variable declared on line 1. Without a type in front, this line uses it instead of declaring a new one.` },
          { find: "=", nth: 1, theory: say`Here ${code("=", "operator")} is the ${term("assignment operator")}: it replaces the variable's current value with the value on the right.` },
          { find: "46", theory: say`The new value, an integer literal. It fits, because ${code("age", "identifier")} is an ${code("int", "type")}.` },
          { find: ";", nth: 1, theory: say`Ends the assignment statement.` },
        ],
        after: [
          {
            heading: "Initialization or assignment?",
            body: [
              say`Line 1 declares ${code("age", "identifier")} and initializes it. Line 2 changes the value of the variable that already exists.`,
              say`An assignment must fit the variable's type and its ${term("scope")}: ${code('age = "old";', "identifier")} is a compile error because ${code("age", "identifier")} is an ${code("int", "type")}, and declaring ${code("int age", "type")} a second time in the same method is an error too.`,
            ],
          },
        ],
      },
    ],
    sections: [
      { heading: "Three levels of description", body: [say`${code("45", "literal")} is a literal. Here it is also the whole initializer expression. The entire line is a declaration.`] },
      { heading: "var", body: [say`${code("var age = 45;", "type")} still makes an ${code("int", "type")}: the compiler infers the type from the value when it compiles, and the type is then fixed.`] },
    ],
    tryCode: "int age = 45;\nage = 46;\ndouble height = 1.75;",
  },

  assignment: {
    intro: [say`Assignment changes the value of a variable that already exists.`],
    examples: [
      {
        code: "int age = 45;\nage = 46;",
        caption: say`Line 2 has no type, so it changes the existing variable.`,
        annotate: [
          { find: "age", nth: 1, label: "Identifier", theory: say`The variable declared on line 1.` },
          { find: "=", nth: 1, theory: say`Assignment: replaces 45 with 46.` },
          { find: "46", theory: say`The new value.` },
          { find: ";", nth: 1, theory: say`Ends the assignment statement.` },
        ],
      },
    ],
    sections: [{ heading: "= is not ==", body: [say`${code("=", "operator")} assigns; ${code("==", "operator")} compares. ${code("if (age = 18)", "keyword")} is a compile error in C#.`] }],
    tryCode: "int score = 0;\nscore = 10;\nscore += 5;",
  },

  conditions: {
    intro: [
      say`A ${term("condition")} lets a program choose what to do. In C# a condition must be a ${code("bool", "type")}: a value that is ${code("true", "literal")} or ${code("false", "literal")}. A ${term("comparison")} such as ${code("age >= 18", "identifier")} gives one.`,
      say`An ${code("if", "keyword")} statement checks its condition. When it is ${code("true", "literal")}, the block after it runs; when it is ${code("false", "literal")}, that block is skipped and the ${code("else", "keyword")} block, if there is one, runs instead.`,
    ],
    examples: [
      {
        heading: "A comparison gives true or false",
        code: "int age = 20;\nbool adult = age >= 18;",
        caption: say`Line 2 compares ${code("age", "identifier")} with ${code("18", "literal")} and stores the answer in a ${code("bool", "type")}. With ${code("age", "identifier")} set to 20 on line 1, the comparison would give ${code("true", "literal")}.`,
        annotate: [
          { find: "age", nth: 1, label: "Left operand", term: "The first value being compared", theory: say`Reads the current value of ${code("age", "identifier")}.` },
          { find: "age >= 18", span: "text", label: "Comparison", term: "Comparison expression: a bool", role: "range", theory: say`Its value is ${code("true", "literal")} if ${code("age", "identifier")} is at least 18, otherwise ${code("false", "literal")}.` },
          { find: ">=", label: "Comparison operator", term: "Greater than or equal to", theory: say`The others are ${code("==", "operator")} equal, ${code("!=", "operator")} not equal, ${code("<", "operator")}, ${code(">", "operator")} and ${code("<=", "operator")}.` },
          { find: "18", label: "Right operand", term: "The second value being compared", theory: say`An ${code("int", "type")} literal, compared with ${code("age", "identifier")}.` },
        ],
      },
      {
        heading: "The first line of an if statement",
        code: "if (age >= 18)",
        caption: say`Only the first line is shown here; the next figure shows the whole statement. The condition goes in parentheses after ${code("if", "keyword")}, and the block usually starts on the next line.`,
        annotate: [
          { find: "if", label: "Keyword", term: "Starts an if statement", theory: say`Tells C# that a choice follows.` },
          { find: "(", label: "Parenthesis", term: "Opens the condition", theory: say`C# requires parentheses around an ${code("if", "keyword")} condition.` },
          { find: "age >= 18", span: "text", label: "Condition", term: "A bool that decides which branch runs", role: "range", theory: say`Here the condition is the comparison from the previous figure.` },
          { find: ")", label: "Parenthesis", term: "Closes the condition", theory: say`The condition ends here.` },
        ],
      },
      {
        heading: "Two branches: if and else",
        code: "if (age >= 18)\n{\n    price = 10;\n}\nelse\n{\n    price = 5;\n}",
        caption: say`A ticket costs 10 for adults and 5 otherwise (${code("price", "identifier")} is an ${code("int", "type")} declared earlier). With ${code("age", "identifier")} set to 20, the condition would be ${code("true", "literal")}, so ${code("price", "identifier")} would become 10 and the ${code("else", "keyword")} block would be skipped. (This describes what the program would do; ISeeCode doesn't run it.)`,
        annotate: [
          { find: "{\n    price = 10;\n}", show: "{ … }", span: "lines", label: "Branch if true", term: "Runs only when the condition is true", role: "range", theory: say`The block after the condition.` },
          { find: "else", label: "Keyword", term: "Starts the else branch", theory: say`${code("else", "keyword")} has no condition of its own.` },
          { find: "else\n{\n    price = 5;\n}", show: "else { … }", span: "lines", label: "else branch", term: "Runs only when the condition is false", role: "range", theory: say`Optional. Without it, nothing extra happens when the condition is ${code("false", "literal")}.` },
          { find: "if (age >= 18)\n{\n    price = 10;\n}\nelse\n{\n    price = 5;\n}", show: "if (…) { … } else { … }", span: "lines", label: "if statement", term: "Condition plus both branches", role: "range", theory: say`The whole statement. Exactly one of its two branches runs each time it is reached.` },
        ],
      },
      {
        heading: "= assigns, == compares",
        code: "int score = 7;\nbool same = score == 7;\nscore = 8;",
        caption: say`Line 2 asks a question: is ${code("score", "identifier")} equal to 7? Line 3 stores 8 in ${code("score", "identifier")}.`,
        annotate: [
          { find: "=", nth: 2, label: "Assignment", term: "Stores a new value", theory: say`One equals sign: changes ${code("score", "identifier")} to 8.` },
          { find: "score == 7", span: "text", label: "Comparison", term: "Equality test: a bool", role: "range", theory: say`Leaves ${code("score", "identifier")} unchanged.` },
          { find: "==", label: "Equality operator", term: "Is equal to", theory: say`Two equals signs: compares.` },
        ],
      },
    ],
    sections: [
      { heading: "= in a condition", body: [
        say`${code("if (score = 8)", "keyword")} is an error in C#: the assignment gives an ${code("int", "type")}, and a condition must be a ${code("bool", "type")}. Write ${code("==", "operator")} to compare.`,
      ] },
      { heading: "Only bool conditions", body: [
        say`C# doesn't treat numbers, strings or ${code("null", "literal")} as true or false. ${code("if (count)", "keyword")} with an ${code("int", "type")} is an error; write ${code("if (count != 0)", "keyword")}. A ${code("bool", "type")} variable can be used directly: ${code("if (adult)", "keyword")}.`,
      ] },
      { heading: "Combining conditions", body: [say`${code("&&", "operator")} and, ${code("||", "operator")} or, ${code("!", "operator")} not. For more than two choices, chain ${code("else if", "keyword")}.`] },
    ],
    tryCode: 'using System;\n\nint age = 20;\nbool adult = age >= 18;\nint price = 0;\nif (age >= 18)\n{\n    price = 10;\n}\nelse\n{\n    price = 5;\n}\nConsole.WriteLine(price);\nint score = 7;\nbool same = score == 7;\nscore = 8;',
  },

  loops: {
    intro: [
      say`Programs often do the same action several times. You could write the action out once for each time, but a ${term("loop")} writes it once and repeats it. Each repetition is an ${term("iteration")}.`,
      say`Every loop here has the same parts: a ${term("starting value")}, a ${term("condition")} checked before each iteration (it must be a ${code("bool", "type")}; when it is ${code("false", "literal")}, the loop stops), a ${term("body")} that repeats, and an ${term("update")} that moves towards the stopping point.`,
    ],
    examples: [
      {
        heading: "Repeating by hand",
        code: "Console.Write(1);\nConsole.Write(2);\nConsole.Write(3);",
        caption: say`Three statements doing the same action with a different number. Fine for three, tiresome for a hundred.`,
        annotate: [
          { find: "Console.Write(1);", span: "lines", label: "Time 1", term: "The action, with 1", role: "range", theory: say`Writes 1 when the program runs.` },
          { find: "Console.Write(2);", span: "lines", label: "Time 2", term: "The same action, with 2", role: "range", theory: say`Only the number changes.` },
          { find: "Console.Write(3);", span: "lines", label: "Time 3", term: "The same action, with 3", role: "range", theory: say`A loop can do this with one copy of the action and a variable that counts.` },
        ],
      },
      {
        heading: "The parts of a while loop",
        code: "int count = 1;\nwhile (count <= 3)\n{\n    Console.Write(count);\n    count = count + 1;\n}",
        caption: say`The same three actions as a ${code("while", "keyword")} loop: ${code("count", "identifier")} goes 1, 2, 3, and the loop stops once it reaches 4.`,
        annotate: [
          { find: "while", label: "Keyword", term: "Starts a while loop", theory: say`Repeats while the condition is ${code("true", "literal")}.` },
          { find: "int count = 1;", span: "lines", label: "Starting value", term: "Declared before the loop", role: "range", theory: say`The counter starts at 1. It is declared before the loop so the condition can use it.` },
          { find: "count <= 3", span: "lines", label: "Condition", term: "A bool, checked before every iteration", role: "range", theory: say`Checked before the body each time, including the first. It must be a ${code("bool", "type")}: ${code("while (count)", "keyword")} with an ${code("int", "type")} is an error in C#.` },
          { find: "count = count + 1;", span: "lines", label: "Update", term: "Moves towards the stopping point", role: "range", theory: say`Without this line the condition would stay ${code("true", "literal")} and the loop would never stop.` },
          { find: "{\n    Console.Write(count);\n    count = count + 1;\n}", show: "{ … }", span: "lines", label: "Body", term: "The statements that repeat", role: "range", theory: say`Everything between the braces runs once per iteration, in order.` },
        ],
      },
      {
        heading: "Inside the loop or after it?",
        code: 'while (count <= 3)\n{\n    Console.Write(count);\n    count = count + 1;\n}\nConsole.Write("Done");',
        caption: say`The braces decide what repeats. The last line is after the closing ${code("}", "delimiter")}, so it is not part of the loop: it would run once, after the loop has finished.`,
        annotate: [
          { find: "Console.Write(count);", span: "lines", label: "In the body", term: "Repeats", role: "range", theory: say`Inside the braces: runs on every iteration.` },
          { find: "count = count + 1;", span: "lines", label: "In the body", term: "Repeats", role: "range", theory: say`Also inside: the update happens every iteration.` },
          { find: 'Console.Write("Done");', span: "lines", label: "After the loop", term: "Runs once, when the loop ends", role: "range", theory: say`After the ${code("}", "delimiter")}: not repeated.` },
        ],
      },
      {
        heading: "A counting for loop",
        code: "for (int i = 1; i <= 3; i++)",
        caption: say`Only the first line is shown. A ${code("for", "keyword")} loop puts the starting value, condition and update of a counting loop together in its header; the body follows in braces on the next lines.`,
        annotate: [
          { find: "for", label: "Keyword", term: "Starts a for loop", theory: say`Used when the loop counts.` },
          { find: "int i = 1", span: "text", label: "Initialization", term: "Runs once, before the first check", role: "range", theory: say`Creates the counter ${code("i", "identifier")}. It exists only inside the loop.` },
          { find: "i <= 3", span: "text", label: "Condition", term: "A bool, checked before every iteration", role: "range", theory: say`The body runs while this is ${code("true", "literal")}.` },
          { find: "i++", span: "text", label: "Update", term: "Runs after every iteration", role: "range", theory: say`Adds 1 to ${code("i", "identifier")}, then the condition is checked again.` },
        ],
      },
    ],
    sections: [
      {
        heading: "Teaching walkthrough: what the while loop would do",
        body: [say`A step-by-step description of the second figure when the program runs. It follows from the code; ISeeCode doesn't run it.`],
        steps: [
          say`${code("count", "identifier")} starts at 1.`,
          say`1 ${code("<=", "operator")} 3 is ${code("true", "literal")}, so the body runs: it would write 1, and ${code("count", "identifier")} becomes 2.`,
          say`2 ${code("<=", "operator")} 3 is ${code("true", "literal")}: it would write 2, and ${code("count", "identifier")} becomes 3.`,
          say`3 ${code("<=", "operator")} 3 is ${code("true", "literal")}: it would write 3, and ${code("count", "identifier")} becomes 4.`,
          say`4 ${code("<=", "operator")} 3 is ${code("false", "literal")}, so the loop stops. The program carries on after the closing ${code("}", "delimiter")}.`,
        ],
      },
      { heading: "Repeating or choosing?", body: [say`${code("if", "keyword")} checks its condition once and runs its block at most once. ${code("while", "keyword")} checks again after every iteration and keeps going while the condition is ${code("true", "literal")}.`] },
      { heading: "Common mistakes", body: [
        say`${term("No update")}: if nothing in the body changes ${code("count", "identifier")}, the condition stays ${code("true", "literal")} and the loop never ends. That is an ${term("infinite loop")}. Some programs loop forever on purpose, but here it would be a mistake.`,
        say`${term("Off by one")}: ${code("count < 3", "identifier")} instead of ${code("count <= 3", "identifier")} stops after 2, one iteration too early.`,
        say`${term("False from the start")}: with ${code("int count = 5;", "type")} the condition is already ${code("false", "literal")}, so the body runs zero times. That isn't an error.`,
        say`${term("Outside the braces")}: if ${code("count = count + 1;", "identifier")} were moved after the ${code("}", "delimiter")}, it would no longer repeat, and the loop would never end.`,
      ] },
      { heading: "foreach", body: [say`${code("foreach (int n in nums)", "keyword")} visits every item of an array or list.`] },
    ],
    tryCode: 'using System;\n\nint count = 1;\nwhile (count <= 3)\n{\n    Console.Write(count);\n    count = count + 1;\n}\nConsole.WriteLine("Done");\nfor (int i = 1; i <= 3; i++)\n{\n    Console.Write(i);\n}',
  },

  functions: {
    intro: [say`In C#, a function that belongs to a class is called a ${term("method")}.`],
    examples: [
      {
        code: "static int Add(int a, int b)\n{\n    return a + b;\n}\n\nint total = Add(2, 3);",
        annotate: [
          { find: "static", theory: say`Belongs to the class itself, so no object is needed to call it.` },
          { find: "int", label: "Return type", theory: say`The type of value the method gives back.` },
          { find: "Add", theory: say`The method's name (C# methods use PascalCase).` },
          { find: "a", label: "Parameter", theory: say`A ${term("parameter")} with its own type.` },
          { find: "return", theory: say`Gives back the result.` },
          { find: "2", label: "Argument", term: "A value passed in a call", theory: say`An ${term("argument")}: goes to ${code("a", "identifier")}.` },
        ],
      },
    ],
    sections: [{ heading: "Parameter or argument?", body: [say`Parameters are typed names in the declaration; arguments are values in the call.`] }],
    tryCode: "static int Add(int a, int b)\n{\n    return a + b;\n}\n\nint total = Add(2, 3);\nConsole.WriteLine(total);",
  },

  "program-structure": {
    intro: [say`A classic C# program starts in a ${code("Main", "identifier")} method inside a class. Newer programs may instead write statements directly at the top of one file (“top-level statements”).`],
    examples: [
      {
        code: 'using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine("Hello");\n    }\n}',
        annotate: [
          { find: "using", theory: say`Lets the file use ${code("System", "identifier")} names such as ${code("Console", "type")} directly.` },
          { find: "class", theory: say`Declares a class: a container for methods.` },
          { find: "Main", label: "Entry point", theory: say`Where the program starts.` },
          { find: 'Console.WriteLine("Hello");', label: "Statement", term: "A complete instruction", role: "range", theory: say`Writes Hello when the program runs.` },
        ],
      },
    ],
    sections: [{ heading: "Top-level statements", body: [say`In a modern project, a file containing just ${code('Console.WriteLine("Hello");', "identifier")} is also a complete program.`] }],
    tryCode: 'using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine("Hello");\n    }\n}',
  },
};

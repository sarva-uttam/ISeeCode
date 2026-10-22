import { say, code, term } from "../../catalogues/shared/text.js";

export const pythonLessons = {
  "code-structure": {
    intro: [
      say`Python reads code as ${term("statements")}, and it uses lines more directly than many languages: normally one statement per line, and the line break ends it. But a statement can still continue onto more lines, and an ${code("if", "keyword")} statement covers several lines with its block.`,
      say`An ${term("expression")} is a piece of code that is evaluated to a value, such as ${code("price * 3", "identifier")}. A ${term("statement")} is a unit of the program that does something or controls what runs next. ${term("Simple statements")} such as an assignment or a ${code("print(...)", "identifier")} call fit on one logical line; ${term("compound statements")} such as ${code("if", "keyword")}, ${code("for", "keyword")} and ${code("def", "keyword")} contain other statements in a ${term("block")}.`,
      say`In Python a block is shown by ${term("indentation")}, not by braces: the lines indented under a header that ends with ${code(":", "delimiter")} belong to it.`,
    ],
    examples: [
      {
        heading: "An expression inside an assignment",
        code: "price = 4\ntotal = price * 3",
        caption: say`Line 2 is an ${term("assignment statement")}. The expression on the right, ${code("price * 3", "identifier")}, is evaluated, and the name ${code("total", "identifier")} is bound to the result. In Python, assignment is a statement: the ${code("=", "operator")} is not part of the expression.`,
        annotate: [
          { id: "total", at: [10, 15], find: "total", theory: say`The name being assigned. It is part of the statement, but not part of the expression on the right.` },
          { id: "total-price-3", at: [10, 27], find: "total = price * 3", span: "text", label: "Statement", term: "Assignment statement", role: "range", theory: say`The whole line here: name, ${code("=", "operator")} and expression. It ends at the line break; no semicolon is needed.` },
          { id: "price-3", at: [18, 27], find: "price * 3", span: "text", label: "Expression", term: "Arithmetic expression: the value being assigned", role: "range", theory: say`Uses the value ${code("price", "identifier")} refers to and multiplies it by ${code("3", "literal")}. The expression produces a value; the assignment statement is what binds ${code("total", "identifier")} to it.` },
        ],
      },
      {
        heading: "One statement over two lines",
        code: "price = 4\ntotal = (price * 3\n         + 10)",
        caption: say`Normally a line break ends a statement. Inside brackets it doesn't: Python joins lines 2 and 3 into one ${term("logical line")}, so they form one assignment statement.`,
        annotate: [
          { id: "open-paren", at: [18, 19], find: "(", label: "Open bracket", term: "Opening parenthesis around the expression", theory: say`While a ${code("(", "delimiter")} is still open, a line break does not end the statement. That is why line 2 can stop after ${code("price * 3", "identifier")}.` },
          { id: "close-paren", at: [42, 43], find: ")", label: "Close bracket", term: "Closing parenthesis: the expression is complete", theory: say`Closes the bracket. Now the next line break ends the statement.` },
          { id: "total-price-3-10", at: [10, 43], find: "total = (price * 3\n         + 10)", show: "total = ( … )", span: "lines", label: "Statement", term: "One assignment statement written over lines 2 and 3", role: "range", theory: say`Two physical lines, one logical line, one statement. The indent of line 3 is only for readability: inside brackets it has no meaning.` },
        ],
      },
      {
        heading: "A block is marked by indentation",
        intro: say`${code("if score > 10:", "keyword")} checks a condition: the indented lines under it run only when the condition is true. (The Conditions lesson covers ${code("if", "keyword")}.) Here, ${code("score", "identifier")} and ${code("level", "identifier")} were assigned earlier.`,
        code: "if score > 10:\n    level = 2\n    score = 0\nprint(level)",
        caption: say`The header ends with ${code(":", "delimiter")}, and the two lines indented under it are its block. ${code("print(level)", "identifier")} is back at the indentation of the ${code("if", "keyword")}, so it is outside the block: it comes after the whole ${code("if", "keyword")} statement, whether or not the condition was true.`,
        annotate: [
          { id: "level-2", at: [19, 28], find: "level = 2", span: "lines", label: "Statement 1", term: "Assignment statement in the block", role: "range", theory: say`Indented under the header, so it belongs to the ${code("if", "keyword")}.` },
          { id: "score-0", at: [33, 42], find: "score = 0", span: "lines", label: "Statement 2", term: "Assignment statement in the block", role: "range", theory: say`Indented by the same amount as statement 1, so it is in the same block. Statements in a block run in order.` },
          { id: "level-2-score-0", at: [19, 42], find: "level = 2\n    score = 0", show: "(indented lines)", span: "lines", label: "Block", term: "The indented statements under the header", role: "range", theory: say`Python shows where the block starts and ends by indentation alone. There are no braces, and no ${code(";", "delimiter")} or keyword ends it; the first line that is less indented does.` },
          { id: "if-score-10-level-2-score-0", at: [0, 42], find: "if score > 10:\n    level = 2\n    score = 0", show: "if …: (block)", span: "lines", label: "if statement", term: "Compound statement: header and block", role: "range", theory: say`The header line and its block together make one compound statement. It contains the block, which contains the two statements.` },
          { id: "print-level", at: [43, 55], find: "print(level)", span: "text", label: "After the block", term: "A statement outside the if", role: "range", theory: say`Not indented, so it is not part of the block. A line with an indent that matches no enclosing level is an ${code("IndentationError", "identifier")}.` },
        ],
      },
    ],
    sections: [
      { heading: "Line, expression, statement, block", body: [
        say`${term("Line")}: how the text is laid out; normally one line holds one statement. ${term("Expression")}: produces a value (${code("price * 3", "identifier")}). ${term("Statement")}: does something or controls what runs (${code("total = price * 3", "identifier")}). ${term("Block")}: indented statements under a header ending in ${code(":", "delimiter")}.`,
      ] },
      { heading: "Semicolons and braces", body: [
        say`A line break ends a simple statement, so Python doesn't need ${code(";", "delimiter")}. It does allow ${code("x = 3; y = 2", "identifier")} to put two simple statements on one line, but Python's style guide (PEP 8) discourages it, and a semicolon never starts or ends a block. Braces ${code("{ }", "delimiter")} in Python make dictionaries and sets, not blocks.`,
      ] },
      { heading: "Indentation must be consistent", body: [
        say`Use the same indent (usually 4 spaces) for every line of a block. A backslash ${code("\\", "delimiter")} at the end of a line also continues a statement, but brackets are usually clearer.`,
      ] },
    ],
    tryCode: 'price = 4\ntotal = (price * 3\n         + 10)\nscore = 12\nlevel = 1\nif score > 10:\n    level = 2\n    score = 0\nprint(level)',
  },

  "parts-of-code": {
    title: "Keywords, names, literals, operators and delimiters",
    intro: [
      say`Goal: point at any piece of a short Python program and say what kind of piece it is and what it does there.`,
      say`Before you start: the first lesson showed that a program is made of ${term("statements")}. Each statement is made of smaller pieces called ${term("tokens")}, the way a sentence is made of words and punctuation marks. Spaces and comments separate tokens; they are not tokens themselves. Python does count the line break that ends a statement, and the indentation of a block, as tokens: that is how it knows where statements and blocks end.`,
      say`This lesson uses five kinds of token: ${term("keywords")}, ${term("names")}, ${term("literals")}, ${term("operators")} and ${term("delimiters")}. Python's own reference calls identifiers “names” and most punctuation “delimiters”, so this lesson does too. ${code("total", "identifier")} and ${code("price", "identifier")} below are ${term("variables")}: names that refer to values. The Variables lesson explains them in full.`,
    ],
    examples: [
      {
        heading: "Four kinds in one statement",
        code: "total = price * 2",
        caption: say`An ${term("assignment statement")} made of five tokens, plus the line break that ends it. There is no keyword here: Python creates a name by assigning to it, with no declaration word in front.`,
        annotate: [
          { id: "total", at: [0, 5], find: "total", label: "Name", term: "Identifier: the name being assigned", theory: say`A ${term("name")} (also called an ${term("identifier")}) is chosen by the programmer. After this line, ${code("total", "identifier")} refers to the result.` },
          { id: "equals", at: [6, 7], find: "=", label: "Delimiter", term: "Delimiter in an assignment statement", theory: say`Python's reference lists ${code("=", "operator")} among the ${term("delimiters")}, not the operators, because ordinary assignment is a statement, not part of an expression. When the statement runs, the expression on the right is evaluated and the name on the left is bound to the result; the statement itself produces no value. People often call ${code("=", "operator")} the assignment operator.` },
          { id: "price", at: [8, 13], find: "price", label: "Name", term: "Identifier: a name whose value is read", theory: say`Another name, assigned earlier. Its value is used in the calculation.` },
          { id: "times", at: [14, 15], find: "*", label: "Operator", term: "Multiplication operator", theory: say`An ${term("operator")} computes a new value from the values around it (its ${term("operands")}). ${code("price * 2", "identifier")} multiplies the value of ${code("price", "identifier")} by 2.` },
          { id: "2", at: [16, 17], find: "2", label: "Literal", term: "Integer literal", theory: say`A ${term("literal")} is a value written directly in the code. It never changes while the program runs.` },
        ],
        after: [
          {
            heading: "How the parts work together",
            body: [
              say`Python evaluates the expression on the right first: ${code("price * 2", "identifier")} (a name, an operator and a literal) computes a value. Then ${code("=", "operator")} binds the name ${code("total", "identifier")} to that value. The line break ends the statement; no semicolon is needed.`,
              say`Names and literals supply the values, operators compute with them, and delimiters and keywords give the statement its shape.`,
            ],
          },
        ],
      },
      {
        heading: "Kinds of literal",
        code: 'price = 4.5\nname = "Ana"\nready = True',
        caption: say`Three values written directly in the code, each of a different type: a floating-point number, a string and a Boolean.`,
        annotate: [
          { id: "4-5", at: [8, 11], find: "4.5", label: "Literal", term: "Floating-point literal (float)", theory: say`A number with a decimal point. The decimal separator is always a point: ${code("price = 4,5", "identifier")} would give ${code("price", "identifier")} two numbers, 4 and 5, not four and a half.` },
          { id: "ana", at: [19, 24], find: '"Ana"', label: "Literal", term: "String literal (str)", theory: say`Text in quotes; single and double quotes both work. The quotes mark where the text starts and ends; they aren't part of it.` },
          { id: "true", at: [33, 37], find: "True", label: "Keyword and literal", term: "True: a keyword that stands for a value", theory: say`${code("True", "literal")}, ${code("False", "literal")} and ${code("None", "literal")} are keywords that stand for values. Capital letters matter: ${code("true", "identifier")} would be an ordinary name.` },
        ],
      },
      {
        heading: "Keyword or built-in name?",
        code: "if ready:\n    print(total)",
        caption: say`${code("if", "keyword")} is part of the Python language. ${code("print", "identifier")} is not: it is the name of a ${term("built-in function")}, available without any ${code("import", "keyword")}.`,
        annotate: [
          { id: "if", at: [0, 2], find: "if", label: "Keyword", term: "Keyword that starts an if statement", theory: say`Reserved by the language, so it can't be used as a name. The Conditions lesson explains ${code("if", "keyword")}.` },
          { id: "ready", at: [3, 8], find: "ready", label: "Name", term: "Identifier: its value is checked", theory: say`A name assigned earlier. Its value decides whether the indented line runs.` },
          { id: "colon", at: [8, 9], find: ":", label: "Delimiter", term: "Ends the if header", theory: say`The colon ends the header; the indented line under it is the block.` },
          { id: "print", at: [14, 19], find: "print", label: "Name", term: "Built-in function name, not a keyword", theory: say`Python provides ${code("print", "identifier")} as a name, like one you could choose yourself. Its job is to show output.` },
          { id: "open-paren", at: [19, 20], find: "(", label: "Delimiter", term: "Opens the call's brackets", theory: say`Brackets after a name call it; the value inside, ${code("total", "identifier")}, is passed to ${code("print", "identifier")}.` },
        ],
      },
    ],
    sections: [
      {
        heading: "The five kinds",
        body: [say`A summary of the figures.`],
        table: {
          caption: say`The five kinds of token in the figures`,
          head: [say`Kind`, say`What it does`, say`Examples above`],
          rows: [
            [say`Keyword`, say`A reserved word with a fixed meaning`, say`${code("if", "keyword")}, ${code("True", "literal")}`],
            [say`Name`, say`Refers to a value, function or module`, say`${code("total", "identifier")}, ${code("price", "identifier")}, ${code("print", "identifier")}`],
            [say`Literal`, say`A value written directly in the code`, say`${code("2", "literal")}, ${code("4.5", "literal")}, ${code('"Ana"', "literal")}`],
            [say`Operator`, say`Computes a value from its operands`, say`${code("*", "operator")}`],
            [say`Delimiter`, say`Part of a statement's syntax: separates, groups, introduces or ends`, say`${code("=", "operator")}, ${code(":", "delimiter")}, ${code("(", "delimiter")}`],
          ],
        },
      },
      { heading: "Operator or delimiter?", body: [
        say`Python's reference lists ${term("operators")} such as ${code("+", "operator")}, ${code("*", "operator")}, ${code(">", "operator")} and ${code("==", "operator")}, which combine values in expressions, separately from ${term("delimiters")} such as ${code("(", "delimiter")}, ${code(")", "delimiter")}, ${code(",", "delimiter")}, ${code(":", "delimiter")} and ${code("=", "operator")}, which shape statements. It also says there is no clear, formal line between the two. Ordinary assignment is a statement, so its ${code("=", "operator")} produces no value; the separate ${code(":=", "operator")} operator is an assignment expression, not covered here.`,
        say`A few operators are words, not symbols: ${code("and", "keyword")}, ${code("or", "keyword")} and ${code("not", "keyword")} are keywords used as operators.`,
      ] },
      { heading: "Not everything coloured is a keyword", body: [
        say`The editor colours code by its role, and a colour doesn't always name the kind: ${code("True", "literal")} is coloured as a value, yet it is a keyword. Built-in names such as ${code("print", "identifier")}, ${code("input", "identifier")} and ${code("len", "identifier")} are names, not keywords.`,
      ] },
      { heading: "Common mistakes", body: [
        say`${term("A keyword as a name")}: ${code("class = 3", "keyword")} is a ${code("SyntaxError", "type")}, because ${code("class", "keyword")} is reserved. Choose another name, such as ${code("group", "identifier")}.`,
        say`${term("Hiding a built-in name")}: ${code("print = 5", "identifier")} is allowed, because ${code("print", "identifier")} is only a name, but afterwards ${code('print("Hi")', "identifier")} fails with ${code("TypeError", "type")}: the name now refers to 5, not to the function.`,
        say`${term("Quotes change the kind")}: ${code("total", "identifier")} is a name, but ${code('"total"', "literal")} is a string literal, so ${code('print("total")', "identifier")} shows the word total, not the value.`,
        say`${term("Capital letters matter")}: Python is case-sensitive. ${code("true", "identifier")} is not ${code("True", "literal")}, and ${code("Print", "identifier")} is not ${code("print", "identifier")}; using a name that was never assigned raises ${code("NameError", "type")}.`,
        say`${term("Name rules")}: a name uses letters, digits and ${code("_", "identifier")}, can't start with a digit (${code("2total", "identifier")} is not a name) and can't be a keyword.`,
      ] },
      { heading: "Try it", body: [
        say`${term("Try it")} loads a complete program that uses all five kinds; then use Run in the editor to execute it. It reads no input, so Program input can stay empty. From the code, the expected output is Big and then 10, each on its own line. That is what the code says it should print, not a recorded run.`,
      ] },
    ],
    tryCode: 'price = 5\ntotal = price * 2\nready = total > 8\nif ready:\n    print("Big")\nprint(total)',
  },

  variables: {
    title: "Variables: names and assignment",
    intro: [say`In Python a variable is a ${term("name")} that refers to a value. There is no type keyword and no separate declaration: an ${term("assignment")} binds a name to a value, creating the name if it doesn't exist yet.`],
    examples: [
      {
        heading: "Binding a name",
        code: "age = 45",
        caption: say`The whole line is an ${term("assignment statement")}. Because ${code("age", "identifier")} didn't exist yet, it creates the name and makes it refer to the value ${code("45", "literal")}.`,
        annotate: [
          { id: "age", at: [0, 3], find: "age", theory: say`Why it is here: this is the name (an ${term("identifier")}) that will refer to the value. Later lines use it to reach the value. Names use letters, digits and _, can't start with a digit and can't be keywords.` },
          { id: "equals", at: [4, 5], find: "=", theory: say`Why it is here: the ${term("assignment operator")} binds the name on the left to the value on the right. Python has no separate initializer: the first assignment both creates the name and gives it a value.` },
          { id: "45", at: [6, 8], find: "45", theory: say`Why it is here: it is the value the name will refer to, written directly as an integer ${term("literal")}. The value has the type ${code("int", "identifier")}; the name itself has no fixed type.` },
        ],
        after: [
          {
            heading: "How the parts work together",
            body: [
              say`Python works out the right-hand side first (${code("45", "literal")}), then binds the name ${code("age", "identifier")} to that value. The statement ends at the end of the line; no ${code(";", "delimiter")} is needed.`,
            ],
          },
        ],
      },
      {
        heading: "Changing it later",
        code: "age = 45\nage = 46",
        caption: say`Line 2 has the same form, but ${code("age", "identifier")} already exists, so it is ${term("rebound")}: the name now refers to ${code("46", "literal")} instead of ${code("45", "literal")}.`,
        annotate: [
          { id: "age", at: [9, 12], find: "age", theory: say`The same name as on line 1. Assigning to it again doesn't make a second ${code("age", "identifier")}.` },
          { id: "equals", at: [13, 14], find: "=", theory: say`Still the assignment operator: it makes the name on the left refer to the value on the right.` },
          { id: "46", at: [15, 17], find: "46", theory: say`The new value the name refers to.` },
        ],
        after: [
          {
            heading: "First assignment or rebinding?",
            body: [
              say`Both lines are assignments. The difference is whether the name already exists: line 1 creates ${code("age", "identifier")}, line 2 changes which value it refers to.`,
              say`Python lets a name be rebound to a value of another type (${code('age = "old"', "identifier")} would work), which C++ or C# would reject. Inside a function, assigning to a name makes it local to that function unless ${code("global", "keyword")} says otherwise.`,
            ],
          },
        ],
      },
    ],
    sections: [
      { heading: "No semicolon, no type", body: [say`Python doesn't need ${code(";", "delimiter")} or a type. ${code("int age = 45", "type")} is C-style syntax and is an error in Python.`] },
      { heading: "Values have types", body: [say`${code("45", "literal")} is an ${code("int", "identifier")}, ${code("1.75", "literal")} a ${code("float", "identifier")}, ${code('"Ana"', "literal")} a ${code("str", "identifier")}, ${code("True", "literal")} a ${code("bool", "identifier")}.`] },
    ],
    tryCode: 'age = 45\nage = 46\nname = "Ana"',
  },

  assignment: {
    title: "Assignment: binding a name again",
    intro: [
      say`Goal: read an assignment and say which name receives a value, what the value is, and what the name referred to before.`,
      say`Before you start: in Python a ${term("name")} refers to a value (the Variables lesson), and an ${term("expression")} is code that is evaluated to a value, such as ${code("count + 1", "identifier")} (the first lesson).`,
      say`An ${term("assignment statement")} ${term("binds")} a name to a value. There is no separate declaration: the first assignment to a name creates it, and a later assignment ${term("rebinds")} it to a new value.`,
    ],
    examples: [
      {
        heading: "Binding the name",
        code: "age = 45",
        caption: say`The first assignment to ${code("age", "identifier")}: the name now exists and refers to 45. No type and no declaration word are needed.`,
        annotate: [
          { id: "age", at: [0, 3], find: "age", label: "Name", term: "Bound here for the first time", theory: say`After this line, ${code("age", "identifier")} can be used to reach the value.` },
          { id: "equals", at: [4, 5], find: "=", term: "Binds the name to the value", theory: say`Python's assignment ${code("=", "operator")}. Assignment is a statement: it does its job and produces no value of its own.` },
          { id: "45", at: [6, 8], find: "45", label: "Value", term: "Integer literal: the right-hand expression", theory: say`Evaluated, and then the name is bound to the result.` },
        ],
      },
      {
        heading: "Binding it again later",
        code: "age = 45\nage = 46",
        caption: say`Line 2 rebinds ${code("age", "identifier")}: it now refers to 46. The value 45 is no longer reached through ${code("age", "identifier")}.`,
        annotate: [
          { id: "age", at: [9, 12], find: "age", label: "Target", term: "The name that receives the value", theory: say`The same name as on line 1. Python doesn't ask whether it existed before.` },
          { id: "equals", at: [13, 14], find: "=", term: "Rebinds the name", theory: say`The same statement as line 1; this time it replaces what ${code("age", "identifier")} referred to.` },
          { id: "46", at: [15, 17], find: "46", label: "New value", term: "The right-hand expression, here a literal", theory: say`Whatever is on the right is evaluated to one value; here it is simply 46.` },
          { id: "age-46", at: [9, 17], find: "age = 46", span: "lines", label: "Statement", term: "Assignment statement", role: "range", theory: say`The whole line. It ends at the line break.` },
        ],
      },
      {
        heading: "Using the old value",
        code: "count = 1\ncount = count + 1",
        caption: say`The same name appears on both sides of line 2. Python evaluates the right side first, with the value ${code("count", "identifier")} refers to now (1), giving 2; then it binds ${code("count", "identifier")} to 2. This is how a counter goes up.`,
        annotate: [
          { id: "count", at: [10, 15], find: "count", label: "Target", term: "Bound to the result", theory: say`The name that will refer to the new value.` },
          { id: "equals", at: [16, 17], find: "=", term: "Binds count to the result", theory: say`It doesn't say the two sides are equal; it binds the name on the left to the value of the right side.` },
          { id: "count-1", at: [18, 27], find: "count + 1", span: "text", label: "Right-hand expression", term: "Evaluated first: 1 + 1 gives 2", role: "range", theory: say`Uses the current value of ${code("count", "identifier")}. Only after it is evaluated is the name rebound.` },
          { id: "count-2", at: [18, 23], find: "count", label: "Reads the value", term: "The current value, 1", theory: say`On the right, a name means “the value it refers to now”.` },
        ],
      },
      {
        heading: "Assignment or comparison?",
        code: "age = 46\nsame = age == 46",
        caption: say`One ${code("=", "operator")} binds a name; two, ${code("==", "operator")}, compare two values and give ${code("True", "literal")} or ${code("False", "literal")}. Line 2 does both: it compares, then binds ${code("same", "identifier")} to the result.`,
        annotate: [
          { id: "equals", at: [4, 5], find: "=", label: "Assignment", term: "Binds age to 46", theory: say`Changes what ${code("age", "identifier")} refers to.` },
          { id: "equals-2", at: [14, 15], find: "=", label: "Assignment", term: "Binds same to the comparison's result", theory: say`Another assignment statement; its right side is the comparison.` },
          { id: "equal-to", at: [20, 22], find: "==", term: "Equality comparison", theory: say`Asks whether the two values are equal. It changes nothing.` },
          { id: "age-46", at: [16, 25], find: "age == 46", span: "text", label: "Comparison", term: "An expression with a bool result: here True", role: "range", theory: say`Reads ${code("age", "identifier")} (46) and compares it with 46.` },
        ],
      },
      {
        heading: "A shorter way: augmented assignment",
        code: "count += 2",
        caption: say`${code("+=", "operator")} adds to the current value. With a number such as ${code("count", "identifier")}, ${code("count += 2", "identifier")} gives the same result as ${code("count = count + 2", "identifier")}. Python's reference calls the two “similar, but not exactly equal”: the target is evaluated only once, and for some objects, such as lists, the change is made in place.`,
        annotate: [
          { id: "count", at: [0, 5], find: "count", label: "Target", term: "Read and then rebound", theory: say`Its current value is used, and the name is rebound to the result.` },
          { id: "plus-equals", at: [6, 8], find: "+=", term: "Augmented assignment: add, then rebind", theory: say`There are matching forms for other operators, such as ${code("-=", "operator")} and ${code("*=", "operator")}. Python has no ${code("++", "operator")}.` },
          { id: "2", at: [9, 10], find: "2", label: "Amount", term: "The right-hand expression", theory: say`The value added to ${code("count", "identifier")}.` },
        ],
      },
    ],
    sections: [
      {
        heading: "How the parts work together",
        body: [
          say`An assignment statement has a ${term("target")} on the left, ${code("=", "operator")}, and an expression on the right. Python evaluates the right side first and then binds the target name to the result; the name stops referring to its old value.`,
          say`Assignment is a statement, not an expression, so it has no value: ${code("if age = 46:", "keyword")} is a ${code("SyntaxError", "type")}. (Python's separate ${code(":=", "operator")} operator is an assignment expression; it isn't covered here.)`,
        ],
      },
      {
        heading: "Teaching walkthrough: what the code would do",
        body: [say`A step-by-step description of the figures when the program runs. It follows from the code; it is not a recorded execution. Use Try it, then Run in the editor, to execute supported code.`],
        steps: [
          say`${code("age = 45", "identifier")} binds ${code("age", "identifier")} to 45.`,
          say`${code("age = 46", "identifier")}: the right side is 46; ${code("age", "identifier")} is rebound to it.`,
          say`${code("count = 1", "identifier")} binds ${code("count", "identifier")} to 1.`,
          say`${code("count = count + 1", "identifier")}: the right side, 1 + 1, gives 2; then ${code("count", "identifier")} is rebound to 2.`,
          say`${code("count += 2", "identifier")} adds 2 to the current value, so ${code("count", "identifier")} refers to 4.`,
        ],
      },
      { heading: "First binding or rebinding?", body: [
        say`Both are written the same way. Python doesn't need a declaration first, and a name can be rebound to a value of a different type: ${code('age = "old"', "identifier")} is allowed, though usually confusing.`,
        say`Inside a function, assigning to a name makes that name ${term("local")} to the whole function. So a function that runs ${code("count += 1", "identifier")}, for a ${code("count", "identifier")} assigned outside it, raises ${code("UnboundLocalError", "type")}; the Functions lesson covers local names.`,
      ] },
      { heading: "Common mistakes", body: [
        say`${term("= instead of ==")}: ${code("if age = 46:", "keyword")} is a ${code("SyntaxError", "type")}. Write ${code("age == 46", "identifier")} to compare.`,
        say`${term("The wrong way round")}: ${code("46 = age", "literal")} is a ${code("SyntaxError", "type")}. The name goes on the left; a literal can't be assigned to.`,
        say`${term("Using a name before binding it")}: ${code("print(score)", "identifier")} before any ${code("score = …", "identifier")} raises ${code("NameError", "type")}.`,
        say`${term("Expecting other names to follow")}: after ${code("total = count * 2", "identifier")}, a later ${code("count = 10", "identifier")} doesn't change ${code("total", "identifier")}. The right side was evaluated once, when that line ran.`,
      ] },
      { heading: "Try it", body: [
        say`${term("Try it")} loads a complete program with these statements; then use Run in the editor to execute it. It reads no input, so Program input can stay empty. From the code, the expected output is 46, then 4, then age is 46, each on its own line. That is what the code says it should print, not a recorded run.`,
      ] },
    ],
    tryCode: 'age = 45\nage = 46\ncount = 1\ncount = count + 1\ncount += 2\nprint(age)\nprint(count)\nif age == 46:\n    print("age is 46")',
  },

  conditions: {
    intro: [
      say`A ${term("condition")} lets a program choose what to do. Often it is a ${term("comparison")} such as ${code("age >= 18", "identifier")}, which works out to ${code("True", "literal")} or ${code("False", "literal")}.`,
      say`An ${code("if", "keyword")} statement checks its condition. When it is true, the indented block under it runs; when it is false, that block is skipped. ${code("elif", "keyword")} adds more conditions to try in order, and ${code("else", "keyword")} covers everything left. At most one branch runs.`,
    ],
    examples: [
      {
        heading: "A comparison gives True or False",
        code: "age = 20\nadult = age >= 18",
        caption: say`Line 2 compares ${code("age", "identifier")} with ${code("18", "literal")} and assigns the answer to ${code("adult", "identifier")}. With ${code("age", "identifier")} set to 20 on line 1, the comparison would give ${code("True", "literal")}.`,
        annotate: [
          { id: "age", at: [17, 20], find: "age", label: "Left operand", term: "The first value being compared", theory: say`Uses the value ${code("age", "identifier")} refers to.` },
          { id: "age-18", at: [17, 26], find: "age >= 18", span: "text", label: "Comparison", term: "Comparison expression: True or False", role: "range", theory: say`An expression whose value is a ${code("bool", "type")}: ${code("True", "literal")} if ${code("age", "identifier")} is at least 18, otherwise ${code("False", "literal")}.` },
          { id: "at-least", at: [21, 23], find: ">=", label: "Comparison operator", term: "Greater than or equal to", theory: say`The others are ${code("==", "operator")} equal, ${code("!=", "operator")} not equal, ${code("<", "operator")}, ${code(">", "operator")} and ${code("<=", "operator")}.` },
          { id: "18", at: [24, 26], find: "18", label: "Right operand", term: "The second value being compared", theory: say`An integer literal, compared with ${code("age", "identifier")}.` },
        ],
      },
      {
        heading: "The header of an if statement",
        code: "if age >= 18:",
        caption: say`Only the first line is shown here; the next figure shows the whole statement. Python needs no parentheses around the condition, but the line must end with a colon.`,
        annotate: [
          { id: "if", at: [0, 2], find: "if", label: "Keyword", term: "Starts an if statement", theory: say`Tells Python that a choice follows.` },
          { id: "age-18", at: [3, 12], find: "age >= 18", span: "text", label: "Condition", term: "Decides whether the block runs", role: "range", theory: say`Here the condition is the comparison from the previous figure.` },
          { id: "colon", at: [12, 13], find: ":", label: "Colon", term: "Ends the header", theory: say`The indented block that belongs to the ${code("if", "keyword")} starts on the next line.` },
        ],
      },
      {
        heading: "Two branches: if and else",
        code: "if age >= 18:\n    price = 10\nelse:\n    price = 5",
        caption: say`A ticket costs 10 for adults and 5 otherwise. With ${code("age", "identifier")} set to 20, the condition would be true, so ${code("price", "identifier")} would become 10 and the ${code("else", "keyword")} block would be skipped. (This figure explains what the code would do; it is not a recorded execution. Use Try it, then Run in the editor, to execute supported code.)`,
        annotate: [
          { id: "price-10", at: [18, 28], find: "price = 10", span: "lines", label: "Branch if true", term: "Indented under the if", role: "range", theory: say`Runs only when the condition is true. Indentation, not braces, shows that it belongs to the ${code("if", "keyword")}.` },
          { id: "else", at: [29, 33], find: "else", label: "Keyword", term: "Starts the else branch", theory: say`Lined up with ${code("if", "keyword")} and followed by a colon. It has no condition of its own.` },
          { id: "price-5", at: [39, 48], find: "price = 5", span: "lines", label: "else branch", term: "Indented under else", role: "range", theory: say`Runs only when the condition is false. ${code("else", "keyword")} is optional.` },
          { id: "if-age-18-price-10-else-price-5", at: [0, 48], find: "if age >= 18:\n    price = 10\nelse:\n    price = 5", show: "if …: … else: …", span: "lines", label: "if statement", term: "Header, branches and else", role: "range", theory: say`One compound statement. Exactly one of its two branches runs.` },
        ],
      },
      {
        heading: "More choices: elif",
        code: "if age >= 65:\n    price = 7\nelif age >= 18:\n    price = 10\nelse:\n    price = 5",
        caption: say`Python checks the conditions from the top and runs the first branch whose condition is true. With ${code("age", "identifier")} 20, ${code("age >= 65", "identifier")} would be false and ${code("age >= 18", "identifier")} true, so ${code("price", "identifier")} would become 10.`,
        annotate: [
          { id: "if-age-65-price-7", at: [0, 27], find: "if age >= 65:\n    price = 7", show: "if …:", span: "lines", label: "if branch", term: "Checked first", role: "range", theory: say`Runs when ${code("age >= 65", "identifier")} is true.` },
          { id: "elif-age-18-price-10", at: [28, 58], find: "elif age >= 18:\n    price = 10", show: "elif …:", span: "lines", label: "elif branch", term: "Checked only if the branches above were false", role: "range", theory: say`${code("elif", "keyword")} is short for “else if”. There can be several.` },
          { id: "else-price-5", at: [59, 78], find: "else:\n    price = 5", show: "else:", span: "lines", label: "else branch", term: "When no condition was true", role: "range", theory: say`Optional. Without it, no branch runs when every condition is false.` },
        ],
      },
      {
        heading: "= assigns, == compares",
        code: "score = 7\nsame = score == 7\nscore = 8",
        caption: say`Line 2 asks a question: is ${code("score", "identifier")} equal to 7? Line 3 assigns 8 to ${code("score", "identifier")}.`,
        annotate: [
          { id: "equals", at: [34, 35], find: "=", label: "Assignment", term: "Binds the name to a new value", theory: say`One equals sign: ${code("score", "identifier")} now refers to 8.` },
          { id: "score-7", at: [17, 27], find: "score == 7", span: "text", label: "Comparison", term: "Equality test: True or False", role: "range", theory: say`Leaves ${code("score", "identifier")} unchanged.` },
          { id: "equal-to", at: [23, 25], find: "==", label: "Equality operator", term: "Is equal to", theory: say`Two equals signs: compares.` },
        ],
      },
    ],
    sections: [
      { heading: "= in a condition", body: [
        say`${code("if score = 8:", "keyword")} is a ${code("SyntaxError", "identifier")} in Python: an assignment is a statement and can't be a condition. Write ${code("==", "operator")} to compare. (Python 3.8 added ${code(":=", "operator")}, which assigns inside an expression; it isn't needed here.)`,
      ] },
      { heading: "Conditions that aren't comparisons", body: [
        say`Any value can be a condition. ${code("False", "literal")}, ${code("None", "literal")}, zero, an empty string ${code('""', "literal")} and an empty list ${code("[]", "delimiter")} count as false; almost everything else counts as true. So ${code("if name:", "keyword")} means “if name is not empty”. This is called ${term("truthiness")}.`,
      ] },
      { heading: "Combining conditions", body: [
        say`${code("and", "operator")}, ${code("or", "operator")} and ${code("not", "operator")} combine conditions. Python also allows chains such as ${code("13 <= age < 20", "literal")}.`,
      ] },
    ],
    tryCode: 'age = 20\nadult = age >= 18\nif age >= 65:\n    price = 7\nelif age >= 18:\n    price = 10\nelse:\n    price = 5\nprint(price)\nscore = 7\nsame = score == 7\nscore = 8',
  },

  loops: {
    intro: [
      say`Programs often do the same action several times. You could write the action out once for each time, but a ${term("loop")} writes it once and repeats it. Each repetition is an ${term("iteration")}.`,
      say`Python has two loops. A ${code("for", "keyword")} loop takes the values of a sequence one at a time, such as the numbers from ${code("range(...)", "identifier")}, and runs its body once for each. A ${code("while", "keyword")} loop repeats while a condition stays true. In both, the ${term("body")} is the indented block under the header.`,
    ],
    examples: [
      {
        heading: "Repeating by hand",
        code: "print(1)\nprint(2)\nprint(3)",
        caption: say`Three statements doing the same action with a different number. Fine for three, tiresome for a hundred.`,
        annotate: [
          { id: "print-1", at: [0, 8], find: "print(1)", span: "lines", label: "Time 1", term: "The action, with 1", role: "range", theory: say`Prints 1 when the program runs.` },
          { id: "print-2", at: [9, 17], find: "print(2)", span: "lines", label: "Time 2", term: "The same action, with 2", role: "range", theory: say`Only the number changes.` },
          { id: "print-3", at: [18, 26], find: "print(3)", span: "lines", label: "Time 3", term: "The same action, with 3", role: "range", theory: say`A loop can do this with one copy of the action.` },
        ],
      },
      {
        heading: "A for loop over range",
        code: "for n in range(1, 4):",
        caption: say`Only the header is shown; the indented body follows (next figure). ${code("range(1, 4)", "identifier")} gives the numbers 1, 2 and 3: it starts at 1 and stops ${term("before")} 4.`,
        annotate: [
          { id: "for", at: [0, 3], find: "for", label: "Keyword", term: "Starts a for loop", theory: say`Repeats the body once for each value.` },
          { id: "n", at: [4, 5], find: "n", label: "Loop variable", term: "Takes each value in turn", theory: say`On each iteration ${code("n", "identifier")} refers to the next number: 1, then 2, then 3. Python sets it; there is no update to write.` },
          { id: "in", at: [6, 8], find: "in", label: "Keyword", term: "Separates the variable from the values", theory: say`Read it as “for each n in …”.` },
          { id: "range-1-4", at: [9, 20], find: "range(1, 4)", span: "text", label: "Values to go through", term: "The numbers 1, 2, 3", role: "range", theory: say`${code("range(start, stop)", "identifier")} counts from start up to, but not including, stop. ${code("range(3)", "identifier")} would give 0, 1, 2.` },
          { id: "colon", at: [20, 21], find: ":", label: "Colon", term: "Ends the header", theory: say`The indented body starts on the next line.` },
        ],
      },
      {
        heading: "Inside the loop or after it?",
        code: 'for n in range(1, 4):\n    print(n)\nprint("Done")',
        caption: say`Indentation decides what repeats. The last line is back at the left edge, so it is not part of the loop: it would run once, after the loop has finished (if the program gets that far).`,
        annotate: [
          { id: "colon", at: [20, 21], find: ":", label: "Colon", term: "The body follows", theory: say`Every line indented under the header belongs to the loop.` },
          { id: "print-n", at: [26, 34], find: "print(n)", span: "lines", label: "In the body", term: "Indented: repeats", role: "range", theory: say`Runs once for each value of ${code("n", "identifier")}.` },
          { id: "print-done", at: [35, 48], find: 'print("Done")', span: "lines", label: "After the loop", term: "Not indented: runs once", role: "range", theory: say`Back at the indentation of ${code("for", "keyword")}: after the loop.` },
        ],
      },
      {
        heading: "A while loop",
        code: "count = 1\nwhile count <= 3:\n    print(count)\n    count = count + 1",
        caption: say`The same counting with ${code("while", "keyword")}. Here you write the starting value, the condition and the update yourself.`,
        annotate: [
          { id: "while", at: [10, 15], find: "while", label: "Keyword", term: "Starts a while loop", theory: say`Repeats while the condition is true.` },
          { id: "count-1", at: [0, 9], find: "count = 1", span: "lines", label: "Starting value", term: "Assigned before the loop", role: "range", theory: say`The condition needs ${code("count", "identifier")} to exist before the loop starts.` },
          { id: "count-3", at: [16, 26], find: "count <= 3", span: "lines", label: "Condition", term: "Checked before every iteration", role: "range", theory: say`Checked before the body each time, including the first. When it is false, the loop ends.` },
          { id: "count-count-1", at: [49, 66], find: "count = count + 1", span: "lines", label: "Update", term: "Moves towards the stopping point", role: "range", theory: say`Without it ${code("count", "identifier")} would stay 1, and the loop could keep going indefinitely, since nothing else in it ends it. It must be indented to be part of the body.` },
          { id: "print-count-count-count-1", at: [32, 66], find: "print(count)\n    count = count + 1", show: "(indented lines)", span: "lines", label: "Body", term: "The indented statements that repeat", role: "range", theory: say`Both indented lines run once per iteration, in order.` },
        ],
      },
    ],
    sections: [
      {
        heading: "Teaching walkthrough: what the while loop would do",
        body: [say`A step-by-step description of the last figure when the program runs. It follows from the code; it is not a recorded execution. Use Try it, then Run in the editor, to execute supported code.`],
        steps: [
          say`${code("count", "identifier")} starts at 1.`,
          say`1 ${code("<=", "operator")} 3 is true, so the body runs: it would print 1, and ${code("count", "identifier")} becomes 2.`,
          say`2 ${code("<=", "operator")} 3 is true: it would print 2, and ${code("count", "identifier")} becomes 3.`,
          say`3 ${code("<=", "operator")} 3 is true: it would print 3, and ${code("count", "identifier")} becomes 4.`,
          say`4 ${code("<=", "operator")} 3 is false, so the loop stops. The program carries on with the next line that isn't indented under the loop.`,
        ],
      },
      { heading: "Repeating or choosing?", body: [say`${code("if", "keyword")} checks its condition once and runs its block at most once. ${code("while", "keyword")} checks again after every iteration and keeps going while the condition is true.`] },
      { heading: "Common mistakes", body: [
        say`${term("No update")}: if nothing in the body changes ${code("count", "identifier")}, the condition stays true, so the loop keeps going until something else ends it, such as a ${code("break", "keyword")} or the program being stopped. That is an ${term("infinite loop")}. Some programs loop forever on purpose, but here it would be a mistake.`,
        say`${term("Off by one")}: ${code("range(1, 3)", "identifier")} gives only 1 and 2, because the stop value is left out. To include 3, the stop must be 4. With ${code("while", "keyword")}, ${code("count < 3", "identifier")} instead of ${code("count <= 3", "identifier")} has the same effect.`,
        say`${term("False from the start")}: with ${code("count = 5", "identifier")} the condition is false straight away, so the body runs zero times. ${code("range(4, 4)", "identifier")} is empty for the same reason.`,
        say`${term("Indentation")}: if ${code("count = count + 1", "identifier")} were not indented, it would be after the loop, not in it, and nothing inside the loop would bring the condition to false. Lines in one body must use the same indentation.`,
      ] },
    ],
    tryCode: 'for n in range(1, 4):\n    print(n)\nprint("Done")\ncount = 1\nwhile count <= 3:\n    print(count)\n    count = count + 1',
  },

  functions: {
    intro: [
      say`A ${term("function")} is a named piece of work you can ask for whenever you need it. Here the work is adding two numbers, and the function is called ${code("add", "identifier")}.`,
      say`There are two separate steps. The ${term("definition")}, starting with ${code("def", "keyword")}, says what ${code("add", "identifier")} does; Python creates the function but doesn't run its body. A ${term("call")}, such as ${code("add(2, 3)", "identifier")}, asks for the work to be done: only then does the body run, with the values the call supplies. The function can ${term("return")} a result to the code that called it.`,
    ],
    examples: [
      {
        heading: "The definition's first line",
        code: "def add(a, b):",
        caption: say`The header of the definition: the function's name and the ${term("parameters")} it expects. Python doesn't write types here. The indented body follows (next figure).`,
        annotate: [
          { id: "def", at: [0, 3], find: "def", label: "Keyword", term: "Starts a function definition", theory: say`Short for “define”.` },
          { id: "add", at: [4, 7], find: "add", label: "Function name", term: "The name used to call it", theory: say`Chosen by the programmer, like a variable name.` },
          { id: "a", at: [8, 9], find: "a", label: "Parameter 1", term: "Receives the first value", theory: say`A ${term("parameter")} is a name that belongs to the function. ${code("a", "identifier")} refers to the first value given in each call.` },
          { id: "b", at: [11, 12], find: "b", label: "Parameter 2", term: "Receives the second value", theory: say`${code("b", "identifier")} refers to the second value.` },
          { id: "colon", at: [13, 14], find: ":", label: "Colon", term: "Ends the header", theory: say`The body is the indented block that follows.` },
        ],
      },
      {
        heading: "The body and return",
        code: "def add(a, b):\n    result = a + b\n    return result",
        caption: say`The indented body adds the two parameters and returns the result. Defining ${code("add", "identifier")} like this runs none of it: the body runs each time ${code("add", "identifier")} is called.`,
        annotate: [
          { id: "return", at: [38, 44], find: "return", label: "return", term: "Gives a value back and ends the call", theory: say`${code("return", "keyword")} hands the value after it back to the caller, and the function stops there.` },
          { id: "result", at: [45, 51], find: "result", label: "Returned value", term: "The value given back", theory: say`Any value can be returned.` },
          { id: "result-a-b-return-result", at: [19, 51], find: "result = a + b\n    return result", show: "(indented lines)", span: "lines", label: "Body", term: "What the function does", role: "range", theory: say`Indented under the header. Runs from top to bottom each time the function is called.` },
        ],
      },
      {
        heading: "Calling the function",
        code: "total = add(2, 3)",
        caption: say`This line ${term("calls")} ${code("add", "identifier")}. The values in the brackets are the ${term("arguments")}. The call's value is whatever ${code("add", "identifier")} returns, and ${code("total", "identifier")} is assigned that value.`,
        annotate: [
          { id: "total", at: [0, 5], find: "total", label: "Uses the result", term: "Assigned the returned value", theory: say`${code("total", "identifier")} refers to whatever ${code("add", "identifier")} returns.` },
          { id: "add", at: [8, 11], find: "add", label: "Function name", term: "Which function to call", theory: say`The same name as in the definition.` },
          { id: "2", at: [12, 13], find: "2", label: "Argument 1", term: "First value supplied by the call", theory: say`Goes to the first parameter, ${code("a", "identifier")}.` },
          { id: "3", at: [15, 16], find: "3", label: "Argument 2", term: "Second value supplied by the call", theory: say`Goes to the second parameter, ${code("b", "identifier")}.` },
          { id: "add-2-3", at: [8, 17], find: "add(2, 3)", span: "lines", label: "Call", term: "Runs add with these arguments", role: "range", theory: say`An expression: its value is what ${code("add", "identifier")} returns.` },
        ],
      },
      {
        heading: "Showing is not returning",
        code: "def show_sum(a, b):\n    print(a + b)\n\nshown = show_sum(2, 3)",
        caption: say`${code("show_sum", "identifier")} displays the sum but has no ${code("return", "keyword")}. A function that doesn't return a value returns ${code("None", "literal")}, so ${code("shown", "identifier")} would be ${code("None", "literal")}, not 5.`,
        annotate: [
          { id: "shown", at: [38, 43], find: "shown", label: "Gets None", term: "No value was returned", theory: say`${code("None", "literal")} means “no value”.` },
          { id: "show_sum-2-3", at: [46, 60], find: "show_sum(2, 3)", span: "text", label: "Call", term: "Runs show_sum", role: "range", theory: say`The call still runs the body, which displays 5.` },
          { id: "print-a-b", at: [24, 36], find: "print(a + b)", span: "lines", label: "Displays", term: "Output, not a returned value", role: "range", theory: say`Showing a value doesn't hand it back to the caller.` },
        ],
      },
      {
        heading: "Local names",
        code: "def add(a, b):\n    result = a + b\n    return result",
        caption: say`${code("a", "identifier")}, ${code("b", "identifier")} and ${code("result", "identifier")} are ${term("local")} to ${code("add", "identifier")}: they exist only inside the function, while a call is running. Using ${code("result", "identifier")} outside the function would be a ${code("NameError", "identifier")}, unless something else outside has that name.`,
        annotate: [
          { id: "result-a-b", at: [19, 33], find: "result = a + b", span: "lines", label: "Local variable", term: "Assigned inside the function", role: "range", theory: say`A name assigned inside a function belongs to that function.` },
          { id: "return-result", at: [38, 51], find: "return result", span: "lines", label: "Used inside", term: "Still inside the body", role: "range", theory: say`To get the value out, the function returns it.` },
          { id: "result-a-b-return-result", at: [19, 51], find: "result = a + b\n    return result", show: "(indented lines)", span: "lines", label: "Scope", term: "The whole function body", role: "range", theory: say`In Python a local name belongs to the whole function, not to a smaller block inside it.` },
        ],
      },
    ],
    sections: [
      {
        heading: "Which argument goes to which parameter",
        body: [say`Parameters are in the definition; arguments are in the call. Here they are matched by position. The parameter refers to the argument's ${term("value")}: in ${code("add(x, y)", "identifier")} with ${code("x", "identifier")} referring to 2, ${code("a", "identifier")} would refer to 2, not to the name ${code("x", "identifier")}.`],
        table: {
          caption: say`Matching for the call ${code("add(2, 3)", "identifier")}`,
          head: [say`Order`, say`Parameter`, say`Argument`],
          rows: [
            [say`1st`, say`${code("a", "identifier")}`, say`${code("2", "literal")}`],
            [say`2nd`, say`${code("b", "identifier")}`, say`${code("3", "literal")}`],
          ],
        },
      },
      {
        heading: "Teaching walkthrough: what the call would do",
        body: [say`An explanation of what the example would do when the program runs; it is not a recorded execution. Use Try it, then Run in the editor, to execute supported code.`],
        steps: [
          say`Python reaches ${code("total = add(2, 3)", "identifier")} and calls ${code("add", "identifier")}.`,
          say`${code("a", "identifier")} refers to 2 and ${code("b", "identifier")} to 3.`,
          say`The body assigns 5 to ${code("result", "identifier")}.`,
          say`${code("return result", "keyword")} ends this call of ${code("add", "identifier")} and gives 5 back.`,
          say`${code("total", "identifier")} is assigned 5.`,
        ],
      },
      { heading: "return or print?", body: [say`${code("return", "keyword")} gives a result back to the caller and ends that call of the function. ${code("print", "identifier")} displays something. A function can do either, both or neither; printing a value doesn't return it.`] },
    ],
    tryCode: 'def add(a, b):\n    result = a + b\n    return result\n\n\ndef show_sum(a, b):\n    print(a + b)\n\n\ntotal = add(2, 3)\nprint(total)\nshown = show_sum(4, 5)\nprint(shown)',
  },

  "program-structure": {
    intro: [
      say`Goal: look at a small complete Python program and say what each part is for, where running starts, and in what order its statements would run.`,
      say`Before you start: this lesson uses a ${term("function")} (the Functions lesson: ${code("def", "keyword")}, a call, ${code("return", "keyword")}) and ${term("statements")} that run in order (the first lesson).`,
      say`A Python file is a ${term("script")}: Python runs its statements from the top, one after another. There is no required ${code("main", "identifier")} function. Statements that aren't inside a function or other block are ${term("top-level")} (module-level) statements.`,
    ],
    examples: [
      {
        heading: "The whole program",
        code: 'import math\n\ndef add(a, b):\n    return a + b\n\nprint("Start")\ntotal = add(2, 3)\nprint(total)\nprint(math.sqrt(total + 4))',
        caption: say`Three parts, from top to bottom: an import, a function definition and the top-level statements that do the work. Every part runs in this order, but running the ${code("def", "keyword")} doesn't run the function's body.`,
        annotate: [
          { id: "import-math", at: [0, 11], find: "import math", span: "lines", label: "Import", term: "Makes the math module available", role: "range", theory: say`Runs first and binds the name ${code("math", "identifier")} to the module.` },
          { id: "def-add-a-b-return-a-b", at: [13, 44], find: "def add(a, b):\n    return a + b", show: "def add(…): …", span: "lines", label: "Function definition", term: "Creates add; doesn't run its body", role: "range", theory: say`A ${code("def", "keyword")} is a statement too. Running it creates the function and binds the name ${code("add", "identifier")}.` },
          { id: "print-start-total-add-2-3-print", at: [46, 119], find: 'print("Start")\ntotal = add(2, 3)\nprint(total)\nprint(math.sqrt(total + 4))', show: "print(…) … print(…)", span: "lines", label: "Top-level statements", term: "Run in order, after the def", role: "range", theory: say`Not indented, so not part of the function. These are where the program's work happens.` },
        ],
      },
      {
        heading: "Importing a module",
        code: "import math\n\nprint(math.sqrt(9))",
        caption: say`${code("import math", "keyword")} loads the standard ${code("math", "identifier")} module. Its functions are then reached through the module's name and a dot.`,
        annotate: [
          { id: "import", at: [0, 6], find: "import", label: "Keyword", term: "Starts an import statement", theory: say`An import is an ordinary statement: it runs where it is written. Imports usually go at the top so the rest of the file can use them.` },
          { id: "math", at: [7, 11], find: "math", label: "Module name", term: "Bound by the import", theory: say`After the import, ${code("math", "identifier")} names the module.` },
          { id: "sqrt", at: [24, 28], find: "sqrt", label: "Function in the module", term: "math.sqrt: square root", theory: say`${code("math.sqrt(9)", "identifier")} gives 3.0. The dot reaches a name inside the module.` },
        ],
      },
      {
        heading: "def runs; the body waits",
        code: "def add(a, b):\n    return a + b",
        caption: say`Python's reference puts it this way: a function definition “is an executable statement”, but it “does not execute the function body; this gets executed only when the function is called”.`,
        annotate: [
          { id: "def", at: [0, 3], find: "def", label: "Keyword", term: "Starts a function definition", theory: say`When this statement runs, Python creates the function.` },
          { id: "add", at: [4, 7], find: "add", label: "Function name", term: "Bound when the def runs", theory: say`From this point on, ${code("add", "identifier")} can be called. Before the ${code("def", "keyword")} has run, the name doesn't exist yet.` },
          { id: "return-a-b", at: [19, 31], find: "return a + b", span: "lines", label: "Body", term: "Runs only when add is called", role: "range", theory: say`The indented lines under the header. A call such as ${code("add(2, 3)", "identifier")} runs them with values for ${code("a", "identifier")} and ${code("b", "identifier")}.` },
        ],
      },
      {
        heading: "Top-level statements in order, and a call",
        code: 'print("Start")\ntotal = add(2, 3)\nprint(total)\nprint(math.sqrt(total + 4))',
        caption: say`These lines run one after another. The second one calls ${code("add", "identifier")}: Python runs its body, then comes back here with the result.`,
        annotate: [
          { id: "print-start", at: [0, 14], find: 'print("Start")', span: "lines", label: "Runs 1st", term: "Shows Start", role: "range", theory: say`Output before the call, so it would appear first.` },
          { id: "total-add-2-3", at: [15, 32], find: "total = add(2, 3)", span: "lines", label: "Runs 2nd", term: "Binds total to add's result", role: "range", theory: say`To get the value, Python calls ${code("add", "identifier")} first.` },
          { id: "add-2-3", at: [23, 32], find: "add(2, 3)", span: "text", label: "Call", term: "Runs add's body with 2 and 3", role: "range", theory: say`The call's value is what ${code("add", "identifier")} returns, 5.` },
          { id: "print-total", at: [33, 45], find: "print(total)", span: "lines", label: "Runs 3rd", term: "Shows total", role: "range", theory: say`Runs after the call has returned.` },
          { id: "print-math-sqrt-total-4", at: [46, 73], find: "print(math.sqrt(total + 4))", span: "lines", label: "Runs 4th", term: "Uses the imported module", role: "range", theory: say`${code("total + 4", "identifier")} is 9, and its square root is 3.0.` },
        ],
      },
    ],
    sections: [
      {
        heading: "How the parts fit together",
        body: [
          say`Python runs the file from the top. The ${code("import", "keyword")} and the ${code("def", "keyword")} run first, so ${code("math", "identifier")} and ${code("add", "identifier")} exist by the time the top-level statements use them. The function's body runs later, once for each call.`,
          say`So in Python the file's order does decide when each top-level statement runs, but a ${code("def", "keyword")} running is not the same as its body running.`,
        ],
      },
      {
        heading: "Teaching walkthrough: what the program would do",
        body: [say`A step-by-step description of this example when it runs, kept to what the example needs. It follows from the code; it is not a recorded execution. Use Try it, then Run in the editor, to execute supported code.`],
        steps: [
          say`${term("Source arrangement")}: Python starts at the top of the file. ${code("import math", "keyword")} runs and binds ${code("math", "identifier")}.`,
          say`${term("Definition")}: the ${code("def", "keyword")} statement runs. It creates the function and binds ${code("add", "identifier")}; the body doesn't run.`,
          say`${code('print("Start")', "identifier")} would show Start.`,
          say`${term("Call")}: ${code("add(2, 3)", "identifier")} runs the body with ${code("a", "identifier")} = 2 and ${code("b", "identifier")} = 3; ${code("return", "keyword")} gives back 5.`,
          say`${term("Return to the caller")}: back at the top level, ${code("total", "identifier")} is bound to 5, and ${code("print(total)", "identifier")} would show 5.`,
          say`The last line would show 3.0. Then the file has no more statements, so the program ends.`,
        ],
      },
      { heading: "Definitions before use", body: [
        say`A function can be called only after its ${code("def", "keyword")} has run. Moving ${code("total = add(2, 3)", "identifier")} above the ${code("def", "keyword")} raises ${code("NameError", "type")}, because the name ${code("add", "identifier")} isn't bound yet. A function body may mention another function defined further down, as long as that ${code("def", "keyword")} has run before the call happens.`,
      ] },
      { heading: "if __name__ == \"__main__\":", body: [
        say`Some scripts put their top-level work under ${code('if __name__ == "__main__":', "keyword")} so the file can also be imported by another file without running that work. It is optional: a script like this one doesn't need it, and this lesson doesn't use it.`,
      ] },
      { heading: "Common mistakes", body: [
        say`${term("Calling before the def")}: see above.`,
        say`${term("Forgetting the import")}: without ${code("import math", "keyword")}, ${code("math.sqrt", "identifier")} raises ${code("NameError", "type")}.`,
        say`${term("Indenting a top-level line")}: an indented ${code("print(total)", "identifier")} straight after ${code("return a + b", "keyword")} would become part of the function's body (and never run, since it comes after ${code("return", "keyword")}).`,
        say`${term("Leaving out the brackets")}: ${code("print(add)", "identifier")} shows the function object itself; it doesn't call ${code("add", "identifier")}.`,
      ] },
      { heading: "Try it", body: [
        say`${term("Try it")} loads this complete program; then use Run in the editor to execute it. It reads no input, so Program input can stay empty. From the code, the expected output is Start, then 5, then 3.0, each on its own line. That is what the code says it should print, not a recorded run.`,
      ] },
    ],
    tryCode: 'import math\n\ndef add(a, b):\n    return a + b\n\nprint("Start")\ntotal = add(2, 3)\nprint(total)\nprint(math.sqrt(total + 4))',
  },
};

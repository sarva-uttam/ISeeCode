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
          { find: "total", theory: say`The name being assigned. It is part of the statement, but not part of the expression on the right.` },
          { find: "total = price * 3", span: "text", label: "Statement", term: "Assignment statement", role: "range", theory: say`The whole line here: name, ${code("=", "operator")} and expression. It ends at the line break; no semicolon is needed.` },
          { find: "price * 3", span: "text", label: "Expression", term: "Arithmetic expression: the value being assigned", role: "range", theory: say`Uses the value ${code("price", "identifier")} refers to and multiplies it by ${code("3", "literal")}. The expression produces a value; the assignment statement is what binds ${code("total", "identifier")} to it.` },
        ],
      },
      {
        heading: "One statement over two lines",
        code: "price = 4\ntotal = (price * 3\n         + 10)",
        caption: say`Normally a line break ends a statement. Inside brackets it doesn't: Python joins lines 2 and 3 into one ${term("logical line")}, so they form one assignment statement.`,
        annotate: [
          { find: "(", label: "Open bracket", term: "Opening parenthesis around the expression", theory: say`While a ${code("(", "delimiter")} is still open, a line break does not end the statement. That is why line 2 can stop after ${code("price * 3", "identifier")}.` },
          { find: ")", label: "Close bracket", term: "Closing parenthesis: the expression is complete", theory: say`Closes the bracket. Now the next line break ends the statement.` },
          { find: "total = (price * 3\n         + 10)", show: "total = ( … )", span: "lines", label: "Statement", term: "One assignment statement written over lines 2 and 3", role: "range", theory: say`Two physical lines, one logical line, one statement. The indent of line 3 is only for readability: inside brackets it has no meaning.` },
        ],
      },
      {
        heading: "A block is marked by indentation",
        intro: say`${code("if score > 10:", "keyword")} checks a condition: the indented lines under it run only when the condition is true. (The Conditions lesson covers ${code("if", "keyword")}.) Here, ${code("score", "identifier")} and ${code("level", "identifier")} were assigned earlier.`,
        code: "if score > 10:\n    level = 2\n    score = 0\nprint(level)",
        caption: say`The header ends with ${code(":", "delimiter")}, and the two lines indented under it are its block. ${code("print(level)", "identifier")} is back at the indentation of the ${code("if", "keyword")}, so it is outside the block: it comes after the whole ${code("if", "keyword")} statement, whether or not the condition was true.`,
        annotate: [
          { find: "level = 2", span: "lines", label: "Statement 1", term: "Assignment statement in the block", role: "range", theory: say`Indented under the header, so it belongs to the ${code("if", "keyword")}.` },
          { find: "score = 0", span: "lines", label: "Statement 2", term: "Assignment statement in the block", role: "range", theory: say`Indented by the same amount as statement 1, so it is in the same block. Statements in a block run in order.` },
          { find: "level = 2\n    score = 0", show: "(indented lines)", span: "lines", label: "Block", term: "The indented statements under the header", role: "range", theory: say`Python shows where the block starts and ends by indentation alone. There are no braces, and no ${code(";", "delimiter")} or keyword ends it; the first line that is less indented does.` },
          { find: "if score > 10:\n    level = 2\n    score = 0", show: "if …: (block)", span: "lines", label: "if statement", term: "Compound statement: header and block", role: "range", theory: say`The header line and its block together make one compound statement. It contains the block, which contains the two statements.` },
          { find: "print(level)", span: "text", label: "After the block", term: "A statement outside the if", role: "range", theory: say`Not indented, so it is not part of the block. A line with an indent that matches no enclosing level is an ${code("IndentationError", "identifier")}.` },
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
    intro: [say`Every piece of a line has a name. Knowing the names helps you read code and ask precise questions.`],
    examples: [
      {
        code: "total = price * 2\nif total > 10:\n    print(\"Big\")",
        annotate: [
          { find: "total", label: "Identifier", theory: say`An ${term("identifier")} is a name the programmer chooses.` },
          { find: "=", label: "Operator", theory: say`The assignment operator makes the name refer to a value.` },
          { find: "*", label: "Operator", theory: say`${code("*", "operator")} multiplies.` },
          { find: "2", label: "Literal", theory: say`A ${term("literal")} is a value written directly in the code.` },
          { find: "if", label: "Keyword", theory: say`A ${term("keyword")} is reserved by Python.` },
          { find: ":", label: "Punctuation", theory: say`${term("Punctuation")} shapes the code. This colon ends a block header.` },
          { find: "print", label: "Identifier", theory: say`${code("print", "identifier")} is the name of a built-in function — an identifier, not a keyword.` },
        ],
      },
    ],
    sections: [
      { heading: "Not everything coloured is a keyword", body: [say`${code("total", "identifier")} is a name, ${code("2", "literal")} is a value, ${code("*", "operator")} is an operator. Only ${code("if", "keyword")} is a keyword here.`] },
    ],
    tryCode: "price = 7\ntotal = price * 2\nif total > 10:\n    print(\"Big\")",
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
          { find: "age", theory: say`Why it is here: this is the name (an ${term("identifier")}) that will refer to the value. Later lines use it to reach the value. Names use letters, digits and _, can't start with a digit and can't be keywords.` },
          { find: "=", theory: say`Why it is here: the ${term("assignment operator")} binds the name on the left to the value on the right. Python has no separate initializer: the first assignment both creates the name and gives it a value.` },
          { find: "45", theory: say`Why it is here: it is the value the name will refer to, written directly as an integer ${term("literal")}. The value has the type ${code("int", "identifier")}; the name itself has no fixed type.` },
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
          { find: "age", nth: 1, theory: say`The same name as on line 1. Assigning to it again doesn't make a second ${code("age", "identifier")}.` },
          { find: "=", nth: 1, theory: say`Still the assignment operator: it makes the name on the left refer to the value on the right.` },
          { find: "46", theory: say`The new value the name refers to.` },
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
    intro: [say`Assigning again to an existing name ${term("rebinds")} it: the name now refers to the new value.`],
    examples: [
      {
        code: "age = 45\nage = 46",
        caption: say`Line 1 creates ${code("age", "identifier")}. Line 2 makes it refer to 46 instead.`,
        annotate: [
          { find: "age", nth: 1, label: "Identifier", theory: say`The same name as on line 1.` },
          { find: "=", nth: 1, theory: say`Assignment again: the old value 45 is no longer reached through ${code("age", "identifier")}.` },
          { find: "46", theory: say`The new value.` },
        ],
      },
    ],
    sections: [
      { heading: "Augmented assignment", body: [say`${code("score += 5", "identifier")} is short for ${code("score = score + 5", "identifier")}. Python has no ${code("++", "operator")}.`] },
      { heading: "= is not ==", body: [say`${code("=", "operator")} assigns. ${code("==", "operator")} compares.`] },
    ],
    tryCode: "score = 0\nscore = 10\nscore += 5",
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
          { find: "age", nth: 1, label: "Left operand", term: "The first value being compared", theory: say`Uses the value ${code("age", "identifier")} refers to.` },
          { find: "age >= 18", span: "text", label: "Comparison", term: "Comparison expression: True or False", role: "range", theory: say`An expression whose value is a ${code("bool", "type")}: ${code("True", "literal")} if ${code("age", "identifier")} is at least 18, otherwise ${code("False", "literal")}.` },
          { find: ">=", label: "Comparison operator", term: "Greater than or equal to", theory: say`The others are ${code("==", "operator")} equal, ${code("!=", "operator")} not equal, ${code("<", "operator")}, ${code(">", "operator")} and ${code("<=", "operator")}.` },
          { find: "18", label: "Right operand", term: "The second value being compared", theory: say`An integer literal, compared with ${code("age", "identifier")}.` },
        ],
      },
      {
        heading: "The header of an if statement",
        code: "if age >= 18:",
        caption: say`Only the first line is shown here; the next figure shows the whole statement. Python needs no parentheses around the condition, but the line must end with a colon.`,
        annotate: [
          { find: "if", label: "Keyword", term: "Starts an if statement", theory: say`Tells Python that a choice follows.` },
          { find: "age >= 18", span: "text", label: "Condition", term: "Decides whether the block runs", role: "range", theory: say`Here the condition is the comparison from the previous figure.` },
          { find: ":", label: "Colon", term: "Ends the header", theory: say`The indented block that belongs to the ${code("if", "keyword")} starts on the next line.` },
        ],
      },
      {
        heading: "Two branches: if and else",
        code: "if age >= 18:\n    price = 10\nelse:\n    price = 5",
        caption: say`A ticket costs 10 for adults and 5 otherwise. With ${code("age", "identifier")} set to 20, the condition would be true, so ${code("price", "identifier")} would become 10 and the ${code("else", "keyword")} block would be skipped. (This describes what the program would do; ISeeCode doesn't run it.)`,
        annotate: [
          { find: "price = 10", span: "lines", label: "Branch if true", term: "Indented under the if", role: "range", theory: say`Runs only when the condition is true. Indentation, not braces, shows that it belongs to the ${code("if", "keyword")}.` },
          { find: "else", label: "Keyword", term: "Starts the else branch", theory: say`Lined up with ${code("if", "keyword")} and followed by a colon. It has no condition of its own.` },
          { find: "price = 5", span: "lines", label: "else branch", term: "Indented under else", role: "range", theory: say`Runs only when the condition is false. ${code("else", "keyword")} is optional.` },
          { find: "if age >= 18:\n    price = 10\nelse:\n    price = 5", show: "if …: … else: …", span: "lines", label: "if statement", term: "Header, branches and else", role: "range", theory: say`One compound statement. Exactly one of its two branches runs.` },
        ],
      },
      {
        heading: "More choices: elif",
        code: "if age >= 65:\n    price = 7\nelif age >= 18:\n    price = 10\nelse:\n    price = 5",
        caption: say`Python checks the conditions from the top and runs the first branch whose condition is true. With ${code("age", "identifier")} 20, ${code("age >= 65", "identifier")} would be false and ${code("age >= 18", "identifier")} true, so ${code("price", "identifier")} would become 10.`,
        annotate: [
          { find: "if age >= 65:\n    price = 7", show: "if …:", span: "lines", label: "if branch", term: "Checked first", role: "range", theory: say`Runs when ${code("age >= 65", "identifier")} is true.` },
          { find: "elif age >= 18:\n    price = 10", show: "elif …:", span: "lines", label: "elif branch", term: "Checked only if the branches above were false", role: "range", theory: say`${code("elif", "keyword")} is short for “else if”. There can be several.` },
          { find: "else:\n    price = 5", show: "else:", span: "lines", label: "else branch", term: "When no condition was true", role: "range", theory: say`Optional. Without it, no branch runs when every condition is false.` },
        ],
      },
      {
        heading: "= assigns, == compares",
        code: "score = 7\nsame = score == 7\nscore = 8",
        caption: say`Line 2 asks a question: is ${code("score", "identifier")} equal to 7? Line 3 assigns 8 to ${code("score", "identifier")}.`,
        annotate: [
          { find: "=", nth: 2, label: "Assignment", term: "Binds the name to a new value", theory: say`One equals sign: ${code("score", "identifier")} now refers to 8.` },
          { find: "score == 7", span: "text", label: "Comparison", term: "Equality test: True or False", role: "range", theory: say`Leaves ${code("score", "identifier")} unchanged.` },
          { find: "==", label: "Equality operator", term: "Is equal to", theory: say`Two equals signs: compares.` },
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
    intro: [say`A ${term("loop")} repeats a block. Python's ${code("for", "keyword")} goes through the items of a collection; ${code("while", "keyword")} repeats while a condition is true.`],
    examples: [
      {
        code: "for i in range(3):\n    print(i)",
        annotate: [
          { find: "for", theory: say`Starts the loop.` },
          { find: "i", label: "Loop variable", theory: say`Refers to the current number on each repetition.` },
          { find: "in", theory: say`Separates the loop variable from what is looped over.` },
          { find: "range(3)", label: "Sequence", term: "The numbers 0, 1 and 2", role: "range", theory: say`${code("range(3)", "identifier")} stops before 3.` },
          { find: ":", theory: say`Ends the header; the indented body repeats.` },
        ],
      },
    ],
    sections: [{ heading: "while loops", body: [say`${code("while count < 3:", "keyword")} repeats while the condition stays true. Change something in the body so it can end.`] }],
    tryCode: "for i in range(3):\n    print(i)",
  },

  functions: {
    intro: [say`A ${term("function")} is a named, reusable block. ${code("def", "keyword")} defines it; a ${term("call")} runs it.`],
    examples: [
      {
        code: "def add(a, b):\n    return a + b\n\ntotal = add(2, 3)",
        annotate: [
          { find: "def", theory: say`Starts a function definition.` },
          { find: "add", theory: say`The function's name.` },
          { find: "a", label: "Parameter", theory: say`A ${term("parameter")} receives a value when the function is called.` },
          { find: "return", theory: say`Gives the result back to the caller.` },
          { find: "2", label: "Argument", term: "A value passed in a call", theory: say`An ${term("argument")}: ${code("2", "literal")} goes to ${code("a", "identifier")}.` },
          { find: "3", label: "Argument", term: "A value passed in a call", theory: say`${code("3", "literal")} goes to ${code("b", "identifier")}.` },
        ],
      },
    ],
    sections: [{ heading: "Parameter or argument?", body: [say`Parameters are names in the definition; arguments are values in the call.`] }],
    tryCode: "def add(a, b):\n    return a + b\n\ntotal = add(2, 3)\nprint(total)",
  },

  "program-structure": {
    intro: [say`A Python file runs from top to bottom. There is no required ${code("main", "identifier")} function. ${code("import", "keyword")} lines usually come first.`],
    examples: [
      {
        code: "import math\n\nradius = 2\narea = math.pi * radius ** 2\nprint(area)",
        annotate: [
          { find: "import", theory: say`Loads a module.` },
          { find: "math", theory: say`The maths module.` },
          { find: "radius = 2", label: "Statement", term: "Runs first", role: "range", theory: say`Statements run in order, top to bottom.` },
          { find: "**", theory: say`Power: ${code("radius ** 2", "identifier")} is radius squared.` },
          { find: "print(area)", label: "Statement", term: "Runs last", role: "range", theory: say`Shows the result when the program runs.` },
        ],
      },
    ],
    sections: [{ heading: "Definitions before use", body: [say`A function must be defined (its ${code("def", "keyword")} must have run) before the line that calls it runs.`] }],
    tryCode: "import math\n\nradius = 2\narea = math.pi * radius ** 2\nprint(area)",
  },
};

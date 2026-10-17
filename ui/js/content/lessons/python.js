import { say, code, term } from "../../catalogues/shared/text.js";

export const pythonLessons = {
  "code-structure": {
    intro: [
      say`Python code is made of ${term("statements")}, normally one per line. Instead of braces, Python uses ${term("indentation")} — spaces at the start of a line — to show which lines belong together in a ${term("block")}.`,
    ],
    examples: [
      {
        code: 'if age >= 18:\n    print("Adult")\nprint("Done")',
        caption: say`The indented line belongs to the if. The last line is not indented, so it runs either way.`,
        annotate: [
          { find: "if", theory: say`A ${term("keyword")} with a fixed meaning: it starts a choice.` },
          { find: "age >= 18", label: "Expression", term: "Code that works out a value (here True or False)", role: "range", theory: say`An ${term("expression")} produces a value.` },
          { find: ":", theory: say`The colon ends the header line. The block must follow, indented.` },
          { find: 'print("Adult")', label: "Indented block", term: "Statements that belong to the if", role: "range", theory: say`Indented by four spaces, so it runs only when the condition is true.` },
          { find: 'print("Done")', label: "Statement", term: "A complete instruction", role: "range", theory: say`Back at the left edge: outside the block.` },
        ],
      },
    ],
    sections: [
      { heading: "Indentation matters", body: [say`In Python, indentation is part of the syntax. Use the same number of spaces (usually 4) for every line in a block.`] },
      { heading: "No semicolons needed", body: [say`A new line ends a statement. A long expression may continue onto the next line inside brackets.`] },
    ],
    tryCode: 'age = 20\nif age >= 18:\n    print("Adult")\nprint("Done")',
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
    intro: [say`An ${code("if", "keyword")} statement runs its indented block only when its condition is true.`],
    examples: [
      {
        code: 'if age >= 18:\n    print("Adult")\nelse:\n    print("Minor")',
        annotate: [
          { find: "if", theory: say`Starts the choice.` },
          { find: "age >= 18", label: "Condition", term: "An expression that is True or False", role: "range", theory: say`Worked out each time this line runs.` },
          { find: ">=", theory: say`Comparison: greater than or equal to.` },
          { find: ":", theory: say`Ends the header; the indented block follows.` },
          { find: "else", theory: say`The other branch: runs when the condition is false.` },
        ],
      },
    ],
    sections: [
      { heading: "Comparisons and logic", body: [say`${code("==", "operator")} ${code("!=", "operator")} ${code("<", "operator")} ${code(">", "operator")} ${code("<=", "operator")} ${code(">=", "operator")}. Combine with the keywords ${code("and", "operator")}, ${code("or", "operator")}, ${code("not", "operator")}. Use ${code("elif", "keyword")} for more branches.`] },
    ],
    tryCode: 'age = 20\nif age >= 18:\n    print("Adult")\nelse:\n    print("Minor")',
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

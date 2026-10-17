import { say, code, term } from "../../catalogues/shared/text.js";

export const javascriptLessons = {
  "code-structure": {
    intro: [say`JavaScript code is made of ${term("statements")}. Braces group statements into ${term("blocks")}. A statement may end with ${code(";", "delimiter")}; at a line break JavaScript can also insert it automatically.`],
    examples: [
      {
        code: 'if (age >= 18) {\n  console.log("Adult");\n}',
        caption: say`Three lines; one statement inside the block.`,
        annotate: [
          { find: "if", theory: say`A ${term("keyword")}: it starts a choice.` },
          { find: "age >= 18", label: "Expression", term: "Code that works out a value (true or false)", role: "range", theory: say`An ${term("expression")} produces a value.` },
          { find: "{", label: "Block starts", theory: say`A ${term("block")} groups statements between braces.` },
          { find: 'console.log("Adult");', label: "Statement", term: "A complete instruction", role: "range", theory: say`One complete instruction.` },
          { find: "}", label: "Block ends", theory: say`Closes the block opened on line 1.` },
        ],
      },
    ],
    sections: [{ heading: "Line or statement?", body: [say`${code("let a = 1; let b = 2;", "keyword")} is one line with two statements.`] }],
    tryCode: 'let age = 20;\n\nif (age >= 18) {\n  console.log("Adult");\n}',
  },

  "parts-of-code": {
    intro: [say`Every piece of a statement has a name.`],
    examples: [
      {
        code: "let total = price * 2;",
        annotate: [
          { find: "let", label: "Keyword", theory: say`A ${term("keyword")} reserved by JavaScript. ${code("let", "keyword")} declares a variable; it is not a type.` },
          { find: "total", label: "Identifier", theory: say`An ${term("identifier")}: a name the programmer chooses.` },
          { find: "=", label: "Operator", theory: say`Introduces the starting value.` },
          { find: "price", label: "Identifier", theory: say`Names a variable whose value is read here.` },
          { find: "*", label: "Operator", theory: say`Multiplies.` },
          { find: "2", label: "Literal", theory: say`A ${term("literal")}: a value written in the code.` },
          { find: ";", label: "Punctuation", theory: say`Ends the statement.` },
        ],
      },
    ],
    sections: [{ heading: "Built-in names", body: [say`${code("console", "identifier")} and ${code("undefined", "literal")} are not keywords; they are names JavaScript provides.`] }],
    tryCode: "let price = 5;\nlet total = price * 2;",
  },

  variables: {
    intro: [say`A ${term("variable")} is a named place for a value. ${code("let", "keyword")} declares one that can be reassigned; ${code("const", "keyword")} declares one that can't. JavaScript variables have no fixed type.`],
    examples: [
      {
        heading: "Creating a variable",
        code: "let age = 45;",
        caption: say`The whole line is a ${term("variable declaration with initialization")}: it creates a variable named ${code("age", "identifier")} and gives it the starting value ${code("45", "literal")}.`,
        annotate: [
          { find: "let", theory: say`Why it is here: it says “create a new variable here”. It is a ${term("declaration keyword")}, not a type: it doesn't say what kind of value ${code("age", "identifier")} will hold.` },
          { find: "age", theory: say`Why it is here: the name lets later lines reach this variable. Names use letters, digits, _ and $, and can't start with a digit.` },
          { find: "=", term: "The = token introduces the initializer in this declaration", theory: say`Why it is here: it separates the new variable's name from its starting value. “Initializer” is a short teaching label for this role of ${code("=", "operator")}; the initializer itself is ${code("45", "literal")}.` },
          { find: "45", term: "Number literal; here also the whole initializer expression", theory: say`Why it is here: it supplies the starting value. JavaScript uses one number type for whole and decimal values.` },
          { find: ";", theory: say`Why it is here: it ends the statement. If it were missing, JavaScript would usually insert one at the line break (${term("automatic semicolon insertion")}); writing it is common style and avoids rare surprises.` },
        ],
        after: [
          {
            heading: "How the parts work together",
            body: [
              say`${code("let", "keyword")} declares, ${code("age", "identifier")} names the variable, ${code("= 45", "literal")} gives it its first value and ${code(";", "delimiter")} ends the statement.`,
              say`${code("let age;", "keyword")} would declare ${code("age", "identifier")} without a starting value, so it would hold ${code("undefined", "literal")}.`,
            ],
          },
        ],
      },
      {
        heading: "Changing it later",
        code: "let age = 45;\nage = 46;",
        caption: say`Line 2 is an ${term("assignment")}: no ${code("let", "keyword")} in front, so nothing new is declared; the existing variable is given the value ${code("46", "literal")}.`,
        annotate: [
          { find: "age", nth: 1, theory: say`Refers to the variable declared on line 1.` },
          { find: "=", nth: 1, theory: say`Here ${code("=", "operator")} is the ${term("assignment operator")}: it replaces the variable's current value with the value on the right.` },
          { find: "46", theory: say`The new value.` },
          { find: ";", nth: 1, theory: say`Ends the assignment statement.` },
        ],
        after: [
          {
            heading: "Initialization or assignment?",
            body: [
              say`Line 1 declares ${code("age", "identifier")} and initializes it. Line 2 changes the value of the variable that already exists.`,
              say`This works because line 1 used ${code("let", "keyword")}. With ${code("const age = 45;", "keyword")}, line 2 would be an error (a TypeError). Writing ${code("let age = 46;", "keyword")} again in the same block is also an error. The variable must be visible where it is assigned (in ${term("scope")}).`,
            ],
          },
        ],
      },
    ],
    sections: [{ heading: "let, const or var?", body: [say`Prefer ${code("const", "keyword")} when the value won't be reassigned and ${code("let", "keyword")} when it will. ${code("var", "keyword")} is an older form with different scope rules.`] }],
    tryCode: 'let age = 45;\nage = 46;\nconst name = "Ana";',
  },

  assignment: {
    intro: [say`Assignment changes the value of a variable that already exists.`],
    examples: [
      {
        code: "let age = 45;\nage = 46;",
        caption: say`Line 2 has no ${code("let", "keyword")}: it changes the existing variable.`,
        annotate: [
          { find: "age", nth: 1, label: "Identifier", theory: say`The variable declared on line 1.` },
          { find: "=", nth: 1, theory: say`Assignment: replaces 45 with 46.` },
          { find: "46", theory: say`The new value.` },
          { find: ";", nth: 1, theory: say`Ends the assignment statement.` },
        ],
      },
    ],
    sections: [
      { heading: "= , == and ===", body: [say`${code("=", "operator")} assigns. ${code("===", "operator")} compares value and type. ${code("==", "operator")} converts types first, so prefer ${code("===", "operator")}.`] },
      { heading: "const", body: [say`A ${code("const", "keyword")} can't be assigned again.`] },
    ],
    tryCode: "let score = 0;\nscore = 10;\nscore += 5;",
  },

  conditions: {
    intro: [say`An ${code("if", "keyword")} statement runs its block only when its condition is true.`],
    examples: [
      {
        code: 'if (age >= 18) {\n  console.log("Adult");\n} else {\n  console.log("Minor");\n}',
        annotate: [
          { find: "if", theory: say`Starts the choice.` },
          { find: "age >= 18", label: "Condition", term: "An expression that is true or false", role: "range", theory: say`Worked out each time.` },
          { find: ">=", theory: say`Greater than or equal to.` },
          { find: "{", label: "Branch starts", theory: say`Runs when the condition is true.` },
          { find: "else", theory: say`Runs when the condition is false.` },
        ],
      },
    ],
    sections: [{ heading: "Logic", body: [say`${code("&&", "operator")} and, ${code("||", "operator")} or, ${code("!", "operator")} not.`] }],
    tryCode: 'let age = 20;\nif (age >= 18) {\n  console.log("Adult");\n} else {\n  console.log("Minor");\n}',
  },

  loops: {
    intro: [say`A ${term("loop")} repeats a block.`],
    examples: [
      {
        code: "for (let i = 0; i < 3; i++) {\n  console.log(i);\n}",
        annotate: [
          { find: "for", theory: say`Starts a counting loop.` },
          { find: "let i = 0", label: "Initialization", term: "Runs once before the loop", role: "range", theory: say`Creates the counter.` },
          { find: ";", label: "Separator", theory: say`Separates header parts; not the end of a statement.` },
          { find: "i < 3", label: "Condition", term: "Checked before every iteration", role: "range", theory: say`While true, the body runs.` },
          { find: "i++", label: "Update", term: "Runs after every iteration", role: "range", theory: say`Adds 1.` },
          { find: "{", label: "Body starts", theory: say`The block that repeats.` },
        ],
      },
    ],
    sections: [{ heading: "for...of", body: [say`${code("for (const item of items)", "keyword")} visits each value of an array.`] }],
    tryCode: "for (let i = 0; i < 3; i++) {\n  console.log(i);\n}",
  },

  functions: {
    intro: [say`A ${term("function")} is a named, reusable block.`],
    examples: [
      {
        code: "function add(a, b) {\n  return a + b;\n}\n\nlet total = add(2, 3);",
        annotate: [
          { find: "function", theory: say`Declares a function.` },
          { find: "add", theory: say`The function's name.` },
          { find: "a", label: "Parameter", theory: say`A ${term("parameter")}: receives a value in each call. No type is written.` },
          { find: "return", theory: say`Gives back the result.` },
          { find: "2", label: "Argument", term: "A value passed in a call", theory: say`An ${term("argument")}: goes to ${code("a", "identifier")}.` },
          { find: "3", label: "Argument", term: "A value passed in a call", theory: say`Goes to ${code("b", "identifier")}.` },
        ],
      },
    ],
    sections: [{ heading: "Arrow functions", body: [say`${code("const add = (a, b) => a + b;", "keyword")} is a shorter way to write a function value.`] }],
    tryCode: "function add(a, b) {\n  return a + b;\n}\n\nlet total = add(2, 3);\nconsole.log(total);",
  },

  "program-structure": {
    intro: [say`A script runs from top to bottom. Function declarations can be called before the line that declares them; variables can't be used before their ${code("let", "keyword")} or ${code("const", "keyword")} line runs.`],
    examples: [
      {
        code: '// Greet someone\nconst name = "Ana";\nconsole.log("Hi " + name);',
        annotate: [
          { find: "// Greet someone", label: "Comment", theory: say`A note for readers; ignored when running.` },
          { find: 'const name = "Ana";', label: "Statement", term: "Runs first", role: "range", theory: say`Declares a constant.` },
          { find: "+", theory: say`With text, ${code("+", "operator")} joins strings.` },
          { find: 'console.log("Hi " + name);', label: "Statement", term: "Runs next", role: "range", theory: say`Prints to the console.` },
        ],
      },
    ],
    sections: [{ heading: "Where JavaScript runs", body: [say`In a web page or in Node.js. ${code("console.log", "identifier")} writes to the developer console in both.`] }],
    tryCode: '// Greet someone\nconst name = "Ana";\nconsole.log("Hi " + name);',
  },
};

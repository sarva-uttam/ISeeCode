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
    intro: [say`A ${term("variable")} is a named place for a value. ${code("let", "keyword")} declares one that can change; ${code("const", "keyword")} declares one that can't be reassigned.`],
    examples: [
      {
        code: "let age = 45;",
        caption: say`The whole line is a ${term("variable declaration with initialization")}.`,
        annotate: [
          { find: "let", theory: say`A declaration keyword, not a numeric type. JavaScript variables have no fixed type.` },
          { find: "age", theory: say`The chosen name. Letters, digits, _ and $; it can't start with a digit.` },
          { find: "=", theory: say`Introduces the initializer: the starting value.` },
          { find: "45", theory: say`A number literal. JavaScript uses one number type for whole and decimal values.` },
          { find: ";", theory: say`Ends the statement. Without it, JavaScript would insert one at the line break; writing it is a common style.` },
        ],
      },
    ],
    sections: [{ heading: "let, const or var?", body: [say`Prefer ${code("const", "keyword")} when the value won't be reassigned and ${code("let", "keyword")} when it will. ${code("var", "keyword")} is an older form.`] }],
    tryCode: 'let age = 45;\nconst name = "Ana";',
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

import { say, code, term } from "../../catalogues/shared/text.js";

export const javascriptLessons = {
  "code-structure": {
    intro: [
      say`Code is written in ${term("lines")}, but JavaScript reads ${term("expressions")}, ${term("statements")} and ${term("declarations")}. A statement can span several lines, and a line can hold several statements.`,
      say`An ${term("expression")} is code that resolves to a value, such as ${code("price * 3", "identifier")}. A ${term("statement")} performs an action or controls what runs next, such as ${code("if", "keyword")}. Lines that create variables with ${code("let", "keyword")} or ${code("const", "keyword")} are ${term("declarations")}: JavaScript's grammar keeps them separate from statements, although they appear in the same places and are often loosely called statements too.`,
      say`A ${term("block")} is ${code("{", "delimiter")} … ${code("}", "delimiter")} around a group of statements and declarations.`,
    ],
    examples: [
      {
        heading: "An expression inside a declaration",
        code: "let price = 4;\nlet total = price * 3;",
        caption: say`Line 2 is a ${code("let", "keyword")} declaration. Its initializer, ${code("price * 3", "identifier")}, is an arithmetic expression: when the line runs, it is evaluated and the result becomes the starting value of ${code("total", "identifier")}.`,
        annotate: [
          { find: "total", theory: say`The name of the new variable. It is part of the declaration, but not part of the expression.` },
          { find: "let total = price * 3;", show: "let total = … ;", span: "text", label: "Declaration", term: "let declaration with an initializer", role: "range", theory: say`The whole declaration, from ${code("let", "keyword")} to ${code(";", "delimiter")}: create ${code("total", "identifier")} and give it a starting value.` },
          { find: "price * 3", span: "text", label: "Expression", term: "Arithmetic expression; here the initializer", role: "range", theory: say`Reads ${code("price", "identifier")} and multiplies it by ${code("3", "literal")}. The expression produces a value; the declaration stores it in ${code("total", "identifier")}.` },
          { find: ";", nth: 1, term: "Semicolon ending this declaration", theory: say`Ends the declaration. It belongs to the declaration, not to the expression.` },
        ],
      },
      {
        heading: "One declaration over two lines",
        code: "let price = 4;\nlet total = price * 3\n  + 10;",
        caption: say`There is no ${code(";", "delimiter")} at the end of line 2, and JavaScript does not add one there: ${code("+ 10", "operator")} can continue the expression, so lines 2 and 3 are read as one declaration.`,
        annotate: [
          { find: "+", label: "Expression continues", theory: say`Because the next line starts with an operator that can continue ${code("price * 3", "identifier")}, the line break doesn't end anything.` },
          { find: ";", nth: 1, term: "Semicolon ending this declaration", theory: say`The declaration ends here, on line 3.` },
          { find: "let total = price * 3\n  + 10;", show: "let total = … ;", span: "lines", label: "Declaration", term: "One declaration written over lines 2 and 3", role: "range", theory: say`Splitting a long line like this is allowed; the indent on line 3 is only for readability.` },
        ],
      },
      {
        heading: "A block groups statements",
        intro: say`${code("if (score > 10)", "keyword")} checks a condition: the code after it runs only when the condition is true. (The Conditions lesson covers ${code("if", "keyword")}.) Here, ${code("score", "identifier")} and ${code("level", "identifier")} were declared earlier with ${code("let", "keyword")}, and what runs is a block.`,
        code: "if (score > 10) {\n  level = 2;\n  score = 0;\n}",
        caption: say`Four lines. The block holds two statements. The block is itself one statement (a ${term("block statement")}): the body of the ${code("if", "keyword")}. The braces mark where it starts and ends; the indentation only helps people see it.`,
        annotate: [
          { find: "level = 2;", span: "lines", label: "Statement 1", term: "Expression statement: an assignment", role: "range", theory: say`In JavaScript an assignment such as ${code("level = 2", "identifier")} is itself an expression. Followed by ${code(";", "delimiter")}, it is used as a statement.` },
          { find: "score = 0;", span: "lines", label: "Statement 2", term: "Expression statement: an assignment", role: "range", theory: say`The second statement in the block. Statements in a block run in order.` },
          { find: "{\n  level = 2;\n  score = 0;\n}", show: "{ … }", span: "lines", label: "Block", term: "Block statement: { } around statements", role: "range", theory: say`From ${code("{", "delimiter")} to the matching ${code("}", "delimiter")}. No ${code(";", "delimiter")} is needed after ${code("}", "delimiter")}.` },
          { find: "if (score > 10) {\n  level = 2;\n  score = 0;\n}", show: "if (…) { … }", span: "lines", label: "if statement", term: "Condition and body", role: "range", theory: say`The whole ${code("if", "keyword")} statement. It contains the block, which contains the two statements.` },
        ],
      },
    ],
    sections: [
      { heading: "Line, expression, statement, block", body: [
        say`${term("Line")}: how the text is laid out. ${term("Expression")}: resolves to a value (${code("price * 3", "identifier")}). ${term("Statement")} or ${term("declaration")}: does something or creates something (${code("let total = price * 3;", "keyword")}). ${term("Block")}: ${code("{ }", "delimiter")} around statements.`,
      ] },
      { heading: "Semicolons and line breaks", body: [
        say`Writing ${code(";", "delimiter")} at the end of each statement is the clearest habit, but not every line needs one. If a line break is followed by something that can't continue the statement, JavaScript inserts the semicolon itself (${term("automatic semicolon insertion")}). If the next line can continue it, as with ${code("+ 10", "operator")} above, nothing is inserted. That is why a line starting with ${code("(", "delimiter")} or ${code("[", "delimiter")} can join onto the line before it unexpectedly. A block's ${code("}", "delimiter")} needs no semicolon after it.`,
      ] },
      { heading: "Declarations need a block", body: [
        say`${code("if (ok) let x = 1;", "keyword")} is a syntax error: the body of an ${code("if", "keyword")} must be a statement, and a ${code("let", "keyword")} declaration isn't one. Inside braces it is fine, because the block is the statement.`,
      ] },
    ],
    tryCode: "let price = 4;\nlet total = price * 3\n  + 10;\nlet score = 12;\nlet level = 1;\nif (score > 10) {\n  level = 2;\n  score = 0;\n}",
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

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
          { id: "total", at: [19, 24], find: "total", theory: say`The name of the new variable. It is part of the declaration, but not part of the expression.` },
          { id: "let-total-price-3", at: [15, 37], find: "let total = price * 3;", show: "let total = … ;", span: "text", label: "Declaration", term: "let declaration with an initializer", role: "range", theory: say`The whole declaration, from ${code("let", "keyword")} to ${code(";", "delimiter")}: create ${code("total", "identifier")} and give it a starting value.` },
          { id: "price-3", at: [27, 36], find: "price * 3", span: "text", label: "Expression", term: "Arithmetic expression; here the initializer", role: "range", theory: say`Reads ${code("price", "identifier")} and multiplies it by ${code("3", "literal")}. The expression produces a value; the declaration stores it in ${code("total", "identifier")}.` },
          { id: "semicolon", at: [36, 37], find: ";", term: "Semicolon ending this declaration", theory: say`Ends the declaration. It belongs to the declaration, not to the expression.` },
        ],
      },
      {
        heading: "One declaration over two lines",
        code: "let price = 4;\nlet total = price * 3\n  + 10;",
        caption: say`There is no ${code(";", "delimiter")} at the end of line 2, and JavaScript does not add one there: ${code("+ 10", "operator")} can continue the expression, so lines 2 and 3 are read as one declaration.`,
        annotate: [
          { id: "plus", at: [39, 40], find: "+", label: "Expression continues", theory: say`Because the next line starts with an operator that can continue ${code("price * 3", "identifier")}, the line break doesn't end anything.` },
          { id: "semicolon", at: [43, 44], find: ";", term: "Semicolon ending this declaration", theory: say`The declaration ends here, on line 3.` },
          { id: "let-total-price-3-10", at: [15, 44], find: "let total = price * 3\n  + 10;", show: "let total = … ;", span: "lines", label: "Declaration", term: "One declaration written over lines 2 and 3", role: "range", theory: say`Splitting a long line like this is allowed; the indent on line 3 is only for readability.` },
        ],
      },
      {
        heading: "A block groups statements",
        intro: say`${code("if (score > 10)", "keyword")} checks a condition: the code after it runs only when the condition is true. (The Conditions lesson covers ${code("if", "keyword")}.) Here, ${code("score", "identifier")} and ${code("level", "identifier")} were declared earlier with ${code("let", "keyword")}, and what runs is a block.`,
        code: "if (score > 10) {\n  level = 2;\n  score = 0;\n}",
        caption: say`Four lines. The block holds two statements. The block is itself one statement (a ${term("block statement")}): the body of the ${code("if", "keyword")}. The braces mark where it starts and ends; the indentation only helps people see it.`,
        annotate: [
          { id: "level-2", at: [20, 30], find: "level = 2;", span: "lines", label: "Statement 1", term: "Expression statement: an assignment", role: "range", theory: say`In JavaScript an assignment such as ${code("level = 2", "identifier")} is itself an expression. Followed by ${code(";", "delimiter")}, it is used as a statement.` },
          { id: "score-0", at: [33, 43], find: "score = 0;", span: "lines", label: "Statement 2", term: "Expression statement: an assignment", role: "range", theory: say`The second statement in the block. Statements in a block run in order.` },
          { id: "level-2-score-0", at: [16, 45], find: "{\n  level = 2;\n  score = 0;\n}", show: "{ … }", span: "lines", label: "Block", term: "Block statement: { } around statements", role: "range", theory: say`From ${code("{", "delimiter")} to the matching ${code("}", "delimiter")}. No ${code(";", "delimiter")} is needed after ${code("}", "delimiter")}.` },
          { id: "if-score-10-level-2-score-0", at: [0, 45], find: "if (score > 10) {\n  level = 2;\n  score = 0;\n}", show: "if (…) { … }", span: "lines", label: "if statement", term: "Condition and body", role: "range", theory: say`The whole ${code("if", "keyword")} statement. It contains the block, which contains the two statements.` },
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
    intro: [
      say`Goal: point at any piece of a short JavaScript statement and say what kind of piece it is and what it does there.`,
      say`Before you start: the first lesson showed that a program is made of ${term("statements")}. Each statement is made of smaller pieces called ${term("tokens")}, the way a sentence is made of words and punctuation marks. Spaces, line breaks and comments separate tokens; they are not tokens themselves.`,
      say`This lesson uses five kinds of token: ${term("keywords")}, ${term("identifiers")}, ${term("literals")}, ${term("operators")} and ${term("punctuation")}. JavaScript's specification calls every symbol a ${term("punctuator")}; like most guides, this lesson splits them into operators and punctuation. ${code("total", "identifier")} and ${code("price", "identifier")} below are ${term("variables")}: named values. The Variables lesson explains them in full.`,
    ],
    examples: [
      {
        heading: "Five kinds in one statement",
        code: "const total = price * 2;",
        caption: say`A ${term("declaration")} made of seven tokens. Each one belongs to one of the five kinds.`,
        annotate: [
          { id: "const", at: [0, 5], find: "const", label: "Keyword", term: "Reserved word that declares a constant", theory: say`A ${term("keyword")} is a word reserved by JavaScript with a fixed meaning, so it can't be used as a name. ${code("const", "keyword")} declares a variable that can't be assigned again. It is not a type: JavaScript doesn't write types here.` },
          { id: "total", at: [6, 11], find: "total", label: "Identifier", term: "Identifier: the name of the new constant", theory: say`An ${term("identifier")} is a name. The programmer chooses this one; later statements use it to reach the value.` },
          { id: "equals", at: [12, 13], find: "=", label: "Punctuation", term: "= introduces the initializer", theory: say`In a declaration, ${code("=", "operator")} introduces the ${term("initializer")}: when the declaration runs, the expression after it, ${code("price * 2", "identifier")}, is evaluated and ${code("total", "identifier")} starts with the result. MDN calls this ${code("=", "operator")} a syntactic separator, not the assignment operator, so this lesson lists it as punctuation. In ${code("count = 5;", "identifier")}, for a ${code("let", "keyword")} variable that already exists, ${code("=", "operator")} is the assignment operator: an expression that stores 5 in ${code("count", "identifier")}, and its value is the value assigned (the Assignment lesson).` },
          { id: "price", at: [14, 19], find: "price", label: "Identifier", term: "Identifier: names a variable whose value is read", theory: say`Another name, this time of a variable declared earlier. Its value is used in the calculation.` },
          { id: "times", at: [20, 21], find: "*", label: "Operator", term: "Multiplication operator", theory: say`An ${term("operator")} computes a new value from the values around it (its ${term("operands")}). ${code("price * 2", "identifier")} multiplies the value of ${code("price", "identifier")} by 2.` },
          { id: "2", at: [22, 23], find: "2", label: "Literal", term: "Number literal", theory: say`A ${term("literal")} is a value written directly in the code. It never changes while the program runs.` },
          { id: "semicolon", at: [23, 24], find: ";", label: "Punctuation", term: "Semicolon ending the declaration", theory: say`${term("Punctuation")} shapes the code: it separates, groups and ends things. JavaScript can often insert a missing semicolon at a line break, but writing it makes the end clear.` },
        ],
        after: [
          {
            heading: "How the parts work together",
            body: [
              say`Read it left to right: the keyword ${code("const", "keyword")} starts a declaration; the identifier ${code("total", "identifier")} names what is created; ${code("=", "operator")} introduces its starting value; ${code("price * 2", "identifier")} (an identifier, an operator and a literal) is the expression that computes that value; ${code(";", "delimiter")} ends the declaration.`,
              say`Keywords and punctuation give a statement its shape. Identifiers and literals supply the things it works with. Operators say what to do with them.`,
            ],
          },
        ],
      },
      {
        heading: "Kinds of literal",
        code: 'let price = 4.5;\nlet name = "Ana";\nlet ready = true;',
        caption: say`Three values written directly in the code: a number, a string and a Boolean. ${code("let", "keyword")} declares a variable that can be assigned again later.`,
        annotate: [
          { id: "4-5", at: [12, 15], find: "4.5", label: "Literal", term: "Number literal with a decimal point", theory: say`JavaScript uses the same number type for ${code("4.5", "literal")} and ${code("2", "literal")}. The decimal separator is always a point.` },
          { id: "ana", at: [28, 33], find: '"Ana"', label: "Literal", term: "String literal", theory: say`Text in quotes; single and double quotes both work. The quotes mark where the text starts and ends; they aren't part of it.` },
          { id: "true", at: [47, 51], find: "true", label: "Literal and reserved word", term: "Boolean literal; true is also reserved", theory: say`${code("true", "literal")}, ${code("false", "literal")} and ${code("null", "literal")} are literals and reserved words, so they can't be used as names. ${code("undefined", "literal")} is different: it is a built-in name, not a reserved word.` },
        ],
      },
      {
        heading: "Keyword or built-in name?",
        code: "if (ready) {\n  console.log(total);\n}",
        caption: say`${code("if", "keyword")} is part of the JavaScript language. ${code("console", "identifier")} is not: it is an object provided by the place the code runs, such as a browser, Node.js or ISeeCode's runner.`,
        annotate: [
          { id: "if", at: [0, 2], find: "if", label: "Keyword", term: "Keyword that starts an if statement", theory: say`Reserved by the language. The Conditions lesson explains ${code("if", "keyword")}.` },
          { id: "open-paren", at: [3, 4], find: "(", label: "Punctuation", term: "Opens the brackets around the condition", theory: say`The ${code("if", "keyword")} statement's syntax requires these brackets. They group; they compute nothing.` },
          { id: "console", at: [15, 22], find: "console", label: "Identifier", term: "Built-in object name, not a keyword", theory: say`A name the environment provides. Its job here is to show output.` },
          { id: "dot", at: [22, 23], find: ".", label: "Punctuation", term: "Dot: property access", theory: say`Picks ${code("log", "identifier")} out of ${code("console", "identifier")}. Guides often list the dot with the operators, as a ${term("property accessor")}.` },
          { id: "log", at: [23, 26], find: "log", label: "Identifier", term: "Property name: a method of console", theory: say`The name of the method that shows a line of output.` },
        ],
      },
    ],
    sections: [
      {
        heading: "The five kinds",
        body: [say`A summary of the first figure.`],
        table: {
          caption: say`The five kinds of token in ${code("const total = price * 2;", "keyword")}`,
          head: [say`Kind`, say`What it does`, say`In the figure`],
          rows: [
            [say`Keyword`, say`A reserved word with a fixed meaning`, say`${code("const", "keyword")}`],
            [say`Identifier`, say`A name for a variable, function or object`, say`${code("total", "identifier")}, ${code("price", "identifier")}`],
            [say`Literal`, say`A value written directly in the code`, say`${code("2", "literal")}`],
            [say`Operator`, say`Computes a value from its operands`, say`${code("*", "operator")}`],
            [say`Punctuation`, say`Part of a statement's or declaration's syntax: separates, groups, introduces or ends`, say`${code("=", "operator")}, ${code(";", "delimiter")}`],
          ],
        },
      },
      { heading: "Operator or punctuation?", body: [
        say`JavaScript's specification calls all these symbols punctuators, and most of them are operators. ${code("=", "operator")} is punctuation in a declaration and the assignment operator in ${code("count = 5;", "identifier")}. Brackets group the condition after ${code("if", "keyword")} and call a function in ${code("console.log(total)", "identifier")}. This lesson's labels are grammatical: “operator” for a symbol that is an operator in an expression, “punctuation” for one that belongs to the syntax of a declaration or statement. A punctuation label doesn't mean nothing happens: the initializer after ${code("=", "operator")} is still evaluated when the declaration runs. An assignment such as ${code("count = 5", "identifier")} is an expression with a value.`,
      ] },
      { heading: "Not everything coloured is a keyword", body: [
        say`The editor colours code by its role, and a colour doesn't always name the kind. In the first figure, ${code("const", "keyword")} is the only keyword. ${code("console", "identifier")} and ${code("undefined", "literal")} are names JavaScript code can use, not keywords.`,
      ] },
      { heading: "Values come from the code here", body: [
        say`The values in this lesson are written in the code. JavaScript in ISeeCode shows output with ${code("console.log", "identifier")}, but it has no way to read input: the runner offers no ${code("prompt()", "identifier")} and no standard input.`,
      ] },
      { heading: "Common mistakes", body: [
        say`${term("A keyword as a name")}: ${code("let class = 3;", "keyword")} is a ${code("SyntaxError", "type")}, because ${code("class", "keyword")} is reserved. Choose another name, such as ${code("group", "identifier")}.`,
        say`${term("Quotes change the kind")}: ${code("total", "identifier")} is an identifier, but ${code('"total"', "literal")} is a string literal, so ${code('console.log("total");', "identifier")} shows the word total, not the value.`,
        say`${term("Capital letters matter")}: JavaScript is case-sensitive. ${code("True", "identifier")} is not ${code("true", "literal")}, and ${code("Console.log", "identifier")} fails with ${code("ReferenceError", "type")}, because nothing is named ${code("Console", "identifier")}.`,
        say`${term("Name rules")}: a name uses letters, digits, ${code("_", "identifier")} and ${code("$", "identifier")}, can't start with a digit (${code("2total", "identifier")} is not a name) and can't be a reserved word.`,
      ] },
      { heading: "Try it", body: [
        say`${term("Try it")} loads a complete program that uses all five kinds; then use Run in the editor to execute it. From the code, the expected output is Big and then 10, each on its own line. That is what the code says it should print, not a recorded run.`,
      ] },
    ],
    tryCode: 'const price = 5;\nconst total = price * 2;\nconst ready = total > 8;\nif (ready) {\n  console.log("Big");\n}\nconsole.log(total);',
  },

  variables: {
    intro: [say`A ${term("variable")} is a named place for a value. ${code("let", "keyword")} declares one that can be reassigned; ${code("const", "keyword")} declares one that can't. JavaScript variables have no fixed type.`],
    examples: [
      {
        heading: "Creating a variable",
        code: "let age = 45;",
        caption: say`The whole line is a ${term("variable declaration with initialization")}: it creates a variable named ${code("age", "identifier")} and gives it the starting value ${code("45", "literal")}.`,
        annotate: [
          { id: "let", at: [0, 3], find: "let", theory: say`Why it is here: it says “create a new variable here”. It is a ${term("declaration keyword")}, not a type: it doesn't say what kind of value ${code("age", "identifier")} will hold.` },
          { id: "age", at: [4, 7], find: "age", theory: say`Why it is here: the name lets later lines reach this variable. Names use letters, digits, _ and $, and can't start with a digit.` },
          { id: "equals", at: [8, 9], find: "=", term: "The = token introduces the initializer in this declaration", theory: say`Why it is here: it separates the new variable's name from its starting value. “Initializer” is a short teaching label for this role of ${code("=", "operator")}; the initializer itself is ${code("45", "literal")}.` },
          { id: "45", at: [10, 12], find: "45", term: "Number literal; here also the whole initializer expression", theory: say`Why it is here: it supplies the starting value. JavaScript uses one number type for whole and decimal values.` },
          { id: "semicolon", at: [12, 13], find: ";", theory: say`Why it is here: it ends the statement. If it were missing, JavaScript would usually insert one at the line break (${term("automatic semicolon insertion")}); writing it is common style and avoids rare surprises.` },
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
          { id: "age", at: [14, 17], find: "age", theory: say`Refers to the variable declared on line 1.` },
          { id: "equals", at: [18, 19], find: "=", theory: say`Here ${code("=", "operator")} is the ${term("assignment operator")}: it replaces the variable's current value with the value on the right.` },
          { id: "46", at: [20, 22], find: "46", theory: say`The new value.` },
          { id: "semicolon", at: [22, 23], find: ";", theory: say`Ends the assignment statement.` },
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
    intro: [
      say`Goal: read an assignment and say which variable receives a value, what the value is, and what happened to the old one.`,
      say`Before you start: a ${term("variable")} is a named value (the Variables lesson), and an ${term("expression")} is code that is evaluated to a value, such as ${code("count + 1", "identifier")} (the first lesson).`,
      say`Declaring a variable with ${code("let", "keyword")} and giving it a first value is ${term("initialization")}. Once it exists, ${term("assignment")} replaces its value: ${code("age = 46;", "identifier")} creates nothing new. A variable meant to change is declared with ${code("let", "keyword")}, not ${code("const", "keyword")}.`,
    ],
    examples: [
      {
        heading: "Creating the variable",
        code: "let age = 45;",
        caption: say`A ${term("declaration")} with an initializer: ${code("age", "identifier")} is created and starts at 45. This ${code("=", "operator")} belongs to the declaration; MDN calls it a syntactic separator, not the assignment operator.`,
        annotate: [
          { id: "let", at: [0, 3], find: "let", theory: say`Declares a variable that can be assigned again later.` },
          { id: "age", at: [4, 7], find: "age", label: "New variable", term: "Declared here", theory: say`${code("let", "keyword")} in front makes this line create the variable.` },
          { id: "equals", at: [8, 9], find: "=", term: "Introduces the initializer", theory: say`Separates the new name from its first value.` },
          { id: "45", at: [10, 12], find: "45", label: "First value", term: "Number literal; the initializer", theory: say`Evaluated when the declaration runs; ${code("age", "identifier")} starts with this value.` },
        ],
      },
      {
        heading: "Assigning a new value later",
        code: "let age = 45;\nage = 46;",
        caption: say`Line 2 has no ${code("let", "keyword")}, so it uses the variable that already exists. The value 46 replaces 45.`,
        annotate: [
          { id: "age", at: [14, 17], find: "age", label: "Target", term: "The existing variable that receives the value", theory: say`The left side must be something that can be assigned, such as a variable. It was declared on line 1.` },
          { id: "equals", at: [18, 19], find: "=", term: "Assignment operator", theory: say`Stores the value of the right side in the variable on the left, replacing what was there.` },
          { id: "46", at: [20, 22], find: "46", label: "New value", term: "The right-hand expression, here a literal", theory: say`Whatever is on the right is evaluated to one value; here it is simply 46.` },
          { id: "age-46", at: [14, 23], find: "age = 46;", span: "lines", label: "Statement", term: "Assignment used as a statement", role: "range", theory: say`An assignment expression followed by ${code(";", "delimiter")}: an ${term("expression statement")}.` },
        ],
      },
      {
        heading: "Using the old value",
        code: "let count = 1;\ncount = count + 1;",
        caption: say`The same name appears on both sides of line 2. The right side is worked out first, with the value ${code("count", "identifier")} has now (1), giving 2; then 2 is stored in ${code("count", "identifier")}. This is how a counter goes up.`,
        annotate: [
          { id: "count", at: [15, 20], find: "count", label: "Target", term: "Receives the result", theory: say`The variable that will hold the new value.` },
          { id: "equals", at: [21, 22], find: "=", term: "Assignment operator", theory: say`It doesn't say the two sides are equal; it stores the right side's value in ${code("count", "identifier")}.` },
          { id: "count-1", at: [23, 32], find: "count + 1", span: "text", label: "Right-hand expression", term: "Evaluated first: 1 + 1 gives 2", role: "range", theory: say`Uses the current value of ${code("count", "identifier")}. Only after it is evaluated does the assignment replace that value.` },
          { id: "count-2", at: [23, 28], find: "count", label: "Reads the value", term: "The current value, 1", theory: say`On the right, a variable's name means “its value now”.` },
        ],
      },
      {
        heading: "Assignment or comparison?",
        code: "age = 46;\nconst same = age === 46;",
        caption: say`One ${code("=", "operator")} stores a value; ${code("===", "operator")} compares two values and gives ${code("true", "literal")} or ${code("false", "literal")}. Line 2 also shows the initializer of a new constant, ${code("same", "identifier")}.`,
        annotate: [
          { id: "equals", at: [4, 5], find: "=", label: "Assignment", term: "Stores 46 in age", theory: say`Changes ${code("age", "identifier")}.` },
          { id: "equals-2", at: [21, 22], find: "=", term: "Introduces the initializer of same", theory: say`${code("same", "identifier")} starts with the comparison's result.` },
          { id: "strict-equal", at: [27, 30], find: "===", term: "Strict equality comparison", theory: say`Asks whether the two values are equal without converting types. It changes nothing.` },
          { id: "age-46", at: [23, 33], find: "age === 46", span: "text", label: "Comparison", term: "An expression with a Boolean result: here true", role: "range", theory: say`Reads ${code("age", "identifier")} (46) and compares it with 46.` },
        ],
      },
      {
        heading: "A shorter way: compound assignment",
        code: "count += 2;",
        caption: say`${code("+=", "operator")} adds to the current value. For a number variable like ${code("count", "identifier")}, ${code("count += 2;", "identifier")} does the same as ${code("count = count + 2;", "identifier")}, except that ${code("count", "identifier")} itself is evaluated only once.`,
        annotate: [
          { id: "count", at: [0, 5], find: "count", label: "Target", term: "Read and then changed", theory: say`Its current value is used and then replaced.` },
          { id: "plus-equals", at: [6, 8], find: "+=", term: "Compound assignment: add, then assign", theory: say`There are matching forms for other operators, such as ${code("-=", "operator")} and ${code("*=", "operator")}. With a string, ${code("+=", "operator")} joins text instead.` },
          { id: "2", at: [9, 10], find: "2", label: "Amount", term: "The right-hand expression", theory: say`The value added to ${code("count", "identifier")}.` },
        ],
      },
    ],
    sections: [
      {
        heading: "How the parts work together",
        body: [
          say`An assignment has a ${term("target")} on the left, the ${code("=", "operator")} operator, and an expression on the right. In these simple examples, the right side is evaluated first; then its value is stored in the target, and the old value is gone.`,
          say`An assignment is itself an expression, and its value is the value assigned. That is why ${code("a = b = 0;", "identifier")} sets both, and why ${code("if (score = 8)", "keyword")} runs its block (it assigns, and 8 is truthy) instead of comparing; the Conditions lesson shows this. Beginner code normally writes an assignment as a statement on its own.`,
        ],
      },
      {
        heading: "Teaching walkthrough: what the code would do",
        body: [say`A step-by-step description of the figures when the program runs. It follows from the code; it is not a recorded execution. Use Try it, then Run in the editor, to execute supported code.`],
        steps: [
          say`${code("let age = 45;", "keyword")} creates ${code("age", "identifier")} with the value 45.`,
          say`${code("age = 46;", "identifier")}: the right side is 46; it is stored in ${code("age", "identifier")}, replacing 45.`,
          say`${code("let count = 1;", "keyword")} creates ${code("count", "identifier")} with the value 1.`,
          say`${code("count = count + 1;", "identifier")}: the right side, 1 + 1, gives 2; then 2 is stored in ${code("count", "identifier")}.`,
          say`${code("count += 2;", "identifier")} adds 2 to the current value, so ${code("count", "identifier")} becomes 4.`,
        ],
      },
      { heading: "let, const and assignment", body: [
        say`${code("let", "keyword")} declares a variable that can be assigned again. A ${code("const", "keyword")} binding can't: after ${code("const limit = 10;", "keyword")}, the line ${code("limit = 11;", "identifier")} throws a ${code("TypeError", "type")} when it runs.`,
        say`${code("const", "keyword")} fixes the binding, not the value: if a constant holds an object, the object's properties can still change.`,
      ] },
      { heading: "=, === and ==", body: [
        say`${code("=", "operator")} assigns. ${code("===", "operator")} compares without converting types, and this lesson uses it. ${code("==", "operator")} is also a valid comparison, ${term("loose equality")}: it converts the values' types first, so ${code('46 == "46"', "literal")} is ${code("true", "literal")} while ${code('46 === "46"', "literal")} is ${code("false", "literal")}.`,
      ] },
      { heading: "Common mistakes", body: [
        say`${term("= instead of ===")}: ${code("if (age = 46)", "keyword")} assigns 46 and then runs the block, because 46 is truthy. Write ${code("age === 46", "identifier")} to compare.`,
        say`${term("Declaring again")}: a second ${code("let age = 46;", "keyword")} in the same block is a ${code("SyntaxError", "type")}. To change the value, leave out ${code("let", "keyword")}.`,
        say`${term("Assigning to a const")}: see above; use ${code("let", "keyword")} for a variable that changes.`,
        say`${term("The wrong way round")}: ${code("46 = age;", "literal")} is a ${code("SyntaxError", "type")}. The target goes on the left.`,
        say`${term("Expecting other variables to follow")}: after ${code("let total = count * 2;", "keyword")}, a later ${code("count = 10;", "identifier")} doesn't change ${code("total", "identifier")}. The initializer was evaluated once, when that line ran.`,
      ] },
      { heading: "Try it", body: [
        say`${term("Try it")} loads a complete program with these statements; then use Run in the editor to execute it. It reads no input. From the code, the expected output is 46, then 4, then age is 46, each on its own line. That is what the code says it should print, not a recorded run.`,
      ] },
    ],
    tryCode: 'let age = 45;\nage = 46;\nlet count = 1;\ncount = count + 1;\ncount += 2;\nconsole.log(age);\nconsole.log(count);\nif (age === 46) {\n  console.log("age is 46");\n}',
  },

  conditions: {
    intro: [
      say`A ${term("condition")} lets a program choose what to do. Often it is a ${term("comparison")} such as ${code("age >= 18", "identifier")}, which works out to ${code("true", "literal")} or ${code("false", "literal")}.`,
      say`An ${code("if", "keyword")} statement checks its condition. When it is true, the block after it runs; when it is false, that block is skipped and the ${code("else", "keyword")} block, if there is one, runs instead.`,
    ],
    examples: [
      {
        heading: "A comparison gives true or false",
        code: "let age = 20;\nlet adult = age >= 18;",
        caption: say`Line 2 compares ${code("age", "identifier")} with ${code("18", "literal")} and stores the answer in ${code("adult", "identifier")}. With ${code("age", "identifier")} set to 20 on line 1, the comparison would give ${code("true", "literal")}.`,
        annotate: [
          { id: "age", at: [26, 29], find: "age", label: "Left operand", term: "The first value being compared", theory: say`Reads the current value of ${code("age", "identifier")}.` },
          { id: "age-18", at: [26, 35], find: "age >= 18", span: "text", label: "Comparison", term: "Comparison expression: true or false", role: "range", theory: say`An expression whose value is a boolean: ${code("true", "literal")} if ${code("age", "identifier")} is at least 18, otherwise ${code("false", "literal")}.` },
          { id: "at-least", at: [30, 32], find: ">=", label: "Comparison operator", term: "Greater than or equal to", theory: say`The others are ${code("===", "operator")} equal, ${code("!==", "operator")} not equal, ${code("<", "operator")}, ${code(">", "operator")} and ${code("<=", "operator")}.` },
          { id: "18", at: [33, 35], find: "18", label: "Right operand", term: "The second value being compared", theory: say`A number literal, compared with ${code("age", "identifier")}.` },
        ],
      },
      {
        heading: "The first line of an if statement",
        code: "if (age >= 18) {",
        caption: say`Only the first line is shown here; the next figure shows the whole statement. The condition goes in parentheses after ${code("if", "keyword")}.`,
        annotate: [
          { id: "if", at: [0, 2], find: "if", label: "Keyword", term: "Starts an if statement", theory: say`Tells JavaScript that a choice follows.` },
          { id: "open-paren", at: [3, 4], find: "(", label: "Parenthesis", term: "Opens the condition", theory: say`JavaScript requires parentheses around an ${code("if", "keyword")} condition.` },
          { id: "age-18", at: [4, 13], find: "age >= 18", span: "text", label: "Condition", term: "Decides which branch runs", role: "range", theory: say`Here the condition is the comparison from the previous figure.` },
          { id: "close-paren", at: [13, 14], find: ")", label: "Parenthesis", term: "Closes the condition", theory: say`The condition ends here.` },
          { id: "open-brace", at: [15, 16], find: "{", label: "Block starts", term: "Opens the branch that runs when the condition is true", theory: say`The statements up to the matching ${code("}", "delimiter")} form the first branch.` },
        ],
      },
      {
        heading: "Two branches: if and else",
        code: "if (age >= 18) {\n  price = 10;\n} else {\n  price = 5;\n}",
        caption: say`A ticket costs 10 for adults and 5 otherwise (${code("price", "identifier")} was declared earlier with ${code("let", "keyword")}). With ${code("age", "identifier")} set to 20, the condition would be ${code("true", "literal")}, so ${code("price", "identifier")} would become 10 and the ${code("else", "keyword")} branch would be skipped. (This figure explains what the code would do; it is not a recorded execution. Use Try it, then Run in the editor, to execute supported code.)`,
        annotate: [
          { id: "if", at: [0, 2], find: "if", label: "Keyword", term: "Starts the if statement", theory: say`The condition and the first branch follow it.` },
          { id: "price-10", at: [15, 32], find: "{\n  price = 10;\n}", show: "{ … }", span: "lines", label: "Branch if true", term: "Runs only when the condition is true", role: "range", theory: say`The block after the condition.` },
          { id: "else-price-5", at: [33, 54], find: "else {\n  price = 5;\n}", show: "else { … }", span: "lines", label: "else branch", term: "Runs only when the condition is false", role: "range", theory: say`${code("else", "keyword")} is optional. Without it, nothing extra happens when the condition is false.` },
          { id: "if-age-18-price-10-else-price-5", at: [0, 54], find: "if (age >= 18) {\n  price = 10;\n} else {\n  price = 5;\n}", show: "if (…) { … } else { … }", span: "lines", label: "if statement", term: "Condition plus both branches", role: "range", theory: say`The whole statement. Exactly one of its two branches runs each time it is reached.` },
        ],
      },
      {
        heading: "= assigns, === compares",
        code: "let score = 7;\nlet same = score === 7;\nscore = 8;",
        caption: say`Line 2 asks a question: is ${code("score", "identifier")} equal to 7? Line 3 stores 8 in ${code("score", "identifier")}.`,
        annotate: [
          { id: "equals", at: [45, 46], find: "=", label: "Assignment", term: "Stores a new value", theory: say`One equals sign: changes ${code("score", "identifier")} to 8.` },
          { id: "score-7", at: [26, 37], find: "score === 7", span: "text", label: "Comparison", term: "Strict equality test: true or false", role: "range", theory: say`Leaves ${code("score", "identifier")} unchanged.` },
          { id: "strict-equal", at: [32, 35], find: "===", label: "Strict equality", term: "Equal value and same type", theory: say`Three equals signs: true only when both sides are the same type and value.` },
        ],
      },
    ],
    sections: [
      { heading: "=== and ==", body: [
        say`JavaScript also has ${code("==", "operator")}, ${term("loose equality")}. It is valid, but it converts the two sides to a common type before comparing, so ${code('"7" == 7', "literal")} is ${code("true", "literal")} while ${code('"7" === 7', "literal")} is ${code("false", "literal")}. Beginners usually use ${code("===", "operator")} and ${code("!==", "operator")} to avoid surprises.`,
      ] },
      { heading: "= in a condition", body: [
        say`${code("if (score = 8)", "keyword")} is allowed, but it doesn't compare: it stores 8 in ${code("score", "identifier")}, and 8 counts as true, so the branch always runs. To compare, write ${code("===", "operator")}.`,
      ] },
      { heading: "Conditions that aren't comparisons", body: [
        say`Any value can be a condition. ${code("false", "literal")}, ${code("0", "literal")}, ${code('""', "literal")}, ${code("null", "literal")}, ${code("undefined", "literal")} and ${code("NaN", "literal")} count as false (${term("falsy")}); other values count as true (${term("truthy")}). So ${code("if (name)", "keyword")} means “if name is not empty or missing”.`,
      ] },
      { heading: "Combining conditions", body: [say`${code("&&", "operator")} and, ${code("||", "operator")} or, ${code("!", "operator")} not. For more than two choices, chain ${code("else if", "keyword")}.`] },
    ],
    tryCode: 'let age = 20;\nlet adult = age >= 18;\nlet price = 0;\nif (age >= 18) {\n  price = 10;\n} else {\n  price = 5;\n}\nconsole.log(price);\nlet score = 7;\nlet same = score === 7;\nscore = 8;',
  },

  loops: {
    intro: [
      say`Programs often do the same action several times. You could write the action out once for each time, but a ${term("loop")} writes it once and repeats it. Each repetition is an ${term("iteration")}.`,
      say`Every loop here has the same parts: a ${term("starting value")}, a ${term("condition")} checked before each iteration (when it is false, the loop stops), a ${term("body")} that repeats, and an ${term("update")} that moves towards the stopping point.`,
    ],
    examples: [
      {
        heading: "Repeating by hand",
        code: "console.log(1);\nconsole.log(2);\nconsole.log(3);",
        caption: say`Three statements doing the same action with a different number. Fine for three, tiresome for a hundred.`,
        annotate: [
          { id: "console-log-1", at: [0, 15], find: "console.log(1);", span: "lines", label: "Time 1", term: "The action, with 1", role: "range", theory: say`Logs 1 when the program runs.` },
          { id: "console-log-2", at: [16, 31], find: "console.log(2);", span: "lines", label: "Time 2", term: "The same action, with 2", role: "range", theory: say`Only the number changes.` },
          { id: "console-log-3", at: [32, 47], find: "console.log(3);", span: "lines", label: "Time 3", term: "The same action, with 3", role: "range", theory: say`A loop can do this with one copy of the action and a variable that counts.` },
        ],
      },
      {
        heading: "The parts of a while loop",
        code: "let count = 1;\nwhile (count <= 3) {\n  console.log(count);\n  count = count + 1;\n}",
        caption: say`The same three actions as a ${code("while", "keyword")} loop: ${code("count", "identifier")} goes 1, 2, 3, and the loop stops once it reaches 4.`,
        annotate: [
          { id: "while", at: [15, 20], find: "while", label: "Keyword", term: "Starts a while loop", theory: say`Repeats while the condition is true.` },
          { id: "let-count-1", at: [0, 14], find: "let count = 1;", span: "lines", label: "Starting value", term: "Declared before the loop", role: "range", theory: say`${code("let", "keyword")} declares a variable that can change, which a counter must.` },
          { id: "count-3", at: [22, 32], find: "count <= 3", span: "lines", label: "Condition", term: "Checked before every iteration", role: "range", theory: say`Checked before the body each time, including the first. When it is false, the loop ends.` },
          { id: "count-count-1", at: [60, 78], find: "count = count + 1;", span: "lines", label: "Update", term: "Moves towards the stopping point", role: "range", theory: say`Without this line the condition would stay true, and the loop could keep going indefinitely, since nothing else in it ends it.` },
          { id: "console-log-count-count-count-1", at: [34, 80], find: "{\n  console.log(count);\n  count = count + 1;\n}", show: "{ … }", span: "lines", label: "Body", term: "The statements that repeat", role: "range", theory: say`Everything between the braces runs once per iteration, in order.` },
        ],
      },
      {
        heading: "Inside the loop or after it?",
        code: 'while (count <= 3) {\n  console.log(count);\n  count = count + 1;\n}\nconsole.log("Done");',
        caption: say`The braces decide what repeats. The last line is after the closing ${code("}", "delimiter")}, so it is not part of the loop: it would run once, after the loop has finished (if the program gets that far).`,
        annotate: [
          { id: "console-log-count", at: [23, 42], find: "console.log(count);", span: "lines", label: "In the body", term: "Repeats", role: "range", theory: say`Inside the braces: runs on every iteration.` },
          { id: "count-count-1", at: [45, 63], find: "count = count + 1;", span: "lines", label: "In the body", term: "Repeats", role: "range", theory: say`Also inside: the update happens every iteration.` },
          { id: "console-log-done", at: [66, 86], find: 'console.log("Done");', span: "lines", label: "After the loop", term: "Runs once, if the loop ends", role: "range", theory: say`After the ${code("}", "delimiter")}: not repeated.` },
        ],
      },
      {
        heading: "A counting for loop",
        code: "for (let i = 1; i <= 3; i++) {",
        caption: say`Only the first line is shown. The ${code("for", "keyword")} header has three sections separated by ${code(";", "delimiter")}: the starting value, the condition and the update. The body follows in braces.`,
        annotate: [
          { id: "for", at: [0, 3], find: "for", label: "Keyword", term: "Starts a for loop", theory: say`Used when the loop counts.` },
          { id: "let-i-1", at: [5, 14], find: "let i = 1", span: "text", label: "Initialization", term: "Runs once, before the first check", role: "range", theory: say`With ${code("let", "keyword")}, ${code("i", "identifier")} belongs to the loop and each iteration gets its own copy.` },
          { id: "i-3", at: [16, 22], find: "i <= 3", span: "text", label: "Condition", term: "Checked before every iteration", role: "range", theory: say`The body runs while this is ${code("true", "literal")}.` },
          { id: "i", at: [24, 27], find: "i++", span: "text", label: "Update", term: "Runs after every iteration", role: "range", theory: say`Adds 1 to ${code("i", "identifier")}, then the condition is checked again.` },
          { id: "open-brace", at: [29, 30], find: "{", label: "Body starts", term: "Opens the block that repeats", theory: say`The body ends at the matching ${code("}", "delimiter")}.` },
        ],
      },
    ],
    sections: [
      {
        heading: "Teaching walkthrough: what the while loop would do",
        body: [say`A step-by-step description of the second figure when the program runs. It follows from the code; it is not a recorded execution. Use Try it, then Run in the editor, to execute supported code.`],
        steps: [
          say`${code("count", "identifier")} starts at 1.`,
          say`1 ${code("<=", "operator")} 3 is true, so the body runs: it would log 1, and ${code("count", "identifier")} becomes 2.`,
          say`2 ${code("<=", "operator")} 3 is true: it would log 2, and ${code("count", "identifier")} becomes 3.`,
          say`3 ${code("<=", "operator")} 3 is true: it would log 3, and ${code("count", "identifier")} becomes 4.`,
          say`4 ${code("<=", "operator")} 3 is false, so the loop stops. The program carries on after the closing ${code("}", "delimiter")}.`,
        ],
      },
      { heading: "Repeating or choosing?", body: [say`${code("if", "keyword")} checks its condition once and runs its block at most once. ${code("while", "keyword")} checks again after every iteration and keeps going while the condition is true.`] },
      { heading: "Common mistakes", body: [
        say`${term("No update")}: if nothing in the body changes ${code("count", "identifier")}, the condition stays true, so the loop keeps going until something else ends it, such as a ${code("break", "keyword")} or the program being stopped. That is an ${term("infinite loop")}; in a browser it can make the page stop responding. Some programs loop forever on purpose, but here it would be a mistake.`,
        say`${term("Off by one")}: ${code("count < 3", "identifier")} instead of ${code("count <= 3", "identifier")} stops after 2, one iteration too early.`,
        say`${term("False from the start")}: with ${code("let count = 5;", "keyword")} the condition is already false, so the body runs zero times. That isn't an error.`,
        say`${term("Outside the braces")}: if ${code("count = count + 1;", "identifier")} were moved after the ${code("}", "delimiter")}, it would no longer repeat, and nothing inside the loop would bring the condition to false.`,
      ] },
      { heading: "for...of", body: [say`${code("for (const item of items)", "keyword")} visits each value of an array.`] },
    ],
    tryCode: 'let count = 1;\nwhile (count <= 3) {\n  console.log(count);\n  count = count + 1;\n}\nconsole.log("Done");\nfor (let i = 1; i <= 3; i++) {\n  console.log(i);\n}',
  },

  functions: {
    intro: [
      say`A ${term("function")} is a named piece of work you can ask for whenever you need it. Here the work is adding two numbers, and the function is called ${code("add", "identifier")}.`,
      say`There are two separate steps. The ${term("function declaration")} says what ${code("add", "identifier")} does; writing it doesn't run its body. A ${term("call")}, such as ${code("add(2, 3)", "identifier")}, asks for the work to be done: only then does the body run, with the values the call supplies. The function can ${term("return")} a result to the code that called it.`,
    ],
    examples: [
      {
        heading: "The definition's first line",
        code: "function add(a, b) {",
        caption: say`The start of a function declaration: the keyword, the name and the ${term("parameters")} it expects. JavaScript doesn't write types here. The body follows (next figure).`,
        annotate: [
          { id: "function", at: [0, 8], find: "function", label: "Keyword", term: "Starts a function declaration", theory: say`Declares a function with a name.` },
          { id: "add", at: [9, 12], find: "add", label: "Function name", term: "The name used to call it", theory: say`Chosen by the programmer, like a variable name.` },
          { id: "a", at: [13, 14], find: "a", label: "Parameter 1", term: "Receives the first value", theory: say`A ${term("parameter")} is a variable that belongs to the function. ${code("a", "identifier")} holds the first value given in each call.` },
          { id: "b", at: [16, 17], find: "b", label: "Parameter 2", term: "Receives the second value", theory: say`${code("b", "identifier")} holds the second value.` },
          { id: "open-brace", at: [19, 20], find: "{", label: "Body starts", term: "Opens the function's body", theory: say`The statements up to the matching ${code("}", "delimiter")} are what the function does.` },
        ],
      },
      {
        heading: "The body and return",
        code: "function add(a, b) {\n  let result = a + b;\n  return result;\n}",
        caption: say`The body adds the two parameters and returns the result. Declaring ${code("add", "identifier")} like this runs none of it: the body runs each time ${code("add", "identifier")} is called.`,
        annotate: [
          { id: "return", at: [45, 51], find: "return", label: "return", term: "Gives a value back and ends the call", theory: say`${code("return", "keyword")} hands the value after it back to the caller, and the function stops there.` },
          { id: "result", at: [52, 58], find: "result", label: "Returned value", term: "The value given back", theory: say`Any value can be returned.` },
          { id: "let-result-a-b-return-result", at: [19, 61], find: "{\n  let result = a + b;\n  return result;\n}", show: "{ … }", span: "lines", label: "Body", term: "What the function does", role: "range", theory: say`Runs from top to bottom each time the function is called.` },
        ],
      },
      {
        heading: "Calling the function",
        code: "let total = add(2, 3);",
        caption: say`This line ${term("calls")} ${code("add", "identifier")}. The values in the brackets are the ${term("arguments")}. The call's value is whatever ${code("add", "identifier")} returns, which becomes the starting value of ${code("total", "identifier")}.`,
        annotate: [
          { id: "total", at: [4, 9], find: "total", label: "Uses the result", term: "Initialized with the returned value", theory: say`${code("total", "identifier")} gets whatever ${code("add", "identifier")} returns.` },
          { id: "add", at: [12, 15], find: "add", label: "Function name", term: "Which function to call", theory: say`The same name as in the declaration.` },
          { id: "2", at: [16, 17], find: "2", label: "Argument 1", term: "First value supplied by the call", theory: say`Goes to the first parameter, ${code("a", "identifier")}.` },
          { id: "3", at: [19, 20], find: "3", label: "Argument 2", term: "Second value supplied by the call", theory: say`Goes to the second parameter, ${code("b", "identifier")}.` },
          { id: "add-2-3", at: [12, 21], find: "add(2, 3)", span: "lines", label: "Call", term: "Runs add with these arguments", role: "range", theory: say`An expression: its value is what ${code("add", "identifier")} returns.` },
        ],
      },
      {
        heading: "Showing is not returning",
        code: "function showSum(a, b) {\n  console.log(a + b);\n}\nlet shown = showSum(2, 3);",
        caption: say`${code("showSum", "identifier")} logs the sum but has no ${code("return", "keyword")}. A function that doesn't return a value gives back ${code("undefined", "literal")}, so ${code("shown", "identifier")} would be ${code("undefined", "literal")}, not 5.`,
        annotate: [
          { id: "shown", at: [53, 58], find: "shown", label: "Gets undefined", term: "No value was returned", theory: say`${code("undefined", "literal")} means “no value”.` },
          { id: "showsum-2-3", at: [61, 74], find: "showSum(2, 3)", span: "text", label: "Call", term: "Runs showSum", role: "range", theory: say`The call still runs the body, which logs 5.` },
          { id: "console-log-a-b", at: [27, 46], find: "console.log(a + b);", span: "lines", label: "Displays", term: "Output, not a returned value", role: "range", theory: say`Logging a value doesn't hand it back to the caller.` },
          { id: "console-log-a-b-2", at: [23, 48], find: "{\n  console.log(a + b);\n}", show: "{ … }", span: "lines", label: "Body", term: "No return statement", role: "range", theory: say`The function ends at its closing brace.` },
        ],
      },
      {
        heading: "Local names",
        code: "function add(a, b) {\n  let result = a + b;\n  return result;\n}",
        caption: say`${code("a", "identifier")}, ${code("b", "identifier")} and ${code("result", "identifier")} are ${term("local")}: they exist only inside ${code("add", "identifier")}, while a call is running. Using ${code("result", "identifier")} outside the function would be a ${code("ReferenceError", "identifier")}, unless something outside has that name.`,
        annotate: [
          { id: "let-result-a-b", at: [23, 42], find: "let result = a + b;", span: "lines", label: "Local variable", term: "Declared inside the function", role: "range", theory: say`Declared with ${code("let", "keyword")}, it belongs to the block it is in, here the function body. (${code("var", "keyword")} follows different rules, not covered here.)` },
          { id: "return-result", at: [45, 59], find: "return result;", span: "lines", label: "Used inside", term: "Still inside the body", role: "range", theory: say`To get the value out, the function returns it.` },
          { id: "let-result-a-b-return-result", at: [19, 61], find: "{\n  let result = a + b;\n  return result;\n}", show: "{ … }", span: "lines", label: "Scope", term: "Where a, b and result exist", role: "range", theory: say`The parameters belong here too: ${code("a", "identifier")} and ${code("b", "identifier")} can't be used outside the function.` },
        ],
      },
    ],
    sections: [
      {
        heading: "Which argument goes to which parameter",
        body: [
          say`Parameters are in the declaration; arguments are in the call. They are matched by position. The parameter receives the argument's ${term("value")}: in ${code("add(x, y)", "identifier")} with ${code("x", "identifier")} holding 2, ${code("a", "identifier")} would hold 2, not the name ${code("x", "identifier")}.`,
          say`JavaScript doesn't check the number of arguments. In ${code("add(2)", "identifier")}, ${code("b", "identifier")} would be ${code("undefined", "literal")} (and ${code("2 + undefined", "literal")} is ${code("NaN", "literal")}); an extra argument is simply not given to any parameter.`,
        ],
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
          say`The program reaches ${code("let total = add(2, 3);", "keyword")} and calls ${code("add", "identifier")}.`,
          say`${code("a", "identifier")} receives 2 and ${code("b", "identifier")} receives 3.`,
          say`The body sets ${code("result", "identifier")} to 5.`,
          say`${code("return result;", "keyword")} ends this call of ${code("add", "identifier")} and gives 5 back.`,
          say`${code("total", "identifier")} starts at 5.`,
        ],
      },
      { heading: "return or console.log?", body: [say`${code("return", "keyword")} gives a result back to the caller and ends that call of the function. ${code("console.log", "identifier")} displays something. A function can do either, both or neither; logging a value doesn't return it.`] },
      { heading: "Arrow functions", body: [say`${code("const add = (a, b) => a + b;", "keyword")} is a shorter way to write a function value. Not covered here.`] },
    ],
    tryCode: 'function add(a, b) {\n  let result = a + b;\n  return result;\n}\n\nfunction showSum(a, b) {\n  console.log(a + b);\n}\n\nlet total = add(2, 3);\nconsole.log(total);\nlet shown = showSum(4, 5);\nconsole.log(shown);',
  },

  "program-structure": {
    intro: [
      say`Goal: look at a small complete JavaScript program and say what each part is for, where running starts, and in what order its statements would run.`,
      say`Before you start: this lesson uses a ${term("function")} (the Functions lesson: a declaration, a call, ${code("return", "keyword")}) and ${term("statements")} that run in order (the first lesson).`,
      say`ISeeCode runs JavaScript as a plain ${term("script")}: its ${term("top-level")} statements (the ones not inside a function) run from top to bottom, and there is no ${code("main", "identifier")} function. A function declaration only defines a function; a call runs it.`,
    ],
    examples: [
      {
        heading: "The whole program",
        code: 'function add(a, b) {\n  return a + b;\n}\n\nconsole.log("Start");\nconst total = add(2, 3);\nconsole.log(total);',
        caption: say`Two parts: a function declaration, then the top-level statements that do the work. No import or setup line is needed: ${code("console", "identifier")} is provided by the place the code runs.`,
        annotate: [
          { id: "function-add-a-b-return-a-b", at: [0, 38], find: "function add(a, b) {\n  return a + b;\n}", show: "function add(…) { … }", span: "lines", label: "Function declaration", term: "Defines add; doesn't run it", role: "range", theory: say`Declares a function named ${code("add", "identifier")}. Its body runs only when it is called.` },
          { id: "console-log-start-const-total-ad", at: [40, 106], find: 'console.log("Start");\nconst total = add(2, 3);\nconsole.log(total);', show: "console.log(…) … console.log(…)", span: "lines", label: "Top-level statements", term: "Run in order, top to bottom", role: "range", theory: say`Outside any function, so they run when the script runs.` },
          { id: "add-2-3", at: [76, 85], find: "add(2, 3)", span: "text", label: "Call", term: "The only place add's body is run", role: "range", theory: say`Without this call, the function would be defined but never used.` },
        ],
      },
      {
        heading: "Declaring a function doesn't run it",
        code: "function add(a, b) {\n  return a + b;\n}",
        caption: say`This declaration says what ${code("add", "identifier")} does. Writing it runs none of the body; the body runs each time ${code("add", "identifier")} is called.`,
        annotate: [
          { id: "function", at: [0, 8], find: "function", label: "Keyword", term: "Starts a function declaration", theory: say`An ordinary function declaration, the form the Functions lesson uses.` },
          { id: "add", at: [9, 12], find: "add", label: "Function name", term: "Usable anywhere in the script", theory: say`A function declaration is ${term("hoisted")}: the script can call ${code("add", "identifier")} even from a line above this one.` },
          { id: "return", at: [23, 29], find: "return", label: "return", term: "Gives the result back to the caller", theory: say`Ends this call and hands back ${code("a + b", "identifier")}.` },
          { id: "return-a-b", at: [19, 38], find: "{\n  return a + b;\n}", show: "{ … }", span: "lines", label: "Body", term: "Runs only when add is called", role: "range", theory: say`Waits until a call such as ${code("add(2, 3)", "identifier")} supplies values for ${code("a", "identifier")} and ${code("b", "identifier")}.` },
        ],
      },
      {
        heading: "Top-level statements in order, and a call",
        code: 'console.log("Start");\nconst total = add(2, 3);\nconsole.log(total);',
        caption: say`These lines run one after another. The second one calls ${code("add", "identifier")}: JavaScript runs its body, then comes back here with the result.`,
        annotate: [
          { id: "console-log-start", at: [0, 21], find: 'console.log("Start");', span: "lines", label: "Runs 1st", term: "Shows Start", role: "range", theory: say`Output before the call, so it would appear first.` },
          { id: "const-total-add-2-3", at: [22, 46], find: "const total = add(2, 3);", span: "lines", label: "Runs 2nd", term: "Declares total, starting with add's result", role: "range", theory: say`To work out the starting value, ${code("add", "identifier")} is called first.` },
          { id: "add-2-3", at: [36, 45], find: "add(2, 3)", span: "text", label: "Call", term: "Runs add's body with 2 and 3", role: "range", theory: say`The call's value is what ${code("add", "identifier")} returns, 5.` },
          { id: "console-log-total", at: [47, 66], find: "console.log(total);", span: "lines", label: "Runs 3rd", term: "Shows total", role: "range", theory: say`Runs after the call has returned.` },
        ],
      },
    ],
    sections: [
      {
        heading: "How the parts fit together",
        body: [
          say`The function declaration is set up before the top-level statements run, so ${code("add", "identifier")} exists as soon as the script starts; its body still waits for a call. The top-level statements then run in order, and the program visits ${code("add", "identifier")}'s body only at the call.`,
          say`Variables declared with ${code("const", "keyword")} or ${code("let", "keyword")} are different: they can't be used before their line has run.`,
        ],
      },
      {
        heading: "Teaching walkthrough: what the program would do",
        body: [say`A step-by-step description of this example when it runs, kept to what the example needs. It follows from the code; it is not a recorded execution. Use Try it, then Run in the editor, to execute supported code.`],
        steps: [
          say`${term("Source arrangement")}: the script has a function declaration, then three top-level statements.`,
          say`${term("Definition")}: before the statements run, the declaration creates the function ${code("add", "identifier")}. Its body doesn't run.`,
          say`The first top-level statement would show Start.`,
          say`${term("Call")}: ${code("add(2, 3)", "identifier")} runs the body with ${code("a", "identifier")} = 2 and ${code("b", "identifier")} = 3; ${code("return", "keyword")} gives back 5.`,
          say`${term("Return to the caller")}: back at the top level, ${code("total", "identifier")} starts at 5, and the last statement would show 5. Then the script ends.`,
        ],
      },
      { heading: "Where this code runs", body: [
        say`JavaScript can run in a web page or in Node.js, which add their own features. ISeeCode's runner is neither: it runs the code as an ordinary synchronous script in a sandbox, with ${code("console.log", "identifier")} for output. A web page (${code("document", "identifier")}), Node.js features (${code("require", "identifier")}, ${code("process", "identifier")}) and modules (${code("import", "keyword")}, ${code("export", "keyword")}) aren't available there.`,
      ] },
      { heading: "Common mistakes", body: [
        say`${term("Leaving out the brackets")}: ${code("console.log(add);", "identifier")} shows the function itself; it doesn't call ${code("add", "identifier")}.`,
        say`${term("Using a const before its line")}: moving ${code("console.log(total);", "identifier")} above ${code("const total = add(2, 3);", "keyword")} throws a ${code("ReferenceError", "type")}. Unlike the function declaration, ${code("total", "identifier")} can't be used before its line runs.`,
        say`${term("Expecting a page")}: code written for a web page, such as ${code("document.title", "identifier")}, doesn't work in ISeeCode's runner.`,
      ] },
      { heading: "Try it", body: [
        say`${term("Try it")} loads this complete program; then use Run in the editor to execute it. It reads no input. From the code, the expected output is Start and then 5, each on its own line. That is what the code says it should print, not a recorded run.`,
      ] },
    ],
    tryCode: 'function add(a, b) {\n  return a + b;\n}\n\nconsole.log("Start");\nconst total = add(2, 3);\nconsole.log(total);',
  },
};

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
          { id: "total", at: [19, 24], find: "total", term: "Variable name: the name introduced here", theory: say`The name of the new local variable. It is part of the statement, but not part of the expression.` },
          { id: "int-total-price-3", at: [15, 37], find: "int total = price * 3;", show: "int total = … ;", span: "text", label: "Declaration statement", term: "Declares total and gives it a first value", role: "range", theory: say`The whole statement, from ${code("int", "type")} to ${code(";", "delimiter")}: declare ${code("total", "identifier")} and give it a first value.` },
          { id: "price-3", at: [27, 36], find: "price * 3", span: "text", label: "Expression", term: "Initializer expression: its value becomes total's starting value", role: "range", theory: say`Reads ${code("price", "identifier")} and multiplies it by ${code("3", "literal")}. The expression produces a value; the statement stores it.` },
          { id: "semicolon", at: [36, 37], find: ";", label: "Statement terminator", theory: say`Ends the declaration statement. It belongs to the statement, not to the expression.` },
        ],
      },
      {
        heading: "One statement over two lines",
        code: "int price = 4;\nint total = price * 3\n    + 10;",
        caption: say`Line 1 is one ${term("declaration statement")}. Line 2 on its own is not a complete statement: the initializer expression continues with ${code("+ 10", "operator")} on line 3, and the second declaration statement ends at the ${code(";", "delimiter")} there. Physical lines and statements are different things.`,
        annotate: [
          { id: "int", at: [0, 3], find: "int", theory: say`The ${code("int", "type")} type keyword (System.Int32): ${code("price", "identifier")} holds a whole number.` },
          { id: "price", at: [4, 9], find: "price", term: "Variable name: the name introduced here", theory: say`The name of the first variable. It is part of line 1's declaration statement.` },
          { id: "equals", at: [10, 11], find: "=", theory: say`In a declaration, ${code("=", "operator")} introduces the ${term("initializer")}: the value the new variable starts with. Here the initializer is ${code("4", "literal")}.` },
          { id: "4", at: [12, 13], find: "4", level: "more", label: "Integer literal", theory: say`A whole number written directly in the code: the initializer of ${code("price", "identifier")}.` },
          { id: "semicolon", at: [13, 14], find: ";", level: "more", theory: say`Ends the first declaration statement, on line 1.` },
          { id: "int-price-4", at: [0, 14], find: "int price = 4;", span: "text", label: "Declaration statement", term: "A separate statement: it ends with the ; on line 1", role: "range", theory: say`Line 1 holds exactly one complete statement, from ${code("int", "type")} to ${code(";", "delimiter")}. It is separate from the statement on lines 2 and 3.` },
          { id: "int-2", at: [15, 18], find: "int", level: "more", theory: say`The ${code("int", "type")} type keyword again: ${code("total", "identifier")} holds a whole number too.` },
          { id: "total", at: [19, 24], find: "total", term: "Variable name: the name introduced here", theory: say`The name of the second variable. It is part of the statement, but not part of the initializer expression.` },
          { id: "equals-2", at: [25, 26], find: "=", level: "more", theory: say`Introduces the initializer of ${code("total", "identifier")}: everything from ${code("price", "identifier")} on line 2 to ${code("10", "literal")} on line 3.` },
          { id: "price-2", at: [27, 32], find: "price", level: "more", theory: say`Reads the value of the variable declared on line 1.` },
          { id: "times", at: [33, 34], find: "*", theory: say`The multiplication operator: ${code("price * 3", "identifier")} multiplies the value of ${code("price", "identifier")} by ${code("3", "literal")}.` },
          { id: "3", at: [35, 36], find: "3", level: "more", label: "Integer literal", theory: say`A whole number written directly in the code.` },
          { id: "plus", at: [41, 42], find: "+", theory: say`The addition operator, at the start of line 3. The line break before it is only space, so ${code("price * 3", "identifier")} and ${code("+ 10", "operator")} form one expression.` },
          { id: "10", at: [43, 45], find: "10", level: "more", label: "Integer literal", theory: say`A whole number written directly in the code: the last operand of the initializer expression.` },
          { id: "semicolon-2", at: [45, 46], find: ";", theory: say`Here the second declaration statement ends, on line 3. C# looks for the ${code(";", "delimiter")}, not for the end of a line.` },
          { id: "int-total-price-3-10", at: [15, 46], find: "int total = price * 3\n    + 10;", show: "int total = … ;", span: "lines", label: "Declaration statement", term: "One declaration statement written over lines 2 and 3", role: "range", theory: say`From ${code("int", "type")} on line 2 to ${code(";", "delimiter")} on line 3. Splitting a long statement across lines is allowed; the indent on line 3 is only for people reading it.` },
          { id: "price-3-10", at: [27, 45], find: "price * 3\n    + 10", show: "price * 3 + 10", span: "text", label: "Initializer expression", term: "price * 3 + 10, over lines 2 and 3: its value becomes total's starting value", role: "range", theory: say`An arithmetic expression written over two physical lines. It is inside the declaration statement; the ${code("=", "operator")} before it and the ${code(";", "delimiter")} after it belong to the statement, not to the expression.` },
        ],
      },
      {
        heading: "Two statements on one line",
        code: "int x = 3; int y = 2;",
        caption: say`One line, two declaration statements. One statement per line is the usual style, but it is not a rule of C#.`,
        annotate: [
          { id: "int-x-3", at: [0, 10], find: "int x = 3;", span: "text", label: "Statement 1", term: "Declaration statement", role: "range", theory: say`A complete statement that ends with its ${code(";", "delimiter")}.` },
          { id: "semicolon", at: [9, 10], find: ";", label: "Terminator", theory: say`Ends statement 1, not the line.` },
          { id: "int-y-2", at: [11, 21], find: "int y = 2;", span: "text", label: "Statement 2", term: "Declaration statement", role: "range", theory: say`A second, separate statement on the same line.` },
        ],
      },
      {
        heading: "A block groups statements",
        intro: say`${code("if (score > 10)", "keyword")} checks a condition, which must be a ${code("bool", "type")}: the code after it runs only when the condition is true. (The Conditions lesson covers ${code("if", "keyword")}.) Here, ${code("score", "identifier")} and ${code("level", "identifier")} are ${code("int", "type")} variables declared earlier, and what runs is a block.`,
        code: "if (score > 10)\n{\n    level = 2;\n    score = 0;\n}",
        caption: say`Five lines. C# style usually puts each brace on its own line, so here the block (lines 2–5) starts on a different line from the ${code("if", "keyword")} statement (lines 1–5). The block holds two statements, and C# treats the block itself as one statement: the body of the ${code("if", "keyword")}.`,
        annotate: [
          { id: "level-2", at: [22, 32], find: "level = 2;", span: "lines", label: "Statement 1", term: "Expression statement: an assignment", role: "range", theory: say`An assignment expression followed by ${code(";", "delimiter")}. Only some expressions can be statements like this: assignments, method calls, ${code("++", "operator")}/${code("--", "operator")}, ${code("new", "keyword")} and ${code("await", "keyword")}.` },
          { id: "score-0", at: [37, 47], find: "score = 0;", span: "lines", label: "Statement 2", term: "Expression statement: an assignment", role: "range", theory: say`The second statement in the block. Statements in a block run in order.` },
          { id: "level-2-score-0", at: [16, 49], find: "{\n    level = 2;\n    score = 0;\n}", show: "{ … }", span: "lines", label: "Block", term: "Braces around a group of statements", role: "range", theory: say`From ${code("{", "delimiter")} to the matching ${code("}", "delimiter")}. A variable declared inside a block can be used only inside it. No ${code(";", "delimiter")} is needed after ${code("}", "delimiter")}.` },
          { id: "if-score-10-level-2-score-0", at: [0, 49], find: "if (score > 10)\n{\n    level = 2;\n    score = 0;\n}", show: "if (…) { … }", span: "lines", label: "if statement", term: "Selection statement: condition and body", role: "range", theory: say`The whole ${code("if", "keyword")} statement: the condition and its body, the block. It contains the block, which contains the two statements.` },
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
    intro: [
      say`Goal: point at any piece of a short C# statement and say what kind of piece it is and what it does there.`,
      say`Before you start: the first lesson showed that a program is made of ${term("statements")}. Each statement is made of smaller pieces called ${term("tokens")}, the way a sentence is made of words and punctuation marks. Spaces, line breaks and comments separate tokens; they are not tokens themselves.`,
      say`This lesson uses five kinds of token: ${term("keywords")}, ${term("identifiers")}, ${term("literals")}, ${term("operators")} and ${term("punctuation")}. ${code("total", "identifier")} and ${code("price", "identifier")} below are ${term("variables")}: named places that hold values. The Variables lesson explains them in full.`,
    ],
    examples: [
      {
        heading: "Five kinds in one statement",
        code: "int total = price * 2;",
        caption: say`A ${term("declaration statement")} made of seven tokens. Each one belongs to one of the five kinds.`,
        annotate: [
          { id: "int", at: [0, 3], find: "int", label: "Keyword", term: "Keyword naming the type int", theory: say`A ${term("keyword")} is a word reserved by C# with a fixed meaning, so it can't be used as a name. ${code("int", "type")} is the 32-bit whole-number type (another name for ${code("System.Int32", "type")}).` },
          { id: "total", at: [4, 9], find: "total", label: "Identifier", term: "Identifier: the name of the new variable", theory: say`An ${term("identifier")} is a name. The programmer chooses this one; later statements use it to reach the variable.` },
          { id: "equals", at: [10, 11], find: "=", label: "Punctuation", term: "= introduces the initializer", theory: say`In a declaration, ${code("=", "operator")} introduces the ${term("initializer")}: when the declaration runs, the expression after it, ${code("price * 2", "identifier")}, is evaluated and ${code("total", "identifier")} starts with the result. Grammatically this ${code("=", "operator")} is part of the declaration (in the C# specification, the = of a local variable declarator), not the assignment operator, so this lesson lists it as punctuation. In ${code("total = 5;", "identifier")}, written once ${code("total", "identifier")} exists, ${code("=", "operator")} is the assignment operator: an expression that stores 5 in ${code("total", "identifier")}, and its result is the value assigned (the Assignment lesson).` },
          { id: "price", at: [12, 17], find: "price", label: "Identifier", term: "Identifier: names a variable whose value is read", theory: say`Another name, this time of a variable declared earlier. Its value is used in the calculation.` },
          { id: "times", at: [18, 19], find: "*", label: "Operator", term: "Multiplication operator", theory: say`An ${term("operator")} computes a new value from the values around it (its ${term("operands")}). ${code("price * 2", "identifier")} multiplies the value of ${code("price", "identifier")} by 2.` },
          { id: "2", at: [20, 21], find: "2", label: "Literal", term: "Integer literal", theory: say`A ${term("literal")} is a value written directly in the code. It never changes while the program runs.` },
          { id: "semicolon", at: [21, 22], find: ";", label: "Punctuation", term: "Semicolon ending the statement", theory: say`${term("Punctuation")} shapes the code: it separates, groups and ends things. This semicolon ends the declaration statement; C# requires it.` },
        ],
        after: [
          {
            heading: "How the parts work together",
            body: [
              say`Read it left to right: the keyword ${code("int", "type")} starts a declaration and gives the type; the identifier ${code("total", "identifier")} names what is created; ${code("=", "operator")} introduces its starting value; ${code("price * 2", "identifier")} (an identifier, an operator and a literal) is the expression that computes that value; ${code(";", "delimiter")} ends the statement.`,
              say`Keywords and punctuation give a statement its shape. Identifiers and literals supply the things it works with. Operators say what to do with them.`,
            ],
          },
        ],
      },
      {
        heading: "Kinds of literal",
        code: 'double price = 4.5;\nstring name = "Ana";\nbool ready = true;',
        caption: say`Three literals, each of a different type. The keyword in front of each name is the variable's type, chosen to match the value.`,
        annotate: [
          { id: "4-5", at: [15, 18], find: "4.5", label: "Literal", term: "Real literal (type double)", theory: say`A number with a decimal point. The decimal separator is always a point.` },
          { id: "string", at: [20, 26], find: "string", label: "Keyword", term: "Keyword naming the text type", theory: say`In C#, ${code("string", "type")} is a keyword: another name for the class ${code("System.String", "type")}.` },
          { id: "ana", at: [34, 39], find: '"Ana"', label: "Literal", term: "String literal", theory: say`Text in double quotes. The quotes mark where the text starts and ends; they aren't part of it. Single quotes are for one character: ${code("'A'", "literal")} is a ${code("char", "type")} literal.` },
          { id: "true", at: [54, 58], find: "true", label: "Literal and keyword", term: "Boolean literal; true is also a keyword", theory: say`${code("true", "literal")} and ${code("false", "literal")} are the two ${code("bool", "type")} values. They are keywords too, so they can't be used as names.` },
        ],
      },
      {
        heading: "Keyword or library name?",
        code: "if (ready)\n{\n    Console.WriteLine(total);\n}",
        caption: say`${code("if", "keyword")} is part of the C# language. ${code("Console", "type")} is not: it is a class from the ${code("System", "identifier")} namespace in the .NET library. ${code("using System;", "keyword")} at the top of a program lets it write ${code("Console", "type")} instead of ${code("System.Console", "type")}.`,
        annotate: [
          { id: "if", at: [0, 2], find: "if", label: "Keyword", term: "Keyword that starts an if statement", theory: say`Reserved by the language. The Conditions lesson explains ${code("if", "keyword")}.` },
          { id: "open-paren", at: [3, 4], find: "(", label: "Punctuation", term: "Opens the brackets around the condition", theory: say`The ${code("if", "keyword")} statement's syntax requires these brackets. They group; they compute nothing.` },
          { id: "console", at: [17, 24], find: "Console", label: "Identifier", term: "Class name from the library, not a keyword", theory: say`An identifier that names a class. Its job here is to show output.` },
          { id: "dot", at: [24, 25], find: ".", label: "Operator", term: "Member access operator", theory: say`Picks the member ${code("WriteLine", "identifier")} of ${code("Console", "type")}.` },
          { id: "writeline", at: [25, 34], find: "WriteLine", label: "Identifier", term: "Method name", theory: say`The name of the method that writes a line of output.` },
        ],
      },
    ],
    sections: [
      {
        heading: "The five kinds",
        body: [say`A summary of the first figure.`],
        table: {
          caption: say`The five kinds of token in ${code("int total = price * 2;", "type")}`,
          head: [say`Kind`, say`What it does`, say`In the figure`],
          rows: [
            [say`Keyword`, say`A reserved word with a fixed meaning`, say`${code("int", "type")}`],
            [say`Identifier`, say`A name for a variable, method, class or namespace`, say`${code("total", "identifier")}, ${code("price", "identifier")}`],
            [say`Literal`, say`A value written directly in the code`, say`${code("2", "literal")}`],
            [say`Operator`, say`Computes a value from its operands`, say`${code("*", "operator")}`],
            [say`Punctuation`, say`Part of a statement's or declaration's syntax: separates, groups, introduces or ends`, say`${code("=", "operator")}, ${code(";", "delimiter")}`],
          ],
        },
      },
      { heading: "Operator or punctuation?", body: [
        say`The C# specification puts operators and punctuators in one group, because the same symbol can play either part. ${code("=", "operator")} is punctuation in a declaration and the assignment operator in ${code("total = 5;", "identifier")}. Brackets group the condition after ${code("if", "keyword")} and call a method in ${code("Console.WriteLine(total)", "type")}. This lesson's labels are grammatical: “operator” for a symbol that is an operator in an expression, “punctuation” for one that belongs to the syntax of a declaration or statement. A punctuation label doesn't mean nothing happens: the initializer after ${code("=", "operator")} is still evaluated when the declaration runs. An assignment such as ${code("total = 5", "identifier")} is an expression with a result.`,
      ] },
      { heading: "Not everything coloured is a keyword", body: [
        say`The editor colours code by its role, and a colour doesn't always name the kind: ${code("int", "type")} and ${code("Console", "type")} are both coloured as types, yet ${code("int", "type")} is a keyword and ${code("Console", "type")} is an identifier. In C#, ${code("string", "type")}, ${code("int", "type")} and ${code("bool", "type")} are keywords; ${code("Console", "type")} and ${code("System", "identifier")} are names from the library.`,
      ] },
      { heading: "Common mistakes", body: [
        say`${term("A keyword as a name")}: ${code("int class = 3;", "type")} is a compile error, because ${code("class", "keyword")} is reserved. Choose another name, such as ${code("group", "identifier")}. (C# allows ${code("@class", "identifier")} as a name, but it is rarely needed.)`,
        say`${term("Quotes change the kind")}: ${code("total", "identifier")} is an identifier, but ${code('"total"', "literal")} is a string literal, so ${code('Console.WriteLine("total");', "type")} shows the word total, not the value.`,
        say`${term("Capital letters matter")}: C# is case-sensitive. ${code("console.WriteLine(total);", "identifier")} is a compile error (CS0103: the name ${code("console", "identifier")} doesn't exist), because the class is ${code("Console", "type")}.`,
        say`${term("Library names need their namespace")}: without ${code("using System;", "keyword")}, ${code("Console", "type")} alone is the same error, CS0103. Run in ISeeCode adds no ${code("using", "keyword")} directives for you; write ${code("using System;", "keyword")} or ${code("System.Console", "type")}.`,
        say`${term("Name rules")}: a name uses letters, digits and ${code("_", "identifier")}, can't start with a digit (${code("2total", "identifier")} is not a name) and can't be a keyword.`,
      ] },
      { heading: "Try it", body: [
        say`${term("Try it")} loads a complete program that uses all five kinds, with ${code("using System;", "keyword")} at the top; then use Run in the editor to execute it. It reads no input, so Program input can stay empty. From the code, the expected output is Big and then 10, each on its own line. That is what the code says it should print, not a recorded run.`,
      ] },
    ],
    tryCode: 'using System;\n\nint price = 5;\nint total = price * 2;\nbool ready = total > 8;\nif (ready)\n{\n    Console.WriteLine("Big");\n}\nConsole.WriteLine(total);',
  },

  variables: {
    intro: [say`A ${term("variable")} is a named place that stores a value. In C# every variable has a ${term("type")}, fixed when it is declared.`],
    examples: [
      {
        heading: "Creating a variable",
        code: "int age = 45;",
        caption: say`The whole line is a ${term("variable declaration with initialization")}: it creates an ${code("int", "type")} variable named ${code("age", "identifier")} and gives it the starting value ${code("45", "literal")}.`,
        annotate: [
          { id: "int", at: [0, 3], find: "int", theory: say`Why it is here: C# must know the variable's type when it is declared. In C#, ${code("int", "type")} is always a 32-bit whole number (System.Int32), and ${code("age", "identifier")} can only ever hold int values.` },
          { id: "age", at: [4, 7], find: "age", theory: say`Why it is here: the name lets later lines reach this variable. Names use letters, digits and _, can't start with a digit and are case-sensitive; by convention local variables use camelCase.` },
          { id: "equals", at: [8, 9], find: "=", term: "The = token introduces the initializer in this declaration", theory: say`Why it is here: it separates the new variable's name from its starting value. “Initializer” is a short teaching label for this role of ${code("=", "operator")}; the initializer itself is ${code("45", "literal")}. The variable is created and given its first value in one step.` },
          { id: "45", at: [10, 12], find: "45", term: "Integer literal; here also the whole initializer expression", theory: say`Why it is here: it supplies the starting value. A ${term("literal")} is a value written directly in the code; here it is also the whole initializer expression.` },
          { id: "semicolon", at: [12, 13], find: ";", theory: say`Why it is here: C# requires ${code(";", "delimiter")} at the end of this statement. It ends the statement, not the line.` },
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
          { id: "age", at: [14, 17], find: "age", theory: say`Refers to the variable declared on line 1. Without a type in front, this line uses it instead of declaring a new one.` },
          { id: "equals", at: [18, 19], find: "=", theory: say`Here ${code("=", "operator")} is the ${term("assignment operator")}: it replaces the variable's current value with the value on the right.` },
          { id: "46", at: [20, 22], find: "46", theory: say`The new value, an integer literal. It fits, because ${code("age", "identifier")} is an ${code("int", "type")}.` },
          { id: "semicolon", at: [22, 23], find: ";", theory: say`Ends the assignment statement.` },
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
    intro: [
      say`Goal: read an assignment and say which variable receives a value, what the value is, and what happened to the old one.`,
      say`Before you start: a ${term("variable")} is a named place that holds a value of one type (the Variables lesson), and an ${term("expression")} is code that is evaluated to a value, such as ${code("count + 1", "identifier")} (the first lesson).`,
      say`Declaring a variable with its type and giving it a first value is ${term("initialization")}. Once the variable exists, ${term("assignment")} replaces its value: ${code("age = 46;", "identifier")} creates nothing new.`,
    ],
    examples: [
      {
        heading: "Creating the variable",
        code: "int age = 45;",
        caption: say`A ${term("declaration with initialization")}: ${code("age", "identifier")} is created and starts at 45. This ${code("=", "operator")} is part of the declaration, not the assignment operator.`,
        annotate: [
          { id: "int", at: [0, 3], find: "int", theory: say`The type: ${code("age", "identifier")} holds whole numbers.` },
          { id: "age", at: [4, 7], find: "age", label: "New variable", term: "Declared here", theory: say`The type in front makes this line create the variable.` },
          { id: "equals", at: [8, 9], find: "=", term: "Introduces the initializer", theory: say`Separates the new name from its first value.` },
          { id: "45", at: [10, 12], find: "45", label: "First value", term: "Integer literal; the initializer", theory: say`Evaluated when the declaration runs; ${code("age", "identifier")} starts with this value.` },
        ],
      },
      {
        heading: "Assigning a new value later",
        code: "int age = 45;\nage = 46;",
        caption: say`Line 2 has no type in front, so it uses the variable that already exists. The value 46 replaces 45.`,
        annotate: [
          { id: "age", at: [14, 17], find: "age", label: "Target", term: "The existing variable that receives the value", theory: say`The left side must be something that can be assigned, such as a variable. It was declared on line 1.` },
          { id: "equals", at: [18, 19], find: "=", term: "Assignment operator", theory: say`Stores the value of the right side in the variable on the left, replacing what was there.` },
          { id: "46", at: [20, 22], find: "46", label: "New value", term: "The right-hand expression, here a literal", theory: say`Its type must be the variable's type or convert to it automatically: 46 is an ${code("int", "type")}, like ${code("age", "identifier")}.` },
          { id: "age-46", at: [14, 23], find: "age = 46;", span: "lines", label: "Statement", term: "Assignment used as a statement", role: "range", theory: say`An assignment expression followed by ${code(";", "delimiter")}: an ${term("expression statement")}.` },
        ],
      },
      {
        heading: "Using the old value",
        code: "int count = 1;\ncount = count + 1;",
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
        code: "age = 46;\nbool same = age == 46;",
        caption: say`One ${code("=", "operator")} stores a value; two, ${code("==", "operator")}, compare two values and give ${code("true", "literal")} or ${code("false", "literal")}. Line 2 also shows the initializer of the new variable ${code("same", "identifier")}.`,
        annotate: [
          { id: "equals", at: [4, 5], find: "=", label: "Assignment", term: "Stores 46 in age", theory: say`Changes ${code("age", "identifier")}.` },
          { id: "equals-2", at: [20, 21], find: "=", term: "Introduces the initializer of same", theory: say`${code("same", "identifier")} starts with the comparison's result.` },
          { id: "equal-to", at: [26, 28], find: "==", term: "Equality comparison", theory: say`Asks whether the two values are equal. It changes nothing.` },
          { id: "age-46", at: [22, 31], find: "age == 46", span: "text", label: "Comparison", term: "An expression with a bool result: here true", role: "range", theory: say`Reads ${code("age", "identifier")} (46) and compares it with 46.` },
        ],
      },
      {
        heading: "A shorter way: compound assignment",
        code: "count += 2;",
        caption: say`${code("+=", "operator")} adds to the current value. For a number variable like ${code("count", "identifier")}, ${code("count += 2;", "identifier")} does the same as ${code("count = count + 2;", "identifier")}, except that ${code("count", "identifier")} itself is evaluated only once.`,
        annotate: [
          { id: "count", at: [0, 5], find: "count", label: "Target", term: "Read and then changed", theory: say`Its current value is used and then replaced.` },
          { id: "plus-equals", at: [6, 8], find: "+=", term: "Compound assignment: add, then assign", theory: say`There are matching forms for other operators, such as ${code("-=", "operator")} and ${code("*=", "operator")}.` },
          { id: "2", at: [9, 10], find: "2", label: "Amount", term: "The right-hand expression", theory: say`The value added to ${code("count", "identifier")}.` },
        ],
      },
    ],
    sections: [
      {
        heading: "How the parts work together",
        body: [
          say`An assignment has a ${term("target")} on the left, the ${code("=", "operator")} operator, and an expression on the right. In these simple examples, the right side is evaluated first; then its value is stored in the target, and the old value is gone.`,
          say`An assignment is itself an expression, and its result is the value assigned. That is why ${code("a = b = 0;", "identifier")} sets both. ${code("if (score = 8)", "keyword")} is still a compile error in C#, because the result is an ${code("int", "type")} and a condition must be a ${code("bool", "type")} (the Conditions lesson). Beginner code normally writes an assignment as a statement on its own.`,
        ],
      },
      {
        heading: "Teaching walkthrough: what the code would do",
        body: [say`A step-by-step description of the figures when the program runs. It follows from the code; it is not a recorded execution. Use Try it, then Run in the editor, to execute supported code.`],
        steps: [
          say`${code("int age = 45;", "type")} creates ${code("age", "identifier")} with the value 45.`,
          say`${code("age = 46;", "identifier")}: the right side is 46; it is stored in ${code("age", "identifier")}, replacing 45.`,
          say`${code("int count = 1;", "type")} creates ${code("count", "identifier")} with the value 1.`,
          say`${code("count = count + 1;", "identifier")}: the right side, 1 + 1, gives 2; then 2 is stored in ${code("count", "identifier")}.`,
          say`${code("count += 2;", "identifier")} adds 2 to the current value, so ${code("count", "identifier")} becomes 4.`,
        ],
      },
      { heading: "Initialization, assignment and types", body: [
        say`With a type in front (${code("int age = 45;", "type")}) the line declares a new variable and initializes it. Without one (${code("age = 46;", "identifier")}) it assigns to a variable that must already exist and be in ${term("scope")}.`,
        say`The value's type must be the variable's type or convert to it automatically. ${code('age = "old";', "identifier")} is a compile error (CS0029), and so is ${code("age = 46.7;", "identifier")} (CS0266): a ${code("double", "type")} doesn't convert to an ${code("int", "type")} without an explicit cast, because it could lose the fraction.`,
        say`A local variable declared without a value, such as ${code("int age;", "type")}, can't be read until it has been assigned: ${code("Console.WriteLine(age);", "type")} straight after it is a compile error (CS0165, use of unassigned local variable). After ${code("age = 45;", "identifier")} it can be read.`,
      ] },
      { heading: "Common mistakes", body: [
        say`${term("= instead of ==")}: ${code("if (age = 46)", "keyword")} is a compile error in C#, because the condition isn't a ${code("bool", "type")}. Write ${code("age == 46", "identifier")} to compare.`,
        say`${term("Declaring again")}: a second ${code("int age = 46;", "type")} in the same scope is an error, because it tries to create a second ${code("age", "identifier")}. To change the value, leave out the type.`,
        say`${term("The wrong way round")}: ${code("46 = age;", "literal")} is an error (CS0131): the left side must be a variable, property or indexer.`,
        say`${term("Expecting other variables to follow")}: after ${code("int total = count * 2;", "type")}, a later ${code("count = 10;", "identifier")} doesn't change ${code("total", "identifier")}. The initializer was evaluated once, when that line ran.`,
      ] },
      { heading: "Try it", body: [
        say`${term("Try it")} loads a complete program with these statements, with ${code("using System;", "keyword")} at the top; then use Run in the editor to execute it. It reads no input, so Program input can stay empty. From the code, the expected output is 46, then 4, then age is 46, each on its own line. That is what the code says it should print, not a recorded run.`,
      ] },
    ],
    tryCode: 'using System;\n\nint age = 45;\nage = 46;\nint count = 1;\ncount = count + 1;\ncount += 2;\nConsole.WriteLine(age);\nConsole.WriteLine(count);\nif (age == 46)\n{\n    Console.WriteLine("age is 46");\n}',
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
          { id: "age", at: [27, 30], find: "age", label: "Left operand", term: "The first value being compared", theory: say`Reads the current value of ${code("age", "identifier")}.` },
          { id: "age-18", at: [27, 36], find: "age >= 18", span: "text", label: "Comparison", term: "Comparison expression: a bool", role: "range", theory: say`Its value is ${code("true", "literal")} if ${code("age", "identifier")} is at least 18, otherwise ${code("false", "literal")}.` },
          { id: "at-least", at: [31, 33], find: ">=", label: "Comparison operator", term: "Greater than or equal to", theory: say`The others are ${code("==", "operator")} equal, ${code("!=", "operator")} not equal, ${code("<", "operator")}, ${code(">", "operator")} and ${code("<=", "operator")}.` },
          { id: "18", at: [34, 36], find: "18", label: "Right operand", term: "The second value being compared", theory: say`An ${code("int", "type")} literal, compared with ${code("age", "identifier")}.` },
        ],
      },
      {
        heading: "The first line of an if statement",
        code: "if (age >= 18)",
        caption: say`Only the first line is shown here; the next figure shows the whole statement. The condition goes in parentheses after ${code("if", "keyword")}, and the block usually starts on the next line.`,
        annotate: [
          { id: "if", at: [0, 2], find: "if", label: "Keyword", term: "Starts an if statement", theory: say`Tells C# that a choice follows.` },
          { id: "open-paren", at: [3, 4], find: "(", label: "Parenthesis", term: "Opens the condition", theory: say`C# requires parentheses around an ${code("if", "keyword")} condition.` },
          { id: "age-18", at: [4, 13], find: "age >= 18", span: "text", label: "Condition", term: "A bool that decides which branch runs", role: "range", theory: say`Here the condition is the comparison from the previous figure.` },
          { id: "close-paren", at: [13, 14], find: ")", label: "Parenthesis", term: "Closes the condition", theory: say`The condition ends here.` },
        ],
      },
      {
        heading: "Two branches: if and else",
        code: "if (age >= 18)\n{\n    price = 10;\n}\nelse\n{\n    price = 5;\n}",
        caption: say`A ticket costs 10 for adults and 5 otherwise (${code("price", "identifier")} is an ${code("int", "type")} declared earlier). With ${code("age", "identifier")} set to 20, the condition would be ${code("true", "literal")}, so ${code("price", "identifier")} would become 10 and the ${code("else", "keyword")} block would be skipped. (This figure explains what the code would do; it is not a recorded execution. Use Try it, then Run in the editor, to execute supported code.)`,
        annotate: [
          { id: "price-10", at: [15, 34], find: "{\n    price = 10;\n}", show: "{ … }", span: "lines", label: "Branch if true", term: "Runs only when the condition is true", role: "range", theory: say`The block after the condition.` },
          { id: "else", at: [35, 39], find: "else", label: "Keyword", term: "Starts the else branch", theory: say`${code("else", "keyword")} has no condition of its own.` },
          { id: "else-price-5", at: [35, 58], find: "else\n{\n    price = 5;\n}", show: "else { … }", span: "lines", label: "else branch", term: "Runs only when the condition is false", role: "range", theory: say`Optional. Without it, nothing extra happens when the condition is ${code("false", "literal")}.` },
          { id: "if-age-18-price-10-else-price-5", at: [0, 58], find: "if (age >= 18)\n{\n    price = 10;\n}\nelse\n{\n    price = 5;\n}", show: "if (…) { … } else { … }", span: "lines", label: "if statement", term: "Condition plus both branches", role: "range", theory: say`The whole statement. Exactly one of its two branches runs each time it is reached.` },
        ],
      },
      {
        heading: "= assigns, == compares",
        code: "int score = 7;\nbool same = score == 7;\nscore = 8;",
        caption: say`Line 2 asks a question: is ${code("score", "identifier")} equal to 7? Line 3 stores 8 in ${code("score", "identifier")}.`,
        annotate: [
          { id: "equals", at: [45, 46], find: "=", label: "Assignment", term: "Stores a new value", theory: say`One equals sign: changes ${code("score", "identifier")} to 8.` },
          { id: "score-7", at: [27, 37], find: "score == 7", span: "text", label: "Comparison", term: "Equality test: a bool", role: "range", theory: say`Leaves ${code("score", "identifier")} unchanged.` },
          { id: "equal-to", at: [33, 35], find: "==", label: "Equality operator", term: "Is equal to", theory: say`Two equals signs: compares.` },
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
          { id: "console-write-1", at: [0, 17], find: "Console.Write(1);", span: "lines", label: "Time 1", term: "The action, with 1", role: "range", theory: say`Writes 1 when the program runs.` },
          { id: "console-write-2", at: [18, 35], find: "Console.Write(2);", span: "lines", label: "Time 2", term: "The same action, with 2", role: "range", theory: say`Only the number changes.` },
          { id: "console-write-3", at: [36, 53], find: "Console.Write(3);", span: "lines", label: "Time 3", term: "The same action, with 3", role: "range", theory: say`A loop can do this with one copy of the action and a variable that counts.` },
        ],
      },
      {
        heading: "The parts of a while loop",
        code: "int count = 1;\nwhile (count <= 3)\n{\n    Console.Write(count);\n    count = count + 1;\n}",
        caption: say`The same three actions as a ${code("while", "keyword")} loop: ${code("count", "identifier")} goes 1, 2, 3, and the loop stops once it reaches 4.`,
        annotate: [
          { id: "while", at: [15, 20], find: "while", label: "Keyword", term: "Starts a while loop", theory: say`Repeats while the condition is ${code("true", "literal")}.` },
          { id: "int-count-1", at: [0, 14], find: "int count = 1;", span: "lines", label: "Starting value", term: "Declared before the loop", role: "range", theory: say`The counter starts at 1. It is declared before the loop so the condition can use it.` },
          { id: "count-3", at: [22, 32], find: "count <= 3", span: "lines", label: "Condition", term: "A bool, checked before every iteration", role: "range", theory: say`Checked before the body each time, including the first. It must be a ${code("bool", "type")}: ${code("while (count)", "keyword")} with an ${code("int", "type")} is an error in C#.` },
          { id: "count-count-1", at: [66, 84], find: "count = count + 1;", span: "lines", label: "Update", term: "Moves towards the stopping point", role: "range", theory: say`Without this line the condition would stay ${code("true", "literal")}, and the loop could keep going indefinitely, since nothing else in it ends it.` },
          { id: "console-write-count-count-count", at: [34, 86], find: "{\n    Console.Write(count);\n    count = count + 1;\n}", show: "{ … }", span: "lines", label: "Body", term: "The statements that repeat", role: "range", theory: say`Everything between the braces runs once per iteration, in order.` },
        ],
      },
      {
        heading: "Inside the loop or after it?",
        code: 'while (count <= 3)\n{\n    Console.Write(count);\n    count = count + 1;\n}\nConsole.Write("Done");',
        caption: say`The braces decide what repeats. The last line is after the closing ${code("}", "delimiter")}, so it is not part of the loop: it would run once, after the loop has finished (if the program gets that far).`,
        annotate: [
          { id: "console-write-count", at: [25, 46], find: "Console.Write(count);", span: "lines", label: "In the body", term: "Repeats", role: "range", theory: say`Inside the braces: runs on every iteration.` },
          { id: "count-count-1", at: [51, 69], find: "count = count + 1;", span: "lines", label: "In the body", term: "Repeats", role: "range", theory: say`Also inside: the update happens every iteration.` },
          { id: "console-write-done", at: [72, 94], find: 'Console.Write("Done");', span: "lines", label: "After the loop", term: "Runs once, if the loop ends", role: "range", theory: say`After the ${code("}", "delimiter")}: not repeated.` },
        ],
      },
      {
        heading: "A counting for loop",
        code: "for (int i = 1; i <= 3; i++)",
        caption: say`Only the first line is shown. A ${code("for", "keyword")} loop puts the starting value, condition and update of a counting loop together in its header; the body follows in braces on the next lines.`,
        annotate: [
          { id: "for", at: [0, 3], find: "for", label: "Keyword", term: "Starts a for loop", theory: say`Used when the loop counts.` },
          { id: "int-i-1", at: [5, 14], find: "int i = 1", span: "text", label: "Initialization", term: "Runs once, before the first check", role: "range", theory: say`Creates the counter ${code("i", "identifier")}. It exists only inside the loop.` },
          { id: "i-3", at: [16, 22], find: "i <= 3", span: "text", label: "Condition", term: "A bool, checked before every iteration", role: "range", theory: say`The body runs while this is ${code("true", "literal")}.` },
          { id: "i", at: [24, 27], find: "i++", span: "text", label: "Update", term: "Runs after every iteration", role: "range", theory: say`Adds 1 to ${code("i", "identifier")}, then the condition is checked again.` },
        ],
      },
    ],
    sections: [
      {
        heading: "Teaching walkthrough: what the while loop would do",
        body: [say`A step-by-step description of the second figure when the program runs. It follows from the code; it is not a recorded execution. Use Try it, then Run in the editor, to execute supported code.`],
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
        say`${term("No update")}: if nothing in the body changes ${code("count", "identifier")}, the condition stays ${code("true", "literal")}, so the loop keeps going until something else ends it, such as a ${code("break", "keyword")} or the program being stopped. That is an ${term("infinite loop")}. Some programs loop forever on purpose, but here it would be a mistake.`,
        say`${term("Off by one")}: ${code("count < 3", "identifier")} instead of ${code("count <= 3", "identifier")} stops after 2, one iteration too early.`,
        say`${term("False from the start")}: with ${code("int count = 5;", "type")} the condition is already ${code("false", "literal")}, so the body runs zero times. That isn't an error.`,
        say`${term("Outside the braces")}: if ${code("count = count + 1;", "identifier")} were moved after the ${code("}", "delimiter")}, it would no longer repeat, and nothing inside the loop would bring the condition to false.`,
      ] },
      { heading: "foreach", body: [say`${code("foreach (int n in nums)", "keyword")} visits every item of an array or list.`] },
    ],
    tryCode: 'using System;\n\nint count = 1;\nwhile (count <= 3)\n{\n    Console.Write(count);\n    count = count + 1;\n}\nConsole.WriteLine("Done");\nfor (int i = 1; i <= 3; i++)\n{\n    Console.Write(i);\n}',
  },

  functions: {
    title: "Methods: parameters, arguments and return",
    short: "Methods",
    intro: [
      say`In C#, a named piece of work that belongs to a class is a ${term("method")}. Here the work is adding two numbers, and the method is called ${code("Add", "identifier")}.`,
      say`There are two separate steps. The ${term("method declaration")} says what ${code("Add", "identifier")} does; writing it doesn't run its body. A ${term("call")}, such as ${code("Add(2, 3)", "identifier")}, asks for the work to be done: only then does the body run, with the values the call supplies. The method can ${term("return")} a result to the code that called it.`,
    ],
    examples: [
      {
        heading: "The declaration's first line",
        code: "static int Add(int a, int b)",
        caption: say`The header of the method declaration: what the method gives back, its name and the ${term("parameters")} it expects. The body follows on the next lines (next figure).`,
        annotate: [
          { id: "static", at: [0, 6], find: "static", label: "Modifier", term: "Belongs to the class itself", theory: say`A ${code("static", "keyword")} method can be called without creating an object first, which is why the static ${code("Main", "identifier")} method can call it directly.` },
          { id: "int", at: [7, 10], find: "int", label: "Return type", term: "The type of value Add gives back", theory: say`${code("Add", "identifier")} returns an ${code("int", "type")}.` },
          { id: "add", at: [11, 14], find: "Add", label: "Method name", term: "The name used to call it", theory: say`C# method names usually start with a capital letter.` },
          { id: "int-a", at: [15, 20], find: "int a", span: "text", label: "Parameter 1", term: "Typed parameter: receives the first value", role: "range", theory: say`A ${term("parameter")} is a variable that belongs to the method. ${code("a", "identifier")} receives the first value given in each call.` },
          { id: "int-b", at: [22, 27], find: "int b", span: "text", label: "Parameter 2", term: "Typed parameter: receives the second value", role: "range", theory: say`${code("b", "identifier")} receives the second value.` },
        ],
      },
      {
        heading: "The body and return",
        code: "static int Add(int a, int b)\n{\n    int result = a + b;\n    return result;\n}",
        caption: say`The body adds the two parameters and returns the result. Declaring ${code("Add", "identifier")} like this runs none of it: the body runs each time ${code("Add", "identifier")} is called.`,
        annotate: [
          { id: "return", at: [59, 65], find: "return", label: "return", term: "Gives a value back and ends the call", theory: say`${code("return", "keyword")} hands the value after it back to the caller, and the method stops there.` },
          { id: "result", at: [66, 72], find: "result", label: "Returned value", term: "The value given back", theory: say`Its type must fit the return type, ${code("int", "type")}.` },
          { id: "int-result-a-b-return-result", at: [29, 75], find: "{\n    int result = a + b;\n    return result;\n}", show: "{ … }", span: "lines", label: "Body", term: "What the method does", role: "range", theory: say`Runs from top to bottom each time the method is called.` },
        ],
      },
      {
        heading: "Calling the method",
        code: "int total = Add(2, 3);",
        caption: say`This line, inside ${code("Main", "identifier")}, ${term("calls")} ${code("Add", "identifier")}. The values in the brackets are the ${term("arguments")}. The call's value is whatever ${code("Add", "identifier")} returns, which becomes the starting value of ${code("total", "identifier")}.`,
        annotate: [
          { id: "total", at: [4, 9], find: "total", label: "Uses the result", term: "Initialized with the returned value", theory: say`${code("total", "identifier")} gets whatever ${code("Add", "identifier")} returns.` },
          { id: "add", at: [12, 15], find: "Add", label: "Method name", term: "Which method to call", theory: say`The same name as in the declaration.` },
          { id: "2", at: [16, 17], find: "2", label: "Argument 1", term: "First value supplied by the call", theory: say`Goes to the first parameter, ${code("a", "identifier")}.` },
          { id: "3", at: [19, 20], find: "3", label: "Argument 2", term: "Second value supplied by the call", theory: say`Goes to the second parameter, ${code("b", "identifier")}.` },
          { id: "add-2-3", at: [12, 21], find: "Add(2, 3)", span: "lines", label: "Call", term: "Runs Add with these arguments", role: "range", theory: say`An expression: its value is what ${code("Add", "identifier")} returns.` },
        ],
      },
      {
        heading: "Showing is not returning",
        code: "static void ShowSum(int a, int b)\n{\n    Console.WriteLine(a + b);\n}\nShowSum(2, 3);",
        caption: say`${code("ShowSum", "identifier")} writes the sum but gives nothing back: its return type is ${code("void", "type")}, meaning “returns no value”. That is not the same as returning ${code("null", "literal")}: there is no value at all, so ${code("int x = ShowSum(2, 3);", "type")} would be an error.`,
        annotate: [
          { id: "showsum-2-3", at: [68, 81], find: "ShowSum(2, 3)", span: "text", label: "Call", term: "Runs ShowSum; no value comes back", role: "range", theory: say`Used as a statement on its own, because a ${code("void", "type")} method has no result to use.` },
          { id: "console-writeline-a-b", at: [40, 65], find: "Console.WriteLine(a + b);", span: "lines", label: "Displays", term: "Output, not a returned value", role: "range", theory: say`Writing a value to the console doesn't hand it back to the caller.` },
          { id: "console-writeline-a-b-2", at: [34, 67], find: "{\n    Console.WriteLine(a + b);\n}", show: "{ … }", span: "lines", label: "Body", term: "No return statement", role: "range", theory: say`A ${code("void", "type")} method can end at its closing brace.` },
        ],
      },
      {
        heading: "Local names",
        code: "static int Add(int a, int b)\n{\n    int result = a + b;\n    return result;\n}",
        caption: say`${code("a", "identifier")}, ${code("b", "identifier")} and ${code("result", "identifier")} are ${term("local")}: they exist only inside ${code("Add", "identifier")}. Writing ${code("Console.WriteLine(result);", "identifier")} in ${code("Main", "identifier")} would be an error, because ${code("Main", "identifier")} has no ${code("result", "identifier")}.`,
        annotate: [
          { id: "int-result-a-b", at: [35, 54], find: "int result = a + b;", span: "lines", label: "Local variable", term: "Declared inside the method", role: "range", theory: say`Created during each call and gone when the call ends.` },
          { id: "return-result", at: [59, 73], find: "return result;", span: "lines", label: "Used inside", term: "Still inside the body", role: "range", theory: say`To get the value out, the method returns it.` },
          { id: "int-result-a-b-return-result", at: [29, 75], find: "{\n    int result = a + b;\n    return result;\n}", show: "{ … }", span: "lines", label: "Scope", term: "Where a, b and result exist", role: "range", theory: say`The parameters belong here too: ${code("a", "identifier")} and ${code("b", "identifier")} can't be used outside the method.` },
        ],
      },
    ],
    sections: [
      {
        heading: "Which argument goes to which parameter",
        body: [say`Parameters are in the declaration; arguments are in the call. They are matched by position. The parameter receives the argument's ${term("value")}: in ${code("Add(x, y)", "identifier")} with ${code("x", "identifier")} holding 2, ${code("a", "identifier")} would receive 2, not the name ${code("x", "identifier")}.`],
        table: {
          caption: say`Matching for the call ${code("Add(2, 3)", "identifier")}`,
          head: [say`Order`, say`Parameter`, say`Argument`],
          rows: [
            [say`1st`, say`${code("int a", "type")}`, say`${code("2", "literal")}`],
            [say`2nd`, say`${code("int b", "type")}`, say`${code("3", "literal")}`],
          ],
        },
      },
      {
        heading: "Teaching walkthrough: what the call would do",
        body: [say`An explanation of what the example would do when the program runs; it is not a recorded execution. Use Try it, then Run in the editor, to execute supported code.`],
        steps: [
          say`${code("Main", "identifier")} reaches ${code("int total = Add(2, 3);", "type")} and calls ${code("Add", "identifier")}.`,
          say`${code("a", "identifier")} receives 2 and ${code("b", "identifier")} receives 3.`,
          say`The body sets ${code("result", "identifier")} to 5.`,
          say`${code("return result;", "keyword")} ends this call of ${code("Add", "identifier")} and gives 5 back.`,
          say`Back in ${code("Main", "identifier")}, ${code("total", "identifier")} starts at 5.`,
        ],
      },
      { heading: "return or Console.WriteLine?", body: [say`${code("return", "keyword")} gives a result back to the caller and ends that call of the method. ${code("Console.WriteLine", "identifier")} displays something. A method can do either, both or neither; writing a value doesn't return it.`] },
      { heading: "Where the methods live", body: [say`In the complete example, ${code("Add", "identifier")}, ${code("ShowSum", "identifier")} and ${code("Main", "identifier")} are all inside ${code("class Program", "keyword")}. ${code("Main", "identifier")} is where the program starts.`] },
    ],
    tryCode: 'using System;\n\nclass Program\n{\n    static int Add(int a, int b)\n    {\n        int result = a + b;\n        return result;\n    }\n\n    static void ShowSum(int a, int b)\n    {\n        Console.WriteLine(a + b);\n    }\n\n    static void Main()\n    {\n        int total = Add(2, 3);\n        Console.WriteLine(total);\n        ShowSum(4, 5);\n    }\n}',
  },

  "program-structure": {
    intro: [
      say`Goal: look at a small complete C# program and say what each part is for, where the program starts, and in what order its statements would run.`,
      say`Before you start: this lesson uses a ${term("method")} (the Methods lesson: a declaration, a call, ${code("return", "keyword")}) and ${term("statements")} that run in order (the first lesson).`,
      say`The classic layout puts the program's methods inside a ${term("class")}. One method, ${code("Main", "identifier")}, is the ${term("entry point")}: when the program starts, the runtime calls it. C# also allows a shorter form with ${term("top-level statements")} and no ${code("Main", "identifier")} written out (the last figure).`,
    ],
    examples: [
      {
        heading: "The whole program",
        code: 'using System;\n\nclass Program\n{\n    static int Add(int a, int b)\n    {\n        return a + b;\n    }\n\n    static void Main()\n    {\n        Console.WriteLine("Start");\n        int total = Add(2, 3);\n        Console.WriteLine(total);\n    }\n}',
        caption: say`A ${code("using", "keyword")} directive, then a class that contains two methods: a helper, ${code("Add", "identifier")}, and the entry point, ${code("Main", "identifier")}. The next figures look at each part on its own.`,
        annotate: [
          { id: "using-system", at: [0, 13], find: "using System;", span: "lines", label: "Namespace", term: "Lets the file write Console", role: "range", theory: say`Without it, the program would have to write ${code("System.Console", "type")}. Run in ISeeCode adds no ${code("using", "keyword")} directives for you.` },
          { id: "class-program-static-int-add-int", at: [15, 236], find: 'class Program\n{\n    static int Add(int a, int b)\n    {\n        return a + b;\n    }\n\n    static void Main()\n    {\n        Console.WriteLine("Start");\n        int total = Add(2, 3);\n        Console.WriteLine(total);\n    }\n}', show: "class Program { … }", span: "lines", label: "Class", term: "The container for the methods", role: "range", theory: say`In this layout every method belongs to a class. The name ${code("Program", "type")} is a convention, not a rule.` },
          { id: "static-int-add-int-a-int-b-retur", at: [35, 97], find: "static int Add(int a, int b)\n    {\n        return a + b;\n    }", show: "static int Add(…) { … }", span: "lines", label: "Method", term: "Defines Add; doesn't run it", role: "range", theory: say`A helper method. Its body runs only when something calls it.` },
          { id: "static-void-main-console-writeli", at: [103, 234], find: 'static void Main()\n    {\n        Console.WriteLine("Start");\n        int total = Add(2, 3);\n        Console.WriteLine(total);\n    }', show: "static void Main() { … }", span: "lines", label: "Entry point", term: "Main: the program starts here", role: "range", theory: say`The runtime calls ${code("Main", "identifier")} when the program starts, and the program ends when ${code("Main", "identifier")} returns.` },
        ],
      },
      {
        heading: "using, class and static",
        code: "using System;\n\nclass Program\n{\n    static void Main()",
        caption: say`The top of the program, as far as ${code("Main", "identifier")}'s header. Each of these words is needed for this layout.`,
        annotate: [
          { id: "using", at: [0, 5], find: "using", label: "Directive", term: "Brings a namespace's names into the file", theory: say`${code("System", "identifier")} contains ${code("Console", "type")}.` },
          { id: "class", at: [15, 20], find: "class", label: "Keyword", term: "Declares a class", theory: say`A ${term("class")} groups methods (and, later, data). Here it simply holds the program's two methods.` },
          { id: "program", at: [21, 28], find: "Program", label: "Class name", term: "Chosen by the programmer", theory: say`Any valid name works; ${code("Program", "type")} is the usual choice.` },
          { id: "static", at: [35, 41], find: "static", label: "Modifier", term: "Belongs to the class itself", theory: say`A ${code("static", "keyword")} method can be called without first creating a ${code("Program", "type")} object. ${code("Main", "identifier")} must be static so the runtime can call it, and ${code("Add", "identifier")} is static so ${code("Main", "identifier")} can call it directly.` },
          { id: "main", at: [47, 51], find: "Main", label: "Entry point", term: "The method the runtime calls first", theory: say`Its name must be exactly ${code("Main", "identifier")}, with a capital M.` },
        ],
      },
      {
        heading: "Defining a method doesn't run it",
        code: "static int Add(int a, int b)\n{\n    return a + b;\n}",
        caption: say`This declaration says what ${code("Add", "identifier")} does. When the program starts, nothing here runs; the body runs each time ${code("Add", "identifier")} is called.`,
        annotate: [
          { id: "static-int-add-int-a-int-b", at: [0, 28], find: "static int Add(int a, int b)", span: "text", label: "Header", term: "Modifier, return type, name and parameters", role: "range", theory: say`The Methods lesson explains each part.` },
          { id: "return", at: [35, 41], find: "return", label: "return", term: "Gives the result back to the caller", theory: say`Ends this call of ${code("Add", "identifier")} and hands back ${code("a + b", "identifier")}.` },
          { id: "return-a-b", at: [29, 50], find: "{\n    return a + b;\n}", show: "{ … }", span: "lines", label: "Body", term: "Runs only when Add is called", role: "range", theory: say`Waits until a call such as ${code("Add(2, 3)", "identifier")} supplies values for ${code("a", "identifier")} and ${code("b", "identifier")}.` },
        ],
      },
      {
        heading: "Inside Main: statements in order and a call",
        code: 'static void Main()\n{\n    Console.WriteLine("Start");\n    int total = Add(2, 3);\n    Console.WriteLine(total);\n}',
        caption: say`The statements in ${code("Main", "identifier")} run one after another. The second one calls ${code("Add", "identifier")}: the program runs ${code("Add", "identifier")}'s body, then comes back here with the result.`,
        annotate: [
          { id: "console-writeline-start", at: [25, 52], find: 'Console.WriteLine("Start");', span: "lines", label: "Runs 1st", term: "Shows Start", role: "range", theory: say`Output before the call, so it would appear first.` },
          { id: "int-total-add-2-3", at: [57, 79], find: "int total = Add(2, 3);", span: "lines", label: "Runs 2nd", term: "Declares total, starting with Add's result", role: "range", theory: say`To work out the starting value, the program calls ${code("Add", "identifier")} first.` },
          { id: "add-2-3", at: [69, 78], find: "Add(2, 3)", span: "text", label: "Call", term: "Runs Add's body with 2 and 3", role: "range", theory: say`The call's value is what ${code("Add", "identifier")} returns, 5.` },
          { id: "console-writeline-total", at: [84, 109], find: "Console.WriteLine(total);", span: "lines", label: "Runs 3rd", term: "Shows total", role: "range", theory: say`Runs after the call has returned. Then ${code("Main", "identifier")} reaches its closing brace and returns.` },
        ],
      },
      {
        heading: "The same program with top-level statements",
        code: 'using System;\n\nConsole.WriteLine("Start");\nint total = Add(2, 3);\nConsole.WriteLine(total);\n\nstatic int Add(int a, int b)\n{\n    return a + b;\n}',
        caption: say`Also a complete, valid program, and Run accepts it. The compiler generates the class and the entry point; the statements at the top run in order, as ${code("Main", "identifier")}'s did. ${code("Add", "identifier")} here is a ${term("local function")}, declared after the statements that call it.`,
        annotate: [
          { id: "using-system", at: [0, 13], find: "using System;", span: "lines", label: "Namespace", term: "Still written out", theory: say`Top-level statements don't add ${code("using", "keyword")} directives; Run in ISeeCode doesn't either.` },
          { id: "console-writeline-start-int-tota", at: [15, 91], find: 'Console.WriteLine("Start");\nint total = Add(2, 3);\nConsole.WriteLine(total);', show: "Console.WriteLine(…) … Console.WriteLine(…)", span: "lines", label: "Top-level statements", term: "Run in order when the program starts", role: "range", theory: say`Only one file in a program can have top-level statements.` },
          { id: "static-int-add-int-a-int-b-retur", at: [93, 143], find: "static int Add(int a, int b)\n{\n    return a + b;\n}", show: "static int Add(…) { … }", span: "lines", label: "Local function", term: "Callable from the statements above", role: "range", theory: say`Defined after the statements, and still runs only when called.` },
        ],
      },
    ],
    sections: [
      {
        heading: "How the parts fit together",
        body: [
          say`The file's layout sets out what is declared where; it is not the order things run. Running starts when the runtime calls ${code("Main", "identifier")}, goes through its statements in order, and visits ${code("Add", "identifier")} only when a statement calls it.`,
          say`Inside a class, the order of methods doesn't matter: ${code("Main", "identifier")} could come first and still call ${code("Add", "identifier")}.`,
        ],
      },
      {
        heading: "Teaching walkthrough: what the program would do",
        body: [say`A step-by-step description of the first program when it runs, kept to what the example needs. It follows from the code; it is not a recorded execution. Use Try it, then Run in the editor, to execute supported code.`],
        steps: [
          say`${term("Source arrangement")}: the compiler reads the ${code("using", "keyword")} directive and the class with its two methods. Nothing runs yet.`,
          say`${term("Definition")}: ${code("Add", "identifier")} and ${code("Main", "identifier")} are defined as methods of ${code("Program", "type")}. Neither body runs because of that.`,
          say`${term("Start")}: when the program runs, the runtime calls ${code("Main", "identifier")}. Its first statement would show Start.`,
          say`${term("Call")}: ${code("Add(2, 3)", "identifier")} runs ${code("Add", "identifier")}'s body with ${code("a", "identifier")} = 2 and ${code("b", "identifier")} = 3; ${code("return", "keyword")} gives back 5.`,
          say`${term("Return to the caller")}: back in ${code("Main", "identifier")}, ${code("total", "identifier")} starts at 5, and the next statement would show 5.`,
          say`${code("Main", "identifier")} reaches its end and returns, and the program ends.`,
        ],
      },
      { heading: "Main or top-level statements?", body: [
        say`Both are valid C#, and ISeeCode's Run accepts both. Not every C# program writes ${code("Main", "identifier")} out: with top-level statements the compiler supplies it. This lesson leads with ${code("class Program", "keyword")} and ${code("static void Main()", "keyword")} because many books and existing projects use that layout, and it shows where the program starts.`,
      ] },
      { heading: "Common mistakes", body: [
        say`${term("Main without static")}: then there is no entry point the runtime can call, and the program doesn't compile (CS5001: no static ${code("Main", "identifier")} method suitable for an entry point).`,
        say`${term("A helper without static")}: if ${code("Add", "identifier")} weren't static, calling it from ${code("Main", "identifier")} as ${code("Add(2, 3)", "identifier")} would be error CS0120 (an object reference is required).`,
        say`${term("Forgetting using System;")}: ${code("Console", "type")} on its own is then error CS0103.`,
        say`${term("Lower-case main")}: ${code("main", "identifier")} is a different name; only ${code("Main", "identifier")} is the entry point, so this is CS5001 again.`,
      ] },
      { heading: "Try it", body: [
        say`${term("Try it")} loads the first, ${code("Main", "identifier")}-based program; then use Run in the editor to execute it. It reads no input, so Program input can stay empty. From the code, the expected output is Start and then 5, each on its own line. That is what the code says it should print, not a recorded run.`,
      ] },
    ],
    tryCode: 'using System;\n\nclass Program\n{\n    static int Add(int a, int b)\n    {\n        return a + b;\n    }\n\n    static void Main()\n    {\n        Console.WriteLine("Start");\n        int total = Add(2, 3);\n        Console.WriteLine(total);\n    }\n}',
  },
};

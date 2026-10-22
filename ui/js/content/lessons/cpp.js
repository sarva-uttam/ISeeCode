import { say, code, term } from "../../catalogues/shared/text.js";

export const cppLessons = {
  "code-structure": {
    intro: [
      say`Code is written in ${term("lines")}, but C++ doesn't read it line by line. It reads ${term("expressions")}, ${term("statements")} and ${term("blocks")}, and none of them has to match a line.`,
      say`An ${term("expression")} is code that is evaluated to produce a value, such as ${code("price * 3", "identifier")}. (A few, like a call to a function that returns nothing, are used only for what they do.) A ${term("statement")} is a unit of the program that performs an action or controls what runs next: declaring a variable, assigning to it, calling a function, choosing with ${code("if", "keyword")}. Statements run in order. A ${term("block")} is ${code("{", "delimiter")} … ${code("}", "delimiter")} around a group of statements.`,
      say`A ${term("line")} is only how the text is laid out. Outside ${code("#", "keyword")} lines and ${code("//", "comment")} comments, C++ treats a line break like a space.`,
    ],
    examples: [
      {
        heading: "An expression inside a statement",
        code: "int price = 4;\nint total = price * 3;",
        caption: say`Line 2 is a ${term("declaration statement")}. Its initializer, ${code("price * 3", "identifier")}, is an arithmetic expression: when the statement runs, the expression is evaluated and the result becomes the starting value of ${code("total", "identifier")}.`,
        annotate: [
          { id: "total", at: [19, 24], find: "total", term: "Variable name: the name introduced here", theory: say`One token with its own role: the name of the new variable. It is part of the statement, but not part of the expression.` },
          { id: "int-total-price-3", at: [15, 37], find: "int total = price * 3;", show: "int total = … ;", span: "text", label: "Declaration statement", term: "Declares total and initializes it", role: "range", theory: say`The whole statement, from ${code("int", "type")} to ${code(";", "delimiter")}. It is the complete action: create ${code("total", "identifier")} and give it a starting value.` },
          { id: "price-3", at: [27, 36], find: "price * 3", span: "text", label: "Expression", term: "Initializer expression: its value becomes total's starting value", role: "range", theory: say`Reads the value of ${code("price", "identifier")} and multiplies it by ${code("3", "literal")}. An expression produces a value, but on its own it doesn't store it anywhere; the surrounding statement does that.` },
          { id: "semicolon", at: [36, 37], find: ";", label: "Statement terminator", theory: say`Ends the declaration statement. The semicolon belongs to the statement, not to the expression.` },
        ],
      },
      {
        heading: "One statement over two lines",
        code: "int price = 4;\nint total = price * 3\n    + 10;",
        caption: say`Line 1 is one ${term("declaration statement")}. Line 2 on its own is not a complete statement: the initializer expression carries on with ${code("+ 10", "operator")} on line 3, and the second declaration statement ends at the ${code(";", "delimiter")} on line 3. Physical lines and statements are different things.`,
        annotate: [
          { id: "int", at: [0, 3], find: "int", theory: say`The ${code("int", "type")} type keyword: ${code("price", "identifier")} holds a whole number.` },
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
          { id: "semicolon-2", at: [45, 46], find: ";", theory: say`Here the second declaration statement ends, on line 3. C++ looks for the ${code(";", "delimiter")}, not for the end of a line.` },
          { id: "int-total-price-3-10", at: [15, 46], find: "int total = price * 3\n    + 10;", show: "int total = … ;", span: "lines", label: "Declaration statement", term: "One declaration statement written over lines 2 and 3", role: "range", theory: say`From ${code("int", "type")} on line 2 to ${code(";", "delimiter")} on line 3. Splitting a long statement across lines is allowed; the indent on line 3 is only for people reading it.` },
          { id: "price-3-10", at: [27, 45], find: "price * 3\n    + 10", show: "price * 3 + 10", span: "text", label: "Initializer expression", term: "price * 3 + 10, over lines 2 and 3: its value becomes total's starting value", role: "range", theory: say`An arithmetic expression written over two physical lines. It is inside the declaration statement; the ${code("=", "operator")} before it and the ${code(";", "delimiter")} after it belong to the statement, not to the expression.` },
        ],
      },
      {
        heading: "Two statements on one line",
        code: "int x = 3; int y = 2;",
        caption: say`One line, two declaration statements. One statement per line is easier to read, but it is a style choice, not a rule of C++.`,
        annotate: [
          { id: "int-x-3", at: [0, 10], find: "int x = 3;", span: "text", label: "Statement 1", term: "Declaration statement", role: "range", theory: say`A complete statement that ends with its ${code(";", "delimiter")}.` },
          { id: "semicolon", at: [9, 10], find: ";", label: "Terminator", theory: say`Ends statement 1, not the line: the line carries on with a second statement.` },
          { id: "int-y-2", at: [11, 21], find: "int y = 2;", span: "text", label: "Statement 2", term: "Declaration statement", role: "range", theory: say`A second, separate statement on the same line.` },
        ],
      },
      {
        heading: "A block groups statements",
        intro: say`${code("if (score > 10)", "keyword")} checks a condition: the code after it runs only when the condition is true. (The Conditions lesson covers ${code("if", "keyword")}.) Here, ${code("score", "identifier")} and ${code("level", "identifier")} are ${code("int", "type")} variables declared earlier, and what runs is a block.`,
        code: "if (score > 10) {\n    level = 2;\n    score = 0;\n}",
        caption: say`Four lines. Inside the block are two assignment statements. The block itself counts as one statement (C++ calls it a ${term("compound statement")}): it is the body of the ${code("if", "keyword")}. The braces mark where the block starts and ends; the indentation only helps people see it.`,
        annotate: [
          { id: "level-2", at: [22, 32], find: "level = 2;", span: "lines", label: "Statement 1", term: "Assignment statement inside the block", role: "range", theory: say`An ${term("expression statement")}: the assignment expression ${code("level = 2", "identifier")} followed by ${code(";", "delimiter")}.` },
          { id: "score-0", at: [37, 47], find: "score = 0;", span: "lines", label: "Statement 2", term: "Assignment statement inside the block", role: "range", theory: say`The second statement in the block. Statements in a block run in order, top to bottom.` },
          { id: "level-2-score-0", at: [16, 49], find: "{\n    level = 2;\n    score = 0;\n}", show: "{ … }", span: "lines", label: "Block", term: "Compound statement: { } around a group of statements", role: "range", theory: say`From ${code("{", "delimiter")} to the matching ${code("}", "delimiter")}. Grouping lets two statements act as the single body of the ${code("if", "keyword")}. No ${code(";", "delimiter")} is needed after ${code("}", "delimiter")}.` },
          { id: "if-score-10-level-2-score-0", at: [0, 49], find: "if (score > 10) {\n    level = 2;\n    score = 0;\n}", show: "if (…) { … }", span: "lines", label: "if statement", term: "Selection statement: condition and block", role: "range", theory: say`The whole ${code("if", "keyword")} statement: the condition in brackets and the block. It contains the block, which contains the two statements.` },
        ],
      },
    ],
    sections: [
      { heading: "Line, expression, statement, block", body: [
        say`${term("Line")}: how the text is laid out. ${term("Expression")}: produces a value (${code("price * 3", "identifier")}). ${term("Statement")}: does something or controls what runs (${code("int total = price * 3;", "type")}). ${term("Block")}: ${code("{ }", "delimiter")} around statements, and itself one statement.`,
        say`They nest: an expression sits inside a statement, a statement inside a block, and a block inside a larger statement such as ${code("if", "keyword")}.`,
      ] },
      { heading: "Examples and complete programs", body: [
        say`The figures are ${term("fragments")}. In a complete program these statements go inside a function such as ${code("main", "identifier")}; an ${code("if", "keyword")} statement or an assignment can't stand at file level. ${term("Try it")} loads a complete program.`,
      ] },
      { heading: "Where semicolons go", body: [
        say`Declaration and expression statements end with ${code(";", "delimiter")}. A block ends with ${code("}", "delimiter")} and needs no semicolon after it. Watch out for ${code("if (score > 10);", "keyword")}: that ${code(";", "delimiter")} is an empty statement, which becomes the whole body of the ${code("if", "keyword")}, so the block after it is no longer controlled by the condition.`,
      ] },
    ],
    tryCode: "int main() {\n    int price = 4;\n    int total = price * 3\n        + 10;\n    int score = 12;\n    int level = 1;\n    if (score > 10) {\n        level = 2;\n        score = 0;\n    }\n    return 0;\n}",
  },

  "parts-of-code": {
    intro: [
      say`Goal: point at any piece of a short C++ statement and say what kind of piece it is and what it does there.`,
      say`Before you start: the first lesson showed that a program is made of ${term("statements")}. Each statement is made of smaller pieces called ${term("tokens")}, the way a sentence is made of words and punctuation marks. Spaces, line breaks and comments separate tokens; they are not tokens themselves.`,
      say`This lesson uses five kinds of token: ${term("keywords")}, ${term("identifiers")}, ${term("literals")}, ${term("operators")} and ${term("punctuation")}. (The C++ standard also counts ${term("header names")} such as ${code("<iostream>", "literal")} as a kind; the lesson on how a program is laid out shows one.) ${code("total", "identifier")} and ${code("price", "identifier")} below are ${term("variables")}: named places that hold values. The Variables lesson explains them in full.`,
    ],
    examples: [
      {
        heading: "Five kinds in one statement",
        code: "int total = price * 2;",
        caption: say`A ${term("declaration statement")} made of seven tokens. Each one belongs to one of the five kinds.`,
        annotate: [
          { id: "int", at: [0, 3], find: "int", label: "Keyword", term: "Keyword naming the type int", theory: say`A ${term("keyword")} is a word reserved by C++ with a fixed meaning, so it can't be used as a name. ${code("int", "type")} says the new variable holds whole numbers.` },
          { id: "total", at: [4, 9], find: "total", label: "Identifier", term: "Identifier: the name of the new variable", theory: say`An ${term("identifier")} is a name. The programmer chooses this one; later statements use it to reach the variable.` },
          { id: "equals", at: [10, 11], find: "=", label: "Punctuation", term: "= introduces the initializer", theory: say`In a declaration, ${code("=", "operator")} introduces the ${term("initializer")}: when the declaration runs, the expression after it, ${code("price * 2", "identifier")}, is evaluated and ${code("total", "identifier")} starts with the result. Grammatically this ${code("=", "operator")} is part of the declaration (cppreference: “not related to the assignment operator”), not the assignment operator, so this lesson lists it as punctuation. In ${code("total = 5;", "identifier")}, written once ${code("total", "identifier")} exists, ${code("=", "operator")} is the assignment operator: an expression that stores 5 in ${code("total", "identifier")}, and its result is the variable itself (the Assignment lesson).` },
          { id: "price", at: [12, 17], find: "price", label: "Identifier", term: "Identifier: names a variable whose value is read", theory: say`Another name, this time of a variable declared earlier. Its value is used in the calculation.` },
          { id: "times", at: [18, 19], find: "*", label: "Operator", term: "Multiplication operator", theory: say`An ${term("operator")} computes a new value from the values around it (its ${term("operands")}). ${code("price * 2", "identifier")} multiplies the value of ${code("price", "identifier")} by 2.` },
          { id: "2", at: [20, 21], find: "2", label: "Literal", term: "Integer literal", theory: say`A ${term("literal")} is a value written directly in the code. It never changes while the program runs.` },
          { id: "semicolon", at: [21, 22], find: ";", label: "Punctuation", term: "Semicolon ending the statement", theory: say`${term("Punctuation")} shapes the code: it separates, groups and ends things. This semicolon ends the declaration statement.` },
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
        code: "double price = 4.5;\nchar grade = 'A';\nbool ready = true;",
        caption: say`Three literals, each of a different type. The keyword in front of each name is the variable's type, chosen to match the value.`,
        annotate: [
          { id: "4-5", at: [15, 18], find: "4.5", label: "Literal", term: "Floating-point literal (type double)", theory: say`A number with a decimal point. The decimal separator is always a point: in C++ a comma is punctuation.` },
          { id: "char", at: [20, 24], find: "char", label: "Keyword", term: "Keyword naming the character type", theory: say`Like ${code("int", "type")} and ${code("double", "type")}, ${code("char", "type")} is a keyword that names a type.` },
          { id: "a", at: [33, 36], find: "'A'", label: "Literal", term: "Character literal (type char)", theory: say`One character in single quotes. ${code('"A"', "literal")} in double quotes would be a string literal, which is a different type.` },
          { id: "true", at: [51, 55], find: "true", label: "Literal and keyword", term: "Boolean literal; true is also a keyword", theory: say`${code("true", "literal")} and ${code("false", "literal")} are the two ${code("bool", "type")} values. They are keywords too, so they can't be used as names.` },
        ],
      },
      {
        heading: "Keyword or library name?",
        code: "if (ready) {\n    std::cout << total;\n}",
        caption: say`${code("if", "keyword")} is part of the C++ language. ${code("std", "identifier")} and ${code("cout", "identifier")} are not: they are identifiers declared by the standard library in the header ${code("<iostream>", "literal")}, so a program has to include that header before using them.`,
        annotate: [
          { id: "if", at: [0, 2], find: "if", label: "Keyword", term: "Keyword that starts an if statement", theory: say`Reserved by the language. The Conditions lesson explains ${code("if", "keyword")}.` },
          { id: "open-paren", at: [3, 4], find: "(", label: "Punctuation", term: "Opens the brackets around the condition", theory: say`The ${code("if", "keyword")} statement's syntax requires these brackets. They group; they compute nothing.` },
          { id: "std", at: [17, 20], find: "std", label: "Identifier", term: "Namespace name from the standard library", theory: say`${code("std", "identifier")} is the ${term("namespace")} that holds the standard library's names.` },
          { id: "scope", at: [20, 22], find: "::", label: "Operator", term: "Scope resolution operator", theory: say`Reads as “the ${code("cout", "identifier")} that belongs to ${code("std", "identifier")}”.` },
          { id: "cout", at: [22, 26], find: "cout", label: "Identifier", term: "Library name: the standard output stream", theory: say`Not a keyword: a name declared in ${code("<iostream>", "literal")}. Its job is to show output.` },
          { id: "insert", at: [27, 29], find: "<<", label: "Operator", term: "Insertion operator (here)", theory: say`Sends the value on its right to ${code("cout", "identifier")}. Between two whole numbers, ${code("<<", "operator")} shifts bits instead: what an operator does can depend on its operands.` },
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
            [say`Identifier`, say`A name for a variable, function or library item`, say`${code("total", "identifier")}, ${code("price", "identifier")}`],
            [say`Literal`, say`A value written directly in the code`, say`${code("2", "literal")}`],
            [say`Operator`, say`Computes a value from its operands`, say`${code("*", "operator")}`],
            [say`Punctuation`, say`Part of a statement's or declaration's syntax: separates, groups, introduces or ends`, say`${code("=", "operator")}, ${code(";", "delimiter")}`],
          ],
        },
      },
      { heading: "Operator or punctuation?", body: [
        say`The C++ standard puts operators and punctuation in one group, because the same symbol can play either part. ${code("=", "operator")} is punctuation in a declaration and the assignment operator in ${code("total = 5;", "identifier")}. Brackets group the condition after ${code("if", "keyword")} and hold the parameter list in ${code("int main()", "type")}. This lesson's labels are grammatical: “operator” for a symbol that is an operator in an expression, “punctuation” for one that belongs to the syntax of a declaration or statement. A punctuation label doesn't mean nothing happens: the initializer after ${code("=", "operator")} is still evaluated when the declaration runs. An assignment such as ${code("total = 5", "identifier")} is an expression with a result.`,
      ] },
      { heading: "Not everything coloured is a keyword", body: [
        say`The editor colours code by its role, and a colour doesn't always name the kind: ${code("int", "type")} is coloured as a type, yet it is a keyword. In the first figure, ${code("int", "type")} is the only keyword. Library names such as ${code("cout", "identifier")}, ${code("cin", "identifier")} and ${code("string", "identifier")} are identifiers, not keywords.`,
      ] },
      { heading: "Common mistakes", body: [
        say`${term("A keyword as a name")}: ${code("int class = 3;", "type")} is an error, because ${code("class", "keyword")} is reserved. Choose another name, such as ${code("group", "identifier")}.`,
        say`${term("Quotes change the kind")}: ${code("total", "identifier")} is an identifier, but ${code('"total"', "literal")} is a string literal, so ${code('std::cout << "total";', "identifier")} shows the word total, not the variable's value.`,
        say`${term("Capital letters matter")}: C++ is case-sensitive. ${code("Int", "identifier")} is not the keyword ${code("int", "type")}, and ${code("Total", "identifier")} is a different name from ${code("total", "identifier")}.`,
        say`${term("Library names need their header")}: without ${code("#include <iostream>", "keyword")}, the compiler doesn't know ${code("std::cout", "identifier")}, because it isn't part of the core language.`,
        say`${term("Name rules")}: a name uses letters, digits and ${code("_", "identifier")}, can't start with a digit (${code("2total", "identifier")} is not a name) and can't be a keyword.`,
      ] },
      { heading: "Try it", body: [
        say`${term("Try it")} loads a complete program that uses all five kinds. Running C++ code is not available in ISeeCode yet. Compiled with a C++ compiler, the program is expected to print Big and then 10, each on its own line; that is what the code says it should print, not a recorded run.`,
      ] },
    ],
    tryCode: '#include <iostream>\n\nint main() {\n    int price = 5;\n    int total = price * 2;\n    bool ready = total > 8;\n    if (ready) {\n        std::cout << "Big\\n";\n    }\n    std::cout << total << "\\n";\n    return 0;\n}',
  },

  variables: {
    intro: [say`A ${term("variable")} is a named place that stores a value. In C++ you give each variable a ${term("type")} when you create it, and that type stays fixed.`],
    examples: [
      {
        heading: "Creating a variable",
        code: "int age = 45;",
        caption: say`The whole line is a ${term("variable declaration with initialization")}: it creates a variable named ${code("age", "identifier")} that holds whole numbers, and gives it the starting value ${code("45", "literal")}.`,
        annotate: [
          { id: "int", at: [0, 3], find: "int", theory: say`Why it is here: C++ must know what kind of value a variable holds before it creates it. ${code("int", "type")} means whole numbers within this type's limits; the exact range depends on the platform, so don't assume one universal size.` },
          { id: "age", at: [4, 7], find: "age", theory: say`Why it is here: the name lets later lines reach this variable. The programmer chooses it. Names may use letters, digits and _, can't start with a digit and can't be keywords.` },
          { id: "equals", at: [8, 9], find: "=", term: "The = token introduces the initializer in this declaration", theory: say`Why it is here: it separates the new variable's name from its starting value. “Initializer” is a short teaching label for this role of ${code("=", "operator")}; the initializer itself is the expression after it, ${code("45", "literal")}. Nothing existing is being changed: the variable is created and given its first value in one step.` },
          { id: "45", at: [10, 12], find: "45", term: "Integer literal; here also the whole initializer expression", theory: say`Why it is here: it supplies the starting value. A ${term("literal")} is a value written directly in the code. Because it is the only thing after ${code("=", "operator")}, it is also the whole initializer expression.` },
          { id: "semicolon", at: [12, 13], find: ";", theory: say`Why it is here: C++ statements end with ${code(";", "delimiter")}. It ends the statement, not necessarily the line: one line can hold several statements.` },
        ],
        after: [
          {
            heading: "How the parts work together",
            body: [
              say`Read left to right: ${code("int", "type")} says what kind of value, ${code("age", "identifier")} names the new variable, ${code("= 45", "literal")} gives it its first value, and ${code(";", "delimiter")} ends the statement. Together they declare and initialize the variable in one statement.`,
              say`Without ${code("= 45", "literal")}, ${code("int age;", "type")} would declare ${code("age", "identifier")} without a starting value. Reading it before giving it one is a mistake: its value is not set.`,
            ],
          },
        ],
      },
      {
        heading: "Changing it later",
        code: "int age = 45;\nage = 46;",
        caption: say`Line 1 creates ${code("age", "identifier")}. Line 2 is an ${term("assignment")}: there is no type in front, so nothing new is created; the existing variable is given the value ${code("46", "literal")} instead of ${code("45", "literal")}.`,
        annotate: [
          { id: "age", at: [14, 17], find: "age", theory: say`Refers to the variable created on line 1. Because no type comes first, this line uses that variable instead of creating one.` },
          { id: "equals", at: [18, 19], find: "=", theory: say`Here ${code("=", "operator")} is the ${term("assignment operator")}: it replaces the variable's current value with the value on the right.` },
          { id: "46", at: [20, 22], find: "46", theory: say`The new value, written as an integer literal.` },
          { id: "semicolon", at: [22, 23], find: ";", theory: say`Ends the assignment statement.` },
        ],
        after: [
          {
            heading: "Initialization or assignment?",
            body: [
              say`Line 1 creates ${code("age", "identifier")} and gives it its first value (${term("initialization")}). Line 2 changes the value of the variable that already exists (${term("assignment")}).`,
              say`An assignment works only where the variable can be seen (its ${term("scope")}) and when the value fits its type: ${code('age = "old";', "identifier")} is an error, because ${code("age", "identifier")} holds an ${code("int", "type")}. Writing ${code("int age = 46;", "type")} again in the same block is also an error: it would try to create a second ${code("age", "identifier")}.`,
            ],
          },
        ],
      },
    ],
    sections: [
      { heading: "Three levels of description", body: [say`${code("45", "literal")} is a literal. Here it is also the whole initializer expression. The entire line is a declaration. They share text but describe different levels.`] },
      { heading: "Examples and complete programs", body: [say`The examples above are ${term("fragments")}: statements shown on their own so each part is easy to see. In a complete C++ program, statements like ${code("age = 46;", "identifier")} must be inside a function such as ${code("main", "identifier")}; at file level only declarations are allowed. ${term("Try it")} loads a complete program with the statements inside ${code("main", "identifier")}.`] },
      { heading: "Common types", body: [say`${code("int", "type")} whole numbers, ${code("double", "type")} decimals, ${code("char", "type")} one character, ${code("bool", "type")} true/false, ${code("std::string", "type")} text (from ${code("<string>", "literal")}).`] },
    ],
    tryCode: "int main() {\n    int age = 45;\n    age = 46;\n    double height = 1.75;\n    return 0;\n}",
  },

  assignment: {
    intro: [
      say`Goal: read an assignment and say which variable receives a value, what the value is, and what happened to the old one.`,
      say`Before you start: a ${term("variable")} is a named place that holds a value of one type (the Variables lesson), and an ${term("expression")} is code that is evaluated to a value, such as ${code("count + 1", "identifier")} (the first lesson).`,
      say`Creating a variable and giving it a first value is ${term("initialization")}. Once the variable exists, ${term("assignment")} replaces its value: ${code("age = 46;", "identifier")} creates nothing new.`,
    ],
    examples: [
      {
        heading: "Creating the variable",
        code: "int age = 45;",
        caption: say`A ${term("declaration with initialization")}: ${code("age", "identifier")} is created and starts at 45. This ${code("=", "operator")} is part of the declaration, not the assignment operator.`,
        annotate: [
          { id: "int", at: [0, 3], find: "int", theory: say`The type: ${code("age", "identifier")} holds whole numbers.` },
          { id: "age", at: [4, 7], find: "age", label: "New variable", term: "Declared here", theory: say`The type in front makes this line create the variable.` },
          { id: "equals", at: [8, 9], find: "=", term: "Introduces the initializer", theory: say`Separates the new name from its first value. In a declaration it is not the assignment operator: cppreference calls this equals sign “not related to the assignment operator”.` },
          { id: "45", at: [10, 12], find: "45", label: "First value", term: "Integer literal; the initializer", theory: say`Evaluated when the declaration runs; ${code("age", "identifier")} starts with this value.` },
        ],
      },
      {
        heading: "Assigning a new value later",
        code: "int age = 45;\nage = 46;",
        caption: say`Line 2 has no type in front, so it uses the variable that already exists. The value 46 replaces 45; afterwards ${code("age", "identifier")} holds only 46.`,
        annotate: [
          { id: "age", at: [14, 17], find: "age", label: "Target", term: "The existing variable that receives the value", theory: say`The left side must name something that can be changed, such as a variable. It was declared on line 1.` },
          { id: "equals", at: [18, 19], find: "=", term: "Assignment operator", theory: say`Stores the value of the right side in the variable on the left, replacing what was there.` },
          { id: "46", at: [20, 22], find: "46", label: "New value", term: "The right-hand expression, here a literal", theory: say`Whatever is on the right is evaluated to one value; here it is simply 46.` },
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
        caption: say`One ${code("=", "operator")} stores a value; two, ${code("==", "operator")}, compare two values and give ${code("true", "literal")} or ${code("false", "literal")}. Line 2 also shows a third use: the initializer of the new variable ${code("same", "identifier")}.`,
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
          say`An assignment is itself an expression: its result is the target variable, now holding the new value. That is why ${code("a = b = 0;", "identifier")} sets both, and why ${code("if (score = 8)", "keyword")} compiles even though it is almost always a mistake (the Conditions lesson). Beginner code normally writes an assignment as a statement on its own.`,
        ],
      },
      {
        heading: "Teaching walkthrough: what the code would do",
        body: [say`A step-by-step description of the figures when the program runs. It follows from the code; it is not a recorded execution. Running C++ code is not available in ISeeCode yet.`],
        steps: [
          say`${code("int age = 45;", "type")} creates ${code("age", "identifier")} with the value 45.`,
          say`${code("age = 46;", "identifier")}: the right side is 46; it is stored in ${code("age", "identifier")}, replacing 45.`,
          say`${code("int count = 1;", "type")} creates ${code("count", "identifier")} with the value 1.`,
          say`${code("count = count + 1;", "identifier")}: the right side, 1 + 1, gives 2; then 2 is stored in ${code("count", "identifier")}.`,
          say`${code("count += 2;", "identifier")} adds 2 to the current value, so ${code("count", "identifier")} becomes 4.`,
        ],
      },
      { heading: "Initialization or assignment?", body: [
        say`With a type in front (${code("int age = 45;", "type")}) the line declares a new variable and initializes it. Without one (${code("age = 46;", "identifier")}) it assigns to a variable that must already exist and be in ${term("scope")}.`,
        say`The value should suit the variable's type. ${code('age = "old";', "identifier")} is a compile error. ${code("age = 46.7;", "identifier")} compiles, but ${code("age", "identifier")} is an ${code("int", "type")}, so it keeps only 46; some compiler warnings point this out.`,
      ] },
      { heading: "Common mistakes", body: [
        say`${term("= instead of ==")}: ${code("if (age = 46)", "keyword")} assigns 46 and is then treated as true, instead of comparing. Write ${code("age == 46", "identifier")} to compare.`,
        say`${term("Declaring again")}: writing ${code("int age = 46;", "type")} a second time in the same block is an error, because it tries to create a second ${code("age", "identifier")}. To change the value, leave out the type.`,
        say`${term("The wrong way round")}: ${code("46 = age;", "literal")} is an error. The target goes on the left; a literal can't receive a value.`,
        say`${term("Expecting other variables to follow")}: after ${code("int total = count * 2;", "type")}, a later ${code("count = 10;", "identifier")} doesn't change ${code("total", "identifier")}. The initializer was evaluated once, when that line ran.`,
        say`${term("Reading before any value")}: after ${code("int age;", "type")} with no initializer, reading ${code("age", "identifier")} before assigning to it is a mistake; its value is not set.`,
      ] },
      { heading: "Try it", body: [
        say`${term("Try it")} loads a complete program with these statements inside ${code("main", "identifier")}. It reads no input. Running C++ code is not available in ISeeCode yet. Compiled with a C++ compiler, the program is expected to print 46, then 4, then age is 46, each on its own line; that is what the code says it should print, not a recorded run.`,
      ] },
    ],
    tryCode: '#include <iostream>\n\nint main() {\n    int age = 45;\n    age = 46;\n    int count = 1;\n    count = count + 1;\n    count += 2;\n    std::cout << age << "\\n";\n    std::cout << count << "\\n";\n    if (age == 46) {\n        std::cout << "age is 46\\n";\n    }\n    return 0;\n}',
  },

  conditions: {
    intro: [
      say`A ${term("condition")} lets a program choose what to do. It is built from a ${term("comparison")} such as ${code("age >= 18", "identifier")}, which works out to ${code("true", "literal")} or ${code("false", "literal")}.`,
      say`An ${code("if", "keyword")} statement checks the condition. When it is ${code("true", "literal")}, the block after it runs; when it is ${code("false", "literal")}, that block is skipped and the ${code("else", "keyword")} block, if there is one, runs instead. Exactly one of the two branches runs.`,
    ],
    examples: [
      {
        heading: "A comparison gives true or false",
        code: "int age = 20;\nbool adult = age >= 18;",
        caption: say`Line 2 compares ${code("age", "identifier")} with ${code("18", "literal")} and stores the answer in a ${code("bool", "type")}, a variable that holds ${code("true", "literal")} or ${code("false", "literal")}. With ${code("age", "identifier")} set to 20 on line 1, the comparison would give ${code("true", "literal")}.`,
        annotate: [
          { id: "age", at: [27, 30], find: "age", label: "Left operand", term: "The first value being compared", theory: say`Reads the current value of ${code("age", "identifier")}.` },
          { id: "age-18", at: [27, 36], find: "age >= 18", span: "text", label: "Comparison", term: "Comparison expression: gives true or false", role: "range", theory: say`The whole comparison is an expression whose value is a ${code("bool", "type")}: ${code("true", "literal")} if ${code("age", "identifier")} is at least 18, otherwise ${code("false", "literal")}.` },
          { id: "at-least", at: [31, 33], find: ">=", label: "Comparison operator", term: "Greater than or equal to", theory: say`Compares the values on its left and right. The others are ${code("==", "operator")} equal, ${code("!=", "operator")} not equal, ${code("<", "operator")}, ${code(">", "operator")} and ${code("<=", "operator")}.` },
          { id: "18", at: [34, 36], find: "18", label: "Right operand", term: "The second value being compared", theory: say`An integer literal, compared with ${code("age", "identifier")}.` },
        ],
      },
      {
        heading: "The first line of an if statement",
        code: "if (age >= 18) {",
        caption: say`Only the first line is shown here; the next figure shows the whole statement. The ${term("condition")} goes in parentheses after ${code("if", "keyword")}.`,
        annotate: [
          { id: "if", at: [0, 2], find: "if", label: "Keyword", term: "Starts an if statement", theory: say`Tells C++ that a choice follows.` },
          { id: "open-paren", at: [3, 4], find: "(", label: "Parenthesis", term: "Opens the condition", theory: say`C++ requires parentheses around an ${code("if", "keyword")} condition.` },
          { id: "age-18", at: [4, 13], find: "age >= 18", span: "text", label: "Condition", term: "Decides which branch runs", role: "range", theory: say`Here the condition is the comparison from the previous figure. It is checked once, when the ${code("if", "keyword")} statement is reached.` },
          { id: "close-paren", at: [13, 14], find: ")", label: "Parenthesis", term: "Closes the condition", theory: say`The condition ends here.` },
          { id: "open-brace", at: [15, 16], find: "{", label: "Block starts", term: "Opens the branch that runs when the condition is true", theory: say`The statements up to the matching ${code("}", "delimiter")} form the first branch.` },
        ],
      },
      {
        heading: "Two branches: if and else",
        code: "if (age >= 18) {\n    price = 10;\n} else {\n    price = 5;\n}",
        caption: say`A ticket costs 10 for adults and 5 otherwise (${code("price", "identifier")} is an ${code("int", "type")} declared earlier). With ${code("age", "identifier")} set to 20, the condition would be ${code("true", "literal")}, so the first branch would run and ${code("price", "identifier")} would become 10; the ${code("else", "keyword")} branch would be skipped. With an age under 18 it would be the other way round. (This figure explains what the code would do; it is not a recorded execution. Running C++ code is not available in ISeeCode yet.)`,
        annotate: [
          { id: "if", at: [0, 2], find: "if", label: "Keyword", term: "Starts the if statement", theory: say`The condition and the first branch follow it.` },
          { id: "price-10", at: [15, 34], find: "{\n    price = 10;\n}", show: "{ … }", span: "lines", label: "Branch if true", term: "Runs only when the condition is true", role: "range", theory: say`The block after the condition. Its statements run only when the condition is ${code("true", "literal")}.` },
          { id: "else-price-5", at: [35, 58], find: "else {\n    price = 5;\n}", show: "else { … }", span: "lines", label: "else branch", term: "Runs only when the condition is false", role: "range", theory: say`${code("else", "keyword")} is optional. Without it, nothing extra happens when the condition is ${code("false", "literal")}; the program just carries on after the ${code("if", "keyword")} statement.` },
          { id: "if-age-18-price-10-else-price-5", at: [0, 58], find: "if (age >= 18) {\n    price = 10;\n} else {\n    price = 5;\n}", show: "if (…) { … } else { … }", span: "lines", label: "if statement", term: "Condition plus both branches", role: "range", theory: say`The whole statement. Exactly one of its two branches runs each time it is reached.` },
        ],
      },
      {
        heading: "= assigns, == compares",
        code: "int score = 7;\nbool same = score == 7;\nscore = 8;",
        caption: say`Line 2 asks a question: is ${code("score", "identifier")} equal to 7? Line 3 gives an order: store 8 in ${code("score", "identifier")}.`,
        annotate: [
          { id: "equals", at: [45, 46], find: "=", label: "Assignment", term: "Stores a new value", theory: say`One equals sign: changes ${code("score", "identifier")} to 8.` },
          { id: "score-7", at: [27, 37], find: "score == 7", span: "text", label: "Comparison", term: "Equality test: true or false", role: "range", theory: say`Leaves ${code("score", "identifier")} unchanged and gives ${code("true", "literal")} or ${code("false", "literal")}.` },
          { id: "equal-to", at: [33, 35], find: "==", label: "Equality operator", term: "Is equal to", theory: say`Two equals signs: compares.` },
        ],
      },
    ],
    sections: [
      { heading: "A common mistake: = in a condition", body: [
        say`${code("if (score = 8)", "keyword")} compiles, but it doesn't compare: it stores 8 in ${code("score", "identifier")} and then uses that value as the condition. C++ converts a number to ${code("bool", "type")} (zero is ${code("false", "literal")}, anything else ${code("true", "literal")}), so this condition is always true. Many compilers warn about it. To compare, write ${code("==", "operator")}.`,
      ] },
      { heading: "Conditions that aren't comparisons", body: [
        say`A condition doesn't have to be a comparison. It can be a ${code("bool", "type")} variable (${code("if (adult)", "keyword")}) or, because of that conversion to ${code("bool", "type")}, a number: ${code("if (count)", "keyword")} means “if count is not zero”. Writing ${code("if (count != 0)", "keyword")} says the same thing more clearly.`,
      ] },
      { heading: "Combining conditions", body: [
        say`${code("&&", "operator")} (and) is true when both sides are true; ${code("||", "operator")} (or) when at least one is; ${code("!", "operator")} (not) flips true and false. For more than two choices, chain ${code("else if", "keyword")}.`,
      ] },
    ],
    tryCode: '#include <iostream>\n\nint main() {\n    int age = 20;\n    bool adult = age >= 18;\n    int price = 0;\n    if (age >= 18) {\n        price = 10;\n    } else {\n        price = 5;\n    }\n    std::cout << price;\n    int score = 7;\n    bool same = score == 7;\n    score = 8;\n    return 0;\n}',
  },

  loops: {
    intro: [
      say`Programs often do the same action several times. You could write the action out once for each time, but a ${term("loop")} writes it once and repeats it. Each repetition is an ${term("iteration")}.`,
      say`Every loop here has the same parts: a ${term("starting value")}, a ${term("condition")} checked before each iteration (when it is false, the loop stops), a ${term("body")} that repeats, and an ${term("update")} that moves towards the stopping point.`,
    ],
    examples: [
      {
        heading: "Repeating by hand",
        code: "std::cout << 1;\nstd::cout << 2;\nstd::cout << 3;",
        caption: say`Three statements doing the same action with a different number. Fine for three, tiresome for a hundred.`,
        annotate: [
          { id: "std-cout-1", at: [0, 15], find: "std::cout << 1;", span: "lines", label: "Time 1", term: "The action, with 1", role: "range", theory: say`Prints 1 when the program runs.` },
          { id: "std-cout-2", at: [16, 31], find: "std::cout << 2;", span: "lines", label: "Time 2", term: "The same action, with 2", role: "range", theory: say`Only the number changes.` },
          { id: "std-cout-3", at: [32, 47], find: "std::cout << 3;", span: "lines", label: "Time 3", term: "The same action, with 3", role: "range", theory: say`A loop can do this with one copy of the action and a variable that counts.` },
        ],
      },
      {
        heading: "The parts of a while loop",
        code: "int count = 1;\nwhile (count <= 3) {\n    std::cout << count;\n    count = count + 1;\n}",
        caption: say`The same three actions as a ${code("while", "keyword")} loop: ${code("count", "identifier")} goes 1, 2, 3, and the loop stops once it reaches 4.`,
        annotate: [
          { id: "while", at: [15, 20], find: "while", label: "Keyword", term: "Starts a while loop", theory: say`${code("while", "keyword")} means “repeat while the condition is true”.` },
          { id: "int-count-1", at: [0, 14], find: "int count = 1;", span: "lines", label: "Starting value", term: "Declared before the loop", role: "range", theory: say`The counter starts at 1. It is declared before the loop so the condition can use it.` },
          { id: "count-3", at: [22, 32], find: "count <= 3", span: "lines", label: "Condition", term: "Checked before every iteration", role: "range", theory: say`Checked before the body each time, including the first. When it is ${code("false", "literal")}, the loop ends.` },
          { id: "count-count-1", at: [64, 82], find: "count = count + 1;", span: "lines", label: "Update", term: "Moves towards the stopping point", role: "range", theory: say`Without this line ${code("count", "identifier")} would stay 1, the condition would stay true, and the loop could keep going indefinitely, since nothing else in it ends it.` },
          { id: "std-cout-count-count-count-1", at: [34, 84], find: "{\n    std::cout << count;\n    count = count + 1;\n}", show: "{ … }", span: "lines", label: "Body", term: "The statements that repeat", role: "range", theory: say`Everything between the braces runs once per iteration, in order.` },
        ],
      },
      {
        heading: "Inside the loop or after it?",
        code: 'while (count <= 3) {\n    std::cout << count;\n    count = count + 1;\n}\nstd::cout << "Done";',
        caption: say`The braces decide what repeats. The last line is after the closing ${code("}", "delimiter")}, so it is not part of the loop: it would run once, after the loop has finished (if the program gets that far).`,
        annotate: [
          { id: "std-cout-count", at: [25, 44], find: "std::cout << count;", span: "lines", label: "In the body", term: "Repeats", role: "range", theory: say`Inside the braces: runs on every iteration.` },
          { id: "count-count-1", at: [49, 67], find: "count = count + 1;", span: "lines", label: "In the body", term: "Repeats", role: "range", theory: say`Also inside: the update happens every iteration.` },
          { id: "std-cout-done", at: [70, 90], find: 'std::cout << "Done";', span: "lines", label: "After the loop", term: "Runs once, if the loop ends", role: "range", theory: say`After the ${code("}", "delimiter")}: not repeated.` },
        ],
      },
      {
        heading: "A counting for loop",
        code: "for (int i = 1; i <= 3; i++) {",
        caption: say`Only the first line is shown. A ${code("for", "keyword")} loop puts the starting value, condition and update of a counting loop together in its header; the body follows in braces, as with ${code("while", "keyword")}.`,
        annotate: [
          { id: "for", at: [0, 3], find: "for", label: "Keyword", term: "Starts a for loop", theory: say`Used when the loop counts.` },
          { id: "int-i-1", at: [5, 14], find: "int i = 1", span: "text", label: "Initialization", term: "Runs once, before the first check", role: "range", theory: say`Creates the counter ${code("i", "identifier")}. It exists only inside the loop.` },
          { id: "i-3", at: [16, 22], find: "i <= 3", span: "text", label: "Condition", term: "Checked before every iteration", role: "range", theory: say`The body runs while this is ${code("true", "literal")}.` },
          { id: "i", at: [24, 27], find: "i++", span: "text", label: "Update", term: "Runs after every iteration", role: "range", theory: say`Adds 1 to ${code("i", "identifier")}, then the condition is checked again.` },
          { id: "open-brace", at: [29, 30], find: "{", label: "Body starts", term: "Opens the block that repeats", theory: say`The body ends at the matching ${code("}", "delimiter")}.` },
        ],
      },
    ],
    sections: [
      {
        heading: "Teaching walkthrough: what the while loop would do",
        body: [say`A step-by-step description of the second figure when the program runs. It follows from the code; it is not a recorded execution. Running C++ code is not available in ISeeCode yet.`],
        steps: [
          say`${code("count", "identifier")} starts at 1.`,
          say`1 ${code("<=", "operator")} 3 is true, so the body runs: it would print 1, and ${code("count", "identifier")} becomes 2.`,
          say`2 ${code("<=", "operator")} 3 is true: it would print 2, and ${code("count", "identifier")} becomes 3.`,
          say`3 ${code("<=", "operator")} 3 is true: it would print 3, and ${code("count", "identifier")} becomes 4.`,
          say`4 ${code("<=", "operator")} 3 is false, so the loop stops. The program carries on after the closing ${code("}", "delimiter")}.`,
        ],
      },
      { heading: "Repeating or choosing?", body: [say`${code("if", "keyword")} checks its condition once and runs its block at most once. ${code("while", "keyword")} checks again after every iteration and keeps going while the condition is true.`] },
      { heading: "Common mistakes", body: [
        say`${term("No update")}: if nothing in the body changes ${code("count", "identifier")}, the condition never becomes false, so the loop keeps going until something else ends it, such as a ${code("break", "keyword")} or the program being stopped. That is an ${term("infinite loop")}. Some programs loop forever on purpose (a game waiting for input, for example), but here it would be a mistake.`,
        say`${term("Off by one")}: ${code("count < 3", "identifier")} instead of ${code("count <= 3", "identifier")} stops after 2, one iteration too early. Check the last value the condition allows.`,
        say`${term("False from the start")}: with ${code("int count = 5;", "type")} the condition ${code("count <= 3", "identifier")} is already false, so the body runs zero times. That isn't an error: a while loop's body can run zero times.`,
        say`${term("Outside the braces")}: if ${code("count = count + 1;", "identifier")} were moved after the ${code("}", "delimiter")}, it would no longer repeat, and nothing inside the loop would bring the condition to false.`,
      ] },
    ],
    tryCode: '#include <iostream>\n\nint main() {\n    int count = 1;\n    while (count <= 3) {\n        std::cout << count;\n        count = count + 1;\n    }\n    std::cout << "Done";\n    for (int i = 1; i <= 3; i++) {\n        std::cout << i;\n    }\n    return 0;\n}',
  },

  functions: {
    intro: [
      say`A ${term("function")} is a named piece of work you can ask for whenever you need it. Here the work is adding two numbers, and the function is called ${code("add", "identifier")}.`,
      say`There are two separate steps. The ${term("definition")} says what ${code("add", "identifier")} does; writing it doesn't run anything. A ${term("call")}, such as ${code("add(2, 3)", "identifier")}, asks for the work to be done: only then does the body run, with the values the call supplies. The function can ${term("return")} a result to the code that called it.`,
    ],
    examples: [
      {
        heading: "The definition's first line",
        code: "int add(int a, int b) {",
        caption: say`The ${term("header")} of the definition: what the function gives back, its name, and the ${term("parameters")} it expects. The body follows (next figure).`,
        annotate: [
          { id: "int", at: [0, 3], find: "int", label: "Return type", term: "The type of value add gives back", theory: say`${code("add", "identifier")} returns a whole number.` },
          { id: "add", at: [4, 7], find: "add", label: "Function name", term: "The name used to call it", theory: say`Chosen by the programmer, like a variable name.` },
          { id: "int-a", at: [8, 13], find: "int a", span: "text", label: "Parameter 1", term: "Typed parameter: receives the first value", role: "range", theory: say`A ${term("parameter")} is a variable that belongs to the function. ${code("a", "identifier")} receives the first value given in each call.` },
          { id: "int-b", at: [15, 20], find: "int b", span: "text", label: "Parameter 2", term: "Typed parameter: receives the second value", role: "range", theory: say`${code("b", "identifier")} receives the second value. Parameters are separated by commas.` },
          { id: "open-brace", at: [22, 23], find: "{", label: "Body starts", term: "Opens the function's body", theory: say`The statements up to the matching ${code("}", "delimiter")} are what the function does.` },
        ],
      },
      {
        heading: "The body and return",
        code: "int add(int a, int b) {\n    int result = a + b;\n    return result;\n}",
        caption: say`The body adds the two parameters and returns the result. Defining ${code("add", "identifier")} like this runs none of it: the body runs each time ${code("add", "identifier")} is called.`,
        annotate: [
          { id: "return", at: [52, 58], find: "return", label: "return", term: "Gives a value back and ends the call", theory: say`${code("return", "keyword")} hands the value after it back to the caller, and the function stops there.` },
          { id: "result", at: [59, 65], find: "result", label: "Returned value", term: "The value given back", theory: say`Its type must fit the return type, ${code("int", "type")}.` },
          { id: "int-result-a-b-return-result", at: [22, 68], find: "{\n    int result = a + b;\n    return result;\n}", show: "{ … }", span: "lines", label: "Body", term: "What the function does", role: "range", theory: say`Runs from top to bottom each time the function is called.` },
        ],
      },
      {
        heading: "Calling the function",
        code: "int total = add(2, 3);",
        caption: say`This line, inside ${code("main", "identifier")}, ${term("calls")} ${code("add", "identifier")}. The values in the brackets are the ${term("arguments")}. The call is replaced by the value ${code("add", "identifier")} returns, which becomes the starting value of ${code("total", "identifier")}.`,
        annotate: [
          { id: "total", at: [4, 9], find: "total", label: "Uses the result", term: "Initialized with the returned value", theory: say`${code("total", "identifier")} gets whatever ${code("add", "identifier")} returns.` },
          { id: "add", at: [12, 15], find: "add", label: "Function name", term: "Which function to call", theory: say`The same name as in the definition.` },
          { id: "2", at: [16, 17], find: "2", label: "Argument 1", term: "First value supplied by the call", theory: say`Goes to the first parameter, ${code("a", "identifier")}.` },
          { id: "3", at: [19, 20], find: "3", label: "Argument 2", term: "Second value supplied by the call", theory: say`Goes to the second parameter, ${code("b", "identifier")}.` },
          { id: "add-2-3", at: [12, 21], find: "add(2, 3)", span: "lines", label: "Call", term: "Runs add with these arguments", role: "range", theory: say`An expression: its value is what ${code("add", "identifier")} returns.` },
        ],
      },
      {
        heading: "Showing is not returning",
        code: "void showSum(int a, int b) {\n    std::cout << a + b;\n}\nshowSum(2, 3);",
        caption: say`${code("showSum", "identifier")} displays the sum but gives nothing back: its return type is ${code("void", "type")}, meaning “returns no value”. So ${code("int x = showSum(2, 3);", "type")} would be an error.`,
        annotate: [
          { id: "showsum-2-3", at: [55, 68], find: "showSum(2, 3)", span: "text", label: "Call", term: "Runs showSum; no value comes back", role: "range", theory: say`Used as a statement on its own, because there is no result to use.` },
          { id: "std-cout-a-b", at: [33, 52], find: "std::cout << a + b;", span: "lines", label: "Displays", term: "Output, not a returned value", role: "range", theory: say`Showing a value on the screen doesn't hand it back to the caller.` },
          { id: "std-cout-a-b-2", at: [27, 54], find: "{\n    std::cout << a + b;\n}", show: "{ … }", span: "lines", label: "Body", term: "No return statement", role: "range", theory: say`A ${code("void", "type")} function can end at its closing brace.` },
        ],
      },
      {
        heading: "Local names",
        code: "int add(int a, int b) {\n    int result = a + b;\n    return result;\n}",
        caption: say`${code("a", "identifier")}, ${code("b", "identifier")} and ${code("result", "identifier")} are ${term("local")}: they exist only inside ${code("add", "identifier")}, while a call is running. Writing ${code("std::cout << result;", "identifier")} in ${code("main", "identifier")} would be an error, because ${code("main", "identifier")} has no ${code("result", "identifier")}.`,
        annotate: [
          { id: "int-result-a-b", at: [28, 47], find: "int result = a + b;", span: "lines", label: "Local variable", term: "Declared inside the function", role: "range", theory: say`Created during each call and gone when the call ends.` },
          { id: "return-result", at: [52, 66], find: "return result;", span: "lines", label: "Used inside", term: "Still inside the body", role: "range", theory: say`Only code inside ${code("add", "identifier")} can use ${code("result", "identifier")}. To get its value out, the function returns it.` },
          { id: "int-result-a-b-return-result", at: [22, 68], find: "{\n    int result = a + b;\n    return result;\n}", show: "{ … }", span: "lines", label: "Scope", term: "Where a, b and result exist", role: "range", theory: say`The parameters belong here too: ${code("a", "identifier")} and ${code("b", "identifier")} can't be used outside the function.` },
        ],
      },
    ],
    sections: [
      {
        heading: "Which argument goes to which parameter",
        body: [say`Parameters are in the definition; arguments are in the call. They are matched by position. The parameter receives the argument's ${term("value")}: if the call were ${code("add(x, y)", "identifier")} with ${code("x", "identifier")} holding 2, ${code("a", "identifier")} would receive 2, not the name ${code("x", "identifier")}.`],
        table: {
          caption: say`Matching for the call ${code("add(2, 3)", "identifier")}`,
          head: [say`Order`, say`Parameter`, say`Argument`],
          rows: [
            [say`1st`, say`${code("int a", "type")}`, say`${code("2", "literal")}`],
            [say`2nd`, say`${code("int b", "type")}`, say`${code("3", "literal")}`],
          ],
        },
      },
      {
        heading: "Teaching walkthrough: what the call would do",
        body: [say`An explanation of what the example would do when the program runs; it is not a recorded execution. Running C++ code is not available in ISeeCode yet.`],
        steps: [
          say`${code("main", "identifier")} reaches ${code("int total = add(2, 3);", "type")} and calls ${code("add", "identifier")}.`,
          say`${code("a", "identifier")} receives 2 and ${code("b", "identifier")} receives 3.`,
          say`The body sets ${code("result", "identifier")} to 5.`,
          say`${code("return result;", "keyword")} ends this call of ${code("add", "identifier")} and gives 5 back.`,
          say`Back in ${code("main", "identifier")}, ${code("total", "identifier")} starts at 5.`,
        ],
      },
      { heading: "return or display?", body: [say`${code("return", "keyword")} gives a result back to the caller and ends that call of the function. ${code("std::cout", "identifier")} displays something. A function can do either, both or neither; displaying a value doesn't return it.`] },
    ],
    tryCode: '#include <iostream>\n\nint add(int a, int b) {\n    int result = a + b;\n    return result;\n}\n\nvoid showSum(int a, int b) {\n    std::cout << a + b;\n}\n\nint main() {\n    int total = add(2, 3);\n    std::cout << total;\n    showSum(4, 5);\n    return 0;\n}',
  },

  "program-structure": {
    intro: [
      say`Goal: look at a small complete C++ program and say what each part is for, where the program starts, and in what order its statements would run.`,
      say`Before you start: this lesson uses a ${term("function")} (the Functions lesson: a definition, a call, ${code("return", "keyword")}), ${term("statements")} that run in order (the first lesson), and ${code("std::cout", "identifier")} for output (the Keywords lesson).`,
      say`A C++ program is a file of ${term("declarations")}: here a library ${code("#include", "keyword")} and two function definitions. One function, ${code("main", "identifier")}, is special: the program starts by calling it.`,
    ],
    examples: [
      {
        heading: "The whole program",
        code: '#include <iostream>\n\nint add(int a, int b) {\n    return a + b;\n}\n\nint main() {\n    std::cout << "Start\\n";\n    int total = add(2, 3);\n    std::cout << total << "\\n";\n    return 0;\n}',
        caption: say`Three parts, from top to bottom: a library, a helper function and ${code("main", "identifier")}. The next figures look at each part on its own.`,
        annotate: [
          { id: "include-iostream", at: [0, 19], find: "#include <iostream>", span: "lines", label: "Library", term: "Makes the input/output library available", role: "range", theory: say`${code("#include", "keyword")} is a ${term("preprocessor directive")}: before compiling, it brings in the declarations of ${code("<iostream>", "literal")}, which include ${code("std::cout", "identifier")}.` },
          { id: "int-add-int-a-int-b-return-a-b", at: [21, 64], find: "int add(int a, int b) {\n    return a + b;\n}", show: "int add(…) { … }", span: "lines", label: "Function definition", term: "Defines add; doesn't run it", role: "range", theory: say`A helper function. Writing it here makes ${code("add", "identifier")} known to the code below it; its body runs only when something calls it.` },
          { id: "int-main-std-cout-start-n-int-to", at: [66, 181], find: 'int main() {\n    std::cout << "Start\\n";\n    int total = add(2, 3);\n    std::cout << total << "\\n";\n    return 0;\n}', show: "int main() { … }", span: "lines", label: "Entry point", term: "main: the program starts here", role: "range", theory: say`Also a function definition, but the program itself calls ${code("main", "identifier")} when it starts. Everything the program does begins with the statements in its body.` },
        ],
      },
      {
        heading: "Names from the library",
        code: 'std::cout << "Start\\n";',
        caption: say`The first statement in ${code("main", "identifier")}. ${code("std::cout", "identifier")} works only because ${code("#include <iostream>", "keyword")} is at the top of the file.`,
        annotate: [
          { id: "std", at: [0, 3], find: "std", label: "Namespace", term: "The standard library's namespace", theory: say`A ${term("namespace")} is a named group of declarations. The standard library puts its names in ${code("std", "identifier")}.` },
          { id: "scope", at: [3, 5], find: "::", label: "Scope resolution", term: "“The cout inside std”", theory: say`${code("::", "operator")} picks a name out of a namespace.` },
          { id: "cout", at: [5, 9], find: "cout", label: "Output stream", term: "Declared in <iostream>", theory: say`The standard output stream.` },
          { id: "start-n", at: [13, 22], find: '"Start\\n"', label: "Text", term: "String literal ending in a line break", theory: say`${code("\\n", "literal")} inside the quotes is a line break, so the next output starts on a new line.` },
        ],
      },
      {
        heading: "Defining a function doesn't run it",
        code: "int add(int a, int b) {\n    return a + b;\n}",
        caption: say`This definition says what ${code("add", "identifier")} does. When the program starts, nothing here runs; the body runs each time ${code("add", "identifier")} is called.`,
        annotate: [
          { id: "int-add-int-a-int-b", at: [0, 21], find: "int add(int a, int b)", span: "text", label: "Header", term: "Return type, name and parameters", role: "range", theory: say`The Functions lesson explains each part.` },
          { id: "return", at: [28, 34], find: "return", label: "return", term: "Gives the result back to the caller", theory: say`Ends this call of ${code("add", "identifier")} and hands back ${code("a + b", "identifier")}.` },
          { id: "return-a-b", at: [22, 43], find: "{\n    return a + b;\n}", show: "{ … }", span: "lines", label: "Body", term: "Runs only when add is called", role: "range", theory: say`Waits until a call such as ${code("add(2, 3)", "identifier")} supplies values for ${code("a", "identifier")} and ${code("b", "identifier")}.` },
        ],
      },
      {
        heading: "Inside main: statements in order and a call",
        code: 'int main() {\n    std::cout << "Start\\n";\n    int total = add(2, 3);\n    std::cout << total << "\\n";\n    return 0;\n}',
        caption: say`The statements in ${code("main", "identifier")} run one after another, top to bottom. The second one calls ${code("add", "identifier")}: the program goes to ${code("add", "identifier")}'s body, then comes back here with the result.`,
        annotate: [
          { id: "std-cout-start-n", at: [17, 40], find: 'std::cout << "Start\\n";', span: "lines", label: "Runs 1st", term: "Shows Start", role: "range", theory: say`Output before the call, so it would appear first.` },
          { id: "int-total-add-2-3", at: [45, 67], find: "int total = add(2, 3);", span: "lines", label: "Runs 2nd", term: "Declares total, starting with add's result", role: "range", theory: say`To work out the starting value, the program has to call ${code("add", "identifier")} first.` },
          { id: "add-2-3", at: [57, 66], find: "add(2, 3)", span: "text", label: "Call", term: "Runs add's body with 2 and 3", role: "range", theory: say`The call is replaced by the value ${code("add", "identifier")} returns, 5.` },
          { id: "std-cout-total-n", at: [72, 99], find: 'std::cout << total << "\\n";', span: "lines", label: "Runs 3rd", term: "Shows total", role: "range", theory: say`Runs after the call has returned.` },
          { id: "return-0", at: [104, 113], find: "return 0;", span: "lines", label: "Ends main", term: "0 reports success", role: "range", theory: say`When ${code("main", "identifier")} returns, the program ends. (In ${code("main", "identifier")} only, leaving out this line has the same effect.)` },
        ],
      },
    ],
    sections: [
      {
        heading: "How the parts fit together",
        body: [
          say`The file's order sets out what is ${term("declared")} where; it is not the order things run. Running starts at ${code("main", "identifier")}, goes through its statements in order, and visits ${code("add", "identifier")} only when a statement calls it.`,
          say`C++ reads names from the top down: ${code("add", "identifier")} is defined above ${code("main", "identifier")}, so ${code("main", "identifier")} may call it. The ${code("#include", "keyword")} line comes first for the same reason: ${code("std::cout", "identifier")} must be declared before it is used.`,
        ],
      },
      {
        heading: "Teaching walkthrough: what the program would do",
        body: [say`A step-by-step description of this example when it runs, kept to what the example needs. It follows from the code; it is not a recorded execution. Running C++ code is not available in ISeeCode yet.`],
        steps: [
          say`${term("Source arrangement")}: the compiler reads the file top to bottom; ${code("#include <iostream>", "keyword")} brings in the library's declarations. Nothing runs yet.`,
          say`${term("Definition")}: ${code("add", "identifier")} is defined, so later code may call it. Its body doesn't run.`,
          say`${term("Start")}: when the program runs, ${code("main", "identifier")} is called. (Before that, C++ initializes certain global objects; this example has none of its own.)`,
          say`The first statement in ${code("main", "identifier")} would show Start.`,
          say`${term("Call")}: ${code("add(2, 3)", "identifier")} runs ${code("add", "identifier")}'s body with ${code("a", "identifier")} = 2 and ${code("b", "identifier")} = 3; ${code("return", "keyword")} gives back 5.`,
          say`${term("Return to the caller")}: back in ${code("main", "identifier")}, ${code("total", "identifier")} starts at 5, and the next statement would show 5.`,
          say`${code("return 0;", "keyword")} ends ${code("main", "identifier")}, and with it the program.`,
        ],
      },
      { heading: "Order matters: declare before you call", body: [
        say`If ${code("add", "identifier")}'s definition were moved below ${code("main", "identifier")}, the call would be a compile error (“'add' was not declared in this scope”): C++ doesn't look ahead for later functions. Either define the function first, as here, or put a ${term("declaration")} above ${code("main", "identifier")}, such as ${code("int add(int a, int b);", "type")}, and the full definition later.`,
      ] },
      { heading: "using namespace std;", body: [
        say`Many examples add ${code("using namespace std;", "keyword")} so they can write ${code("cout", "identifier")} instead of ${code("std::cout", "identifier")}. This lesson writes ${code("std::", "identifier")} so it is clear where each name comes from.`,
      ] },
      { heading: "Common mistakes", body: [
        say`${term("Calling before declaring")}: see above.`,
        say`${term("Forgetting the include")}: without ${code("#include <iostream>", "keyword")}, ${code("std::cout", "identifier")} is unknown and the program doesn't compile.`,
        say`${term("No main")}: a program without ${code("main", "identifier")} compiles file by file but can't be linked into a program, because there is nowhere to start.`,
        say`${term("A function inside main")}: standard C++ doesn't allow one function definition inside another. Define ${code("add", "identifier")} outside ${code("main", "identifier")}, at file level.`,
      ] },
      { heading: "Try it", body: [
        say`${term("Try it")} loads this complete program into the editor, where you can study it with Explain. It reads no input. Running C++ code is not available in ISeeCode yet. Compiled with a C++ compiler, the program is expected to print Start and then 5, each on its own line; that is what the code says it should print, not a recorded run.`,
      ] },
    ],
    tryCode: '#include <iostream>\n\nint add(int a, int b) {\n    return a + b;\n}\n\nint main() {\n    std::cout << "Start\\n";\n    int total = add(2, 3);\n    std::cout << total << "\\n";\n    return 0;\n}',
  },
};

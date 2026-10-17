import { say, code, term } from "../../catalogues/shared/text.js";

export const cppLessons = {
  "code-structure": {
    intro: [
      say`${term("Code")} is the text of a program. It is written in ${term("lines")}, but C++ reads it as ${term("statements")}: one statement can span several lines, and one line can hold several statements.`,
    ],
    examples: [
      {
        code: 'if (age >= 18) {\n    std::cout << "Adult";\n}',
        caption: say`Three lines, but only one statement inside the block. The ${code("if", "keyword")} line starts a block; ${code("}", "delimiter")} ends it.`,
        annotate: [
          { find: "if", label: "Keyword", theory: say`A word with a fixed meaning in C++. ${code("if", "keyword")} starts a choice.` },
          { find: "age >= 18", label: "Expression", term: "Code that works out a value (here true or false)", role: "range", theory: say`An ${term("expression")} produces a value. Expressions are parts of statements.` },
          { find: "{", label: "Block starts", theory: say`A ${term("block")} is a group of statements between ${code("{", "delimiter")} and ${code("}", "delimiter")}.` },
          { find: 'std::cout << "Adult";', label: "Statement", term: "A complete instruction, ended by ;", role: "range", theory: say`A ${term("statement")} is one complete instruction. Most C++ statements end with ${code(";", "delimiter")}.` },
          { find: "}", label: "Block ends", theory: say`This closing brace ends the block opened on line 1.` },
        ],
      },
    ],
    sections: [
      { heading: "Line or statement?", body: [say`A line is how the text is laid out. A statement is how C++ understands it. ${code("int a = 1; int b = 2;", "type")} is one line holding two statements.`] },
      { heading: "Indentation", body: [say`Spaces at the start of a line are for people. C++ ignores them, but indenting the inside of a block makes the structure easy to see.`] },
    ],
    tryCode: 'int age = 20;\n\nif (age >= 18) {\n    std::cout << "Adult";\n}',
  },

  "parts-of-code": {
    intro: [say`Every piece of a statement has a name. Knowing the names helps you read code and ask precise questions.`],
    examples: [
      {
        code: "int total = price * 2;",
        annotate: [
          { find: "int", label: "Keyword (type)", theory: say`A ${term("keyword")} is reserved by C++. This one also names a ${term("type")}.` },
          { find: "total", label: "Identifier", theory: say`An ${term("identifier")} is a name the programmer chooses.` },
          { find: "=", label: "Operator", theory: say`An ${term("operator")} is a symbol that does something. In a declaration, ${code("=", "operator")} introduces the starting value.` },
          { find: "price", label: "Identifier", theory: say`Another identifier: it names a variable whose value is read here.` },
          { find: "*", label: "Operator", theory: say`${code("*", "operator")} multiplies.` },
          { find: "2", label: "Literal", theory: say`A ${term("literal")} is a value written directly in the code.` },
          { find: ";", label: "Punctuation", theory: say`${term("Punctuation")} such as ${code(";", "delimiter")}, ${code(",", "delimiter")} and brackets shapes the code. This semicolon ends the statement.` },
        ],
      },
    ],
    sections: [
      { heading: "Not everything coloured is a keyword", body: [say`${code("total", "identifier")} and ${code("price", "identifier")} are names, ${code("2", "literal")} is a value and ${code("*", "operator")} is an operator. Only ${code("int", "type")} is a keyword here.`] },
      { heading: "Library names", body: [say`${code("cout", "identifier")} and ${code("string", "identifier")} are not keywords. They are identifiers declared by the standard library.`] },
    ],
    tryCode: "int price = 5;\nint total = price * 2;",
  },

  variables: {
    intro: [say`A ${term("variable")} is a named place that stores a value. In C++ you give each variable a ${term("type")} when you create it, and that type stays fixed.`],
    examples: [
      {
        heading: "Creating a variable",
        code: "int age = 45;",
        caption: say`The whole line is a ${term("variable declaration with initialization")}: it creates a variable named ${code("age", "identifier")} that holds whole numbers, and gives it the starting value ${code("45", "literal")}.`,
        annotate: [
          { find: "int", theory: say`Why it is here: C++ must know what kind of value a variable holds before it creates it. ${code("int", "type")} means whole numbers within this type's limits; the exact range depends on the platform, so don't assume one universal size.` },
          { find: "age", theory: say`Why it is here: the name lets later lines reach this variable. The programmer chooses it. Names may use letters, digits and _, can't start with a digit and can't be keywords.` },
          { find: "=", term: "The = token introduces the initializer in this declaration", theory: say`Why it is here: it separates the new variable's name from its starting value. “Initializer” is a short teaching label for this role of ${code("=", "operator")}; the initializer itself is the expression after it, ${code("45", "literal")}. Nothing existing is being changed: the variable is created and given its first value in one step.` },
          { find: "45", term: "Integer literal; here also the whole initializer expression", theory: say`Why it is here: it supplies the starting value. A ${term("literal")} is a value written directly in the code. Because it is the only thing after ${code("=", "operator")}, it is also the whole initializer expression.` },
          { find: ";", theory: say`Why it is here: C++ statements end with ${code(";", "delimiter")}. It ends the statement, not necessarily the line: one line can hold several statements.` },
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
          { find: "age", nth: 1, theory: say`Refers to the variable created on line 1. Because no type comes first, this line uses that variable instead of creating one.` },
          { find: "=", nth: 1, theory: say`Here ${code("=", "operator")} is the ${term("assignment operator")}: it replaces the variable's current value with the value on the right.` },
          { find: "46", theory: say`The new value, written as an integer literal.` },
          { find: ";", nth: 1, theory: say`Ends the assignment statement.` },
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
      { heading: "Common types", body: [say`${code("int", "type")} whole numbers, ${code("double", "type")} decimals, ${code("char", "type")} one character, ${code("bool", "type")} true/false, ${code("std::string", "type")} text (from ${code("<string>", "literal")}).`] },
    ],
    tryCode: "int age = 45;\nage = 46;\ndouble height = 1.75;",
  },

  assignment: {
    intro: [say`Once a variable exists, ${term("assignment")} changes its value. It does not create anything new.`],
    examples: [
      {
        code: "int age = 45;\nage = 46;",
        caption: say`Line 1 declares ${code("age", "identifier")}. Line 2 assigns a new value to the same variable.`,
        annotate: [
          { find: "age", nth: 1, label: "Identifier", theory: say`Refers to the variable declared on line 1. There is no type in front, so nothing new is created.` },
          { find: "=", nth: 1, theory: say`Assignment: replaces the old value (45) with the new one.` },
          { find: "46", theory: say`The new value.` },
          { find: ";", nth: 1, theory: say`Ends the assignment statement.` },
        ],
      },
    ],
    sections: [
      { heading: "Initialization or assignment?", body: [say`With a type in front (${code("int age = 45;", "type")}) the ${code("=", "operator")} is part of a declaration. Without one (${code("age = 46;", "identifier")}) it is an assignment.`] },
      { heading: "= is not ==", body: [say`${code("=", "operator")} stores a value. ${code("==", "operator")} asks whether two values are equal.`] },
    ],
    tryCode: "int score = 0;\nscore = 10;\nscore += 5;",
  },

  conditions: {
    intro: [say`A ${term("condition")} lets a program choose. An ${code("if", "keyword")} statement runs its block only when its condition is true.`],
    examples: [
      {
        code: 'if (age >= 18) {\n    std::cout << "Adult";\n} else {\n    std::cout << "Minor";\n}',
        annotate: [
          { find: "if", theory: say`Starts the choice.` },
          { find: "age >= 18", label: "Condition", term: "An expression that is true or false", role: "range", theory: say`Worked out each time this line runs.` },
          { find: ">=", theory: say`Comparison: greater than or equal to.` },
          { find: "{", label: "Branch starts", theory: say`The block that runs when the condition is true.` },
          { find: "else", theory: say`The other branch: runs when the condition is false.` },
        ],
      },
    ],
    sections: [
      { heading: "Comparison operators", body: [say`${code("==", "operator")} equal, ${code("!=", "operator")} not equal, ${code("<", "operator")} ${code(">", "operator")} ${code("<=", "operator")} ${code(">=", "operator")}. Combine conditions with ${code("&&", "operator")} (and) and ${code("||", "operator")} (or).`] },
    ],
    tryCode: 'int age = 20;\nif (age >= 18) {\n    std::cout << "Adult";\n} else {\n    std::cout << "Minor";\n}',
  },

  loops: {
    intro: [say`A ${term("loop")} repeats a block. Each repetition is an ${term("iteration")}.`],
    examples: [
      {
        code: "for (int i = 0; i < 3; i++) {\n    std::cout << i;\n}",
        annotate: [
          { find: "for", theory: say`Starts a counting loop.` },
          { find: "int i = 0", label: "Initialization", term: "Runs once before the loop starts", role: "range", theory: say`Creates the loop counter ${code("i", "identifier")} at 0.` },
          { find: ";", label: "Separator", theory: say`Separates the parts of the header. It does not end a statement here.` },
          { find: "i < 3", label: "Condition", term: "Checked before every iteration", role: "range", theory: say`While true, the body runs.` },
          { find: "i++", label: "Update", term: "Runs after every iteration", role: "range", theory: say`Adds 1 to ${code("i", "identifier")}.` },
          { find: "{", label: "Body starts", theory: say`The body is the block that repeats.` },
        ],
      },
    ],
    sections: [
      { heading: "while loops", body: [say`${code("while (condition) { … }", "keyword")} repeats while the condition stays true. Make sure something in the body changes it.`] },
    ],
    tryCode: "for (int i = 0; i < 3; i++) {\n    std::cout << i;\n}",
  },

  functions: {
    intro: [say`A ${term("function")} is a named, reusable block. You ${term("define")} it once and ${term("call")} it when needed.`],
    examples: [
      {
        code: "int add(int a, int b) {\n    return a + b;\n}\n\nint total = add(2, 3);",
        annotate: [
          { find: "int", label: "Return type", theory: say`The type of value the function gives back.` },
          { find: "add", theory: say`The function's name.` },
          { find: "a", nth: 0, label: "Parameter", theory: say`A ${term("parameter")} is a variable in the definition that receives a value.` },
          { find: "return", theory: say`Ends the function and gives back ${code("a + b", null)}.` },
          { find: "2", label: "Argument", term: "A value passed in a call", theory: say`An ${term("argument")} is the actual value given in the call. ${code("2", "literal")} goes to ${code("a", "identifier")}.` },
          { find: "3", label: "Argument", term: "A value passed in a call", theory: say`${code("3", "literal")} goes to ${code("b", "identifier")}.` },
        ],
      },
    ],
    sections: [
      { heading: "Parameter or argument?", body: [say`Parameters are names in the definition (${code("a", "identifier")}, ${code("b", "identifier")}). Arguments are values in the call (${code("2", "literal")}, ${code("3", "literal")}).`] },
    ],
    tryCode: "int add(int a, int b) {\n    return a + b;\n}\n\nint main() {\n    int total = add(2, 3);\n    return 0;\n}",
  },

  "program-structure": {
    intro: [say`A C++ program starts in a function called ${code("main", "identifier")}. Lines starting with ${code("#", "keyword")} prepare the file before compiling.`],
    examples: [
      {
        code: '#include <iostream>\n\nint main() {\n    std::cout << "Hello";\n    return 0;\n}',
        annotate: [
          { find: "#include", theory: say`A preprocessor directive: makes a library available.` },
          { find: "<iostream>", theory: say`The input/output library that provides ${code("std::cout", "identifier")}.` },
          { find: "main", label: "Entry point", theory: say`Every C++ program starts running here.` },
          { find: 'std::cout << "Hello";', label: "Statement", term: "A complete instruction", role: "range", theory: say`Prints Hello when the program runs.` },
          { find: "return 0;", label: "Statement", term: "Ends main", role: "range", theory: say`Reports that the program finished successfully.` },
        ],
      },
    ],
    sections: [
      { heading: "using namespace std;", body: [say`Many examples add ${code("using namespace std;", "keyword")} so they can write ${code("cout", "identifier")} instead of ${code("std::cout", "identifier")}.`] },
    ],
    tryCode: '#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello" << endl;\n    return 0;\n}',
  },
};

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
          { find: "total", theory: say`The name of the new local variable. It is part of the statement, but not part of the expression.` },
          { find: "int total = price * 3;", show: "int total = … ;", span: "text", label: "Statement", term: "Declaration statement with an initializer", role: "range", theory: say`The whole statement, from ${code("int", "type")} to ${code(";", "delimiter")}: declare ${code("total", "identifier")} and give it a first value.` },
          { find: "price * 3", span: "text", label: "Expression", term: "Arithmetic expression; here the initializer", role: "range", theory: say`Reads ${code("price", "identifier")} and multiplies it by ${code("3", "literal")}. The expression produces a value; the statement stores it.` },
          { find: ";", nth: 1, theory: say`Ends the declaration statement. It belongs to the statement, not to the expression.` },
        ],
      },
      {
        heading: "One statement over two lines",
        code: "int price = 4;\nint total = price * 3\n    + 10;",
        caption: say`Line 2 on its own is not a complete statement: the expression continues with ${code("+ 10", "operator")} on line 3, and the statement ends at the ${code(";", "delimiter")} there.`,
        annotate: [
          { find: "+", label: "Expression continues", theory: say`The line break before it is just space, so ${code("price * 3", "identifier")} and ${code("+ 10", "operator")} form one expression.` },
          { find: ";", nth: 1, theory: say`Here the declaration statement ends, on line 3. C# looks for the ${code(";", "delimiter")}, not for the end of a line.` },
          { find: "int total = price * 3\n    + 10;", show: "int total = … ;", span: "lines", label: "Statement", term: "One declaration statement written over lines 2 and 3", role: "range", theory: say`Splitting a long statement is allowed; the indent on line 3 is only for readability.` },
        ],
      },
      {
        heading: "Two statements on one line",
        code: "int x = 3; int y = 2;",
        caption: say`One line, two declaration statements. One statement per line is the usual style, but it is not a rule of C#.`,
        annotate: [
          { find: "int x = 3;", span: "text", label: "Statement 1", term: "Declaration statement", role: "range", theory: say`A complete statement that ends with its ${code(";", "delimiter")}.` },
          { find: ";", label: "Terminator", theory: say`Ends statement 1, not the line.` },
          { find: "int y = 2;", span: "text", label: "Statement 2", term: "Declaration statement", role: "range", theory: say`A second, separate statement on the same line.` },
        ],
      },
      {
        heading: "A block groups statements",
        intro: say`${code("if (score > 10)", "keyword")} checks a condition, which must be a ${code("bool", "type")}: the code after it runs only when the condition is true. (The Conditions lesson covers ${code("if", "keyword")}.) Here, ${code("score", "identifier")} and ${code("level", "identifier")} are ${code("int", "type")} variables declared earlier, and what runs is a block.`,
        code: "if (score > 10)\n{\n    level = 2;\n    score = 0;\n}",
        caption: say`Five lines. C# style usually puts each brace on its own line, so here the block (lines 2–5) starts on a different line from the ${code("if", "keyword")} statement (lines 1–5). The block holds two statements, and C# treats the block itself as one statement: the body of the ${code("if", "keyword")}.`,
        annotate: [
          { find: "level = 2;", span: "lines", label: "Statement 1", term: "Expression statement: an assignment", role: "range", theory: say`An assignment expression followed by ${code(";", "delimiter")}. Only some expressions can be statements like this: assignments, method calls, ${code("++", "operator")}/${code("--", "operator")}, ${code("new", "keyword")} and ${code("await", "keyword")}.` },
          { find: "score = 0;", span: "lines", label: "Statement 2", term: "Expression statement: an assignment", role: "range", theory: say`The second statement in the block. Statements in a block run in order.` },
          { find: "{\n    level = 2;\n    score = 0;\n}", show: "{ … }", span: "lines", label: "Block", term: "Braces around a group of statements", role: "range", theory: say`From ${code("{", "delimiter")} to the matching ${code("}", "delimiter")}. A variable declared inside a block can be used only inside it. No ${code(";", "delimiter")} is needed after ${code("}", "delimiter")}.` },
          { find: "if (score > 10)\n{\n    level = 2;\n    score = 0;\n}", show: "if (…) { … }", span: "lines", label: "if statement", term: "Selection statement: condition and body", role: "range", theory: say`The whole ${code("if", "keyword")} statement: the condition and its body, the block. It contains the block, which contains the two statements.` },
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
    intro: [say`Every piece of a statement has a name.`],
    examples: [
      {
        code: "int total = price * 2;",
        annotate: [
          { find: "int", label: "Keyword (type)", theory: say`A C# ${term("keyword")} that names the 32-bit integer type.` },
          { find: "total", label: "Identifier", theory: say`An ${term("identifier")}: a name you choose.` },
          { find: "=", label: "Operator", theory: say`Introduces the starting value.` },
          { find: "price", label: "Identifier", theory: say`A variable whose value is read.` },
          { find: "*", label: "Operator", theory: say`Multiplies.` },
          { find: "2", label: "Literal", theory: say`A ${term("literal")}: a value written in the code.` },
          { find: ";", label: "Punctuation", theory: say`Ends the statement.` },
        ],
      },
    ],
    sections: [{ heading: "Keywords and class names", body: [say`${code("string", "type")} and ${code("int", "type")} are keywords in C#. ${code("Console", "type")} is a class name from the ${code("System", "identifier")} namespace.`] }],
    tryCode: "int price = 5;\nint total = price * 2;",
  },

  variables: {
    intro: [say`A ${term("variable")} is a named place that stores a value. In C# every variable has a ${term("type")}, fixed when it is declared.`],
    examples: [
      {
        heading: "Creating a variable",
        code: "int age = 45;",
        caption: say`The whole line is a ${term("variable declaration with initialization")}: it creates an ${code("int", "type")} variable named ${code("age", "identifier")} and gives it the starting value ${code("45", "literal")}.`,
        annotate: [
          { find: "int", theory: say`Why it is here: C# must know the variable's type when it is declared. In C#, ${code("int", "type")} is always a 32-bit whole number (System.Int32), and ${code("age", "identifier")} can only ever hold int values.` },
          { find: "age", theory: say`Why it is here: the name lets later lines reach this variable. Names use letters, digits and _, can't start with a digit and are case-sensitive; by convention local variables use camelCase.` },
          { find: "=", term: "The = token introduces the initializer in this declaration", theory: say`Why it is here: it separates the new variable's name from its starting value. “Initializer” is a short teaching label for this role of ${code("=", "operator")}; the initializer itself is ${code("45", "literal")}. The variable is created and given its first value in one step.` },
          { find: "45", term: "Integer literal; here also the whole initializer expression", theory: say`Why it is here: it supplies the starting value. A ${term("literal")} is a value written directly in the code; here it is also the whole initializer expression.` },
          { find: ";", theory: say`Why it is here: C# requires ${code(";", "delimiter")} at the end of this statement. It ends the statement, not the line.` },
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
          { find: "age", nth: 1, theory: say`Refers to the variable declared on line 1. Without a type in front, this line uses it instead of declaring a new one.` },
          { find: "=", nth: 1, theory: say`Here ${code("=", "operator")} is the ${term("assignment operator")}: it replaces the variable's current value with the value on the right.` },
          { find: "46", theory: say`The new value, an integer literal. It fits, because ${code("age", "identifier")} is an ${code("int", "type")}.` },
          { find: ";", nth: 1, theory: say`Ends the assignment statement.` },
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
    intro: [say`Assignment changes the value of a variable that already exists.`],
    examples: [
      {
        code: "int age = 45;\nage = 46;",
        caption: say`Line 2 has no type, so it changes the existing variable.`,
        annotate: [
          { find: "age", nth: 1, label: "Identifier", theory: say`The variable declared on line 1.` },
          { find: "=", nth: 1, theory: say`Assignment: replaces 45 with 46.` },
          { find: "46", theory: say`The new value.` },
          { find: ";", nth: 1, theory: say`Ends the assignment statement.` },
        ],
      },
    ],
    sections: [{ heading: "= is not ==", body: [say`${code("=", "operator")} assigns; ${code("==", "operator")} compares. ${code("if (age = 18)", "keyword")} is a compile error in C#.`] }],
    tryCode: "int score = 0;\nscore = 10;\nscore += 5;",
  },

  conditions: {
    intro: [say`An ${code("if", "keyword")} statement runs its block only when its ${code("bool", "type")} condition is true.`],
    examples: [
      {
        code: 'if (age >= 18)\n{\n    Console.WriteLine("Adult");\n}\nelse\n{\n    Console.WriteLine("Minor");\n}',
        annotate: [
          { find: "if", theory: say`Starts the choice.` },
          { find: "age >= 18", label: "Condition", term: "A bool expression", role: "range", theory: say`Must be true or false; numbers are not accepted as conditions.` },
          { find: ">=", theory: say`Greater than or equal to.` },
          { find: "{", label: "Branch starts", theory: say`Runs when the condition is true.` },
          { find: "else", theory: say`Runs when the condition is false.` },
        ],
      },
    ],
    sections: [{ heading: "Logic", body: [say`${code("&&", "operator")} and, ${code("||", "operator")} or, ${code("!", "operator")} not.`] }],
    tryCode: 'int age = 20;\nif (age >= 18)\n{\n    Console.WriteLine("Adult");\n}\nelse\n{\n    Console.WriteLine("Minor");\n}',
  },

  loops: {
    intro: [say`A ${term("loop")} repeats a block.`],
    examples: [
      {
        code: "for (int i = 0; i < 3; i++)\n{\n    Console.WriteLine(i);\n}",
        annotate: [
          { find: "for", theory: say`Starts a counting loop.` },
          { find: "int i = 0", label: "Initialization", term: "Runs once before the loop", role: "range", theory: say`Creates the counter.` },
          { find: ";", label: "Separator", theory: say`Separates header parts; not the end of a statement.` },
          { find: "i < 3", label: "Condition", term: "Checked before every iteration", role: "range", theory: say`While true, the body runs.` },
          { find: "i++", label: "Update", term: "Runs after every iteration", role: "range", theory: say`Adds 1.` },
          { find: "{", label: "Body starts", theory: say`The block that repeats.` },
        ],
      },
    ],
    sections: [{ heading: "foreach", body: [say`${code("foreach (int n in nums)", "keyword")} visits every item of an array or list.`] }],
    tryCode: "for (int i = 0; i < 3; i++)\n{\n    Console.WriteLine(i);\n}",
  },

  functions: {
    intro: [say`In C#, a function that belongs to a class is called a ${term("method")}.`],
    examples: [
      {
        code: "static int Add(int a, int b)\n{\n    return a + b;\n}\n\nint total = Add(2, 3);",
        annotate: [
          { find: "static", theory: say`Belongs to the class itself, so no object is needed to call it.` },
          { find: "int", label: "Return type", theory: say`The type of value the method gives back.` },
          { find: "Add", theory: say`The method's name (C# methods use PascalCase).` },
          { find: "a", label: "Parameter", theory: say`A ${term("parameter")} with its own type.` },
          { find: "return", theory: say`Gives back the result.` },
          { find: "2", label: "Argument", term: "A value passed in a call", theory: say`An ${term("argument")}: goes to ${code("a", "identifier")}.` },
        ],
      },
    ],
    sections: [{ heading: "Parameter or argument?", body: [say`Parameters are typed names in the declaration; arguments are values in the call.`] }],
    tryCode: "static int Add(int a, int b)\n{\n    return a + b;\n}\n\nint total = Add(2, 3);\nConsole.WriteLine(total);",
  },

  "program-structure": {
    intro: [say`A classic C# program starts in a ${code("Main", "identifier")} method inside a class. Newer programs may instead write statements directly at the top of one file (“top-level statements”).`],
    examples: [
      {
        code: 'using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine("Hello");\n    }\n}',
        annotate: [
          { find: "using", theory: say`Lets the file use ${code("System", "identifier")} names such as ${code("Console", "type")} directly.` },
          { find: "class", theory: say`Declares a class: a container for methods.` },
          { find: "Main", label: "Entry point", theory: say`Where the program starts.` },
          { find: 'Console.WriteLine("Hello");', label: "Statement", term: "A complete instruction", role: "range", theory: say`Writes Hello when the program runs.` },
        ],
      },
    ],
    sections: [{ heading: "Top-level statements", body: [say`In a modern project, a file containing just ${code('Console.WriteLine("Hello");', "identifier")} is also a complete program.`] }],
    tryCode: 'using System;\n\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine("Hello");\n    }\n}',
  },
};

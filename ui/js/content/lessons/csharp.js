import { say, code, term } from "../../catalogues/shared/text.js";

export const csharpLessons = {
  "code-structure": {
    intro: [say`C# code is made of ${term("statements")}, each ended by ${code(";", "delimiter")}. Braces group statements into ${term("blocks")}.`],
    examples: [
      {
        code: 'if (age >= 18)\n{\n    Console.WriteLine("Adult");\n}',
        caption: say`C# style often puts each brace on its own line. The meaning is the same.`,
        annotate: [
          { find: "if", theory: say`A ${term("keyword")}: it starts a choice.` },
          { find: "age >= 18", label: "Expression", term: "Code that works out a value (a bool)", role: "range", theory: say`An ${term("expression")} produces a value.` },
          { find: "{", label: "Block starts", theory: say`A ${term("block")} groups statements.` },
          { find: 'Console.WriteLine("Adult");', label: "Statement", term: "A complete instruction", role: "range", theory: say`One complete instruction ending with ${code(";", "delimiter")}.` },
          { find: "}", label: "Block ends", theory: say`Closes the block.` },
        ],
      },
    ],
    sections: [{ heading: "Line or statement?", body: [say`${code("int a = 1; int b = 2;", "type")} is one line with two statements.`] }],
    tryCode: 'int age = 20;\n\nif (age >= 18)\n{\n    Console.WriteLine("Adult");\n}',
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

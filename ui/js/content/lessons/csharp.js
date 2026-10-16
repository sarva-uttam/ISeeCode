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
    intro: [say`A ${term("variable")} is a named place that stores a value. In C# every variable has a type, fixed when it is declared.`],
    examples: [
      {
        code: "int age = 45;",
        caption: say`The whole line is a ${term("variable declaration with initialization")}.`,
        annotate: [
          { find: "int", theory: say`In C#, ${code("int", "type")} is always a 32-bit whole number (System.Int32).` },
          { find: "age", theory: say`The chosen name. By convention, local variables use camelCase.` },
          { find: "=", theory: say`Introduces the initializer: the starting value.` },
          { find: "45", theory: say`An integer literal.` },
          { find: ";", theory: say`Ends the declaration statement. C# requires it.` },
        ],
      },
    ],
    sections: [{ heading: "var", body: [say`${code("var age = 45;", "type")} still makes an ${code("int", "type")}: the compiler infers the type from the value.`] }],
    tryCode: 'int age = 45;\ndouble height = 1.75;\nstring name = "Ana";',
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

// Stage 5D: a representative C# program through both explanation levels.
import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage, setCaret, liveMeaning } from "./helpers.mjs";

const PROGRAM = `using System;

class Program
{
    static int Twice(int n)
    {
        return n * 2;
    }

    static void Greet(string name, string greeting = "Hi")
    {
        Console.WriteLine(greeting + ", " + name);
    }

    static void Main()
    {
        int age = 45;
        double half = age / 2;
        Console.WriteLine(Twice(age));
        Greet("Ada");
        Greet("Bo", greeting: "Hello");
        Greet();
        if (age = 5)
        {
        }
        total = 1;
        int total = 0;
    }
}`;

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function load(page) {
  await freshPage(page);
  await selectLanguage(page, "C#");
  await page.locator("#codeInput").fill(PROGRAM);
  await page.locator("#codeInput").dispatchEvent("input");
}

const chips = (page) => page.locator("#liveView .component").evaluateAll((els) => els.map((el) => [el.querySelector("code").textContent, el.querySelector(".component-label").textContent]));
const card = (page, label) => page.locator(".walk-item").filter({ has: page.locator(".walk-lines", { hasText: new RegExp(`^${label}$`) }) });

test("live view: class, method names, nested arguments, parameters and named arguments", async ({ page }) => {
  const errors = trackErrors(page);
  await load(page);
  await setCaret(page, PROGRAM.indexOf("Console.WriteLine(Twice"));
  expect(await chips(page)).toEqual([["Console", "Class"], [".", "Member access"], ["WriteLine", "Method name"], ["( )", "Arguments"], ["Twice", "Method name"], ["( )", "Arguments"], ["age", "Argument"], [";", "Terminator"]]);
  await setCaret(page, PROGRAM.indexOf("Console.WriteLine(greeting"));
  expect((await chips(page)).filter(([, label]) => label === "Parameter").map(([text]) => text)).toEqual(["greeting", "name"]);
  await setCaret(page, PROGRAM.indexOf('Greet("Bo"'));
  await expect(page.locator("#liveView .state-badge")).toHaveText("Explained");
  await expect(liveMeaning(page)).toHaveText('Calls Greet, passing "Bo" and "Hello" as greeting.');
  expect(await chips(page)).toContainEqual(["greeting:", "Named argument"]);
  expect(errors).toEqual([]);
});

test("live view: a missing argument, = in an int condition and use before declaration are 'Check this'", async ({ page }) => {
  await load(page);
  await setCaret(page, PROGRAM.indexOf("Greet();"));
  await expect(page.locator("#liveView .state-badge")).toHaveText("Check this");
  await expect(liveMeaning(page)).toHaveText("Calls Greet without an argument for name. Greet (line 10) needs it, because it has no default value. C# reports an error.");
  await setCaret(page, PROGRAM.indexOf("if (age = 5)"));
  await expect(page.locator("#liveView .state-badge")).toHaveText("Check this");
  await expect(liveMeaning(page)).toHaveText("This condition stores 5 in age instead of comparing them: = assigns. age is an int, not a bool, so C# reports an error. To compare, write ==.");
  await setCaret(page, PROGRAM.indexOf("total = 1;"));
  await expect(page.locator("#liveView .state-badge")).toHaveText("Check this");
  await expect(liveMeaning(page)).toHaveText("total is declared later in this block (line 27). C# doesn't allow using a local variable before its declaration; move the declaration above this line.");
});

test("detailed walkthrough: pairing, defaults, integer division and the attention list", async ({ page }) => {
  const errors = trackErrors(page);
  await load(page);
  await setCaret(page, PROGRAM.indexOf('Greet("Ada");'));
  await page.getByRole("button", { name: "Explain", exact: true }).click();
  const ada = card(page, "Line 20");
  await ada.locator("summary", { hasText: "How it fits together" }).evaluate((s) => { s.parentElement.open = true; });
  await expect(ada).toContainText('"Ada" → name');
  await expect(ada).toContainText('greeting is left out, so it uses its default value ("Hi").');
  const half = card(page, "Line 18");
  await half.locator("summary", { hasText: "How it fits together" }).evaluate((s) => { s.parentElement.open = true; });
  await expect(half).toContainText("age / 2 divides two whole numbers, so C# uses integer division");
  await expect(card(page, "Line 19").locator(".components-table")).toContainText("Argument 1 of the call to Twice, given to the parameter n.");
  const attention = page.locator('section[aria-labelledby="attTitle"]');
  for (const line of ["Line 22", "Lines 23–24", "Line 26"]) await expect(attention).toContainText(line);
  await expect(attention).not.toContainText("Line 20");
  expect(errors).toEqual([]);
});

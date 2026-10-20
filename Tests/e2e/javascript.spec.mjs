// Stage 5C: a representative JavaScript program through both explanation levels.
import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage, setCaret, liveMeaning } from "./helpers.mjs";

const PROGRAM = `let count = 0;

function greet(person, greeting = "Hi") {
  const message = greeting + ", " + person;
  return message;
}

console.log(greet("Ada"));
greet();
if (count = 1) {
  count++;
}
{
  console.log(count);
  let count = 5;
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
  await selectLanguage(page, "JavaScript");
  await page.locator("#codeInput").fill(PROGRAM);
  await page.locator("#codeInput").dispatchEvent("input");
}

const chips = (page) => page.locator("#liveView .component").evaluateAll((els) => els.map((el) => [el.querySelector("code").textContent, el.querySelector(".component-label").textContent]));
const card = (page, label) => page.locator(".walk-item").filter({ has: page.locator(".walk-lines", { hasText: new RegExp(`^${label}$`) }) });

test("live view: parameters, nested call arguments, missing argument without a false error", async ({ page }) => {
  const errors = trackErrors(page);
  await load(page);
  await setCaret(page, PROGRAM.indexOf("const message"));
  expect(await chips(page)).toEqual([["const", "Declaration"], ["message", "Identifier"], ["=", "Introduces initializer"], ["greeting", "Parameter"], ["+", "Addition"], ['", "', "Literal"], ["+", "Addition"], ["person", "Parameter"], [";", "Terminator"]]);
  await setCaret(page, PROGRAM.indexOf("console.log(greet"));
  expect((await chips(page)).slice(4, 7)).toEqual([["greet", "Function name"], ["( )", "Arguments"], ['"Ada"', "Argument"]]);
  await setCaret(page, PROGRAM.indexOf("greet();"));
  await expect(page.locator("#liveView .state-badge")).toHaveText("Explained");
  await expect(liveMeaning(page)).toHaveText("Calls greet.");
  expect(errors).toEqual([]);
});

test("live view: = in a condition and the temporal dead zone are 'Check this'", async ({ page }) => {
  await load(page);
  await setCaret(page, PROGRAM.indexOf("if (count"));
  await expect(page.locator("#liveView .state-badge")).toHaveText("Check this");
  await expect(liveMeaning(page)).toHaveText("This condition stores 1 in count instead of comparing them: = assigns. To compare, write === (or ==).");
  await setCaret(page, PROGRAM.indexOf("  console.log(count)") + 2);
  await expect(page.locator("#liveView .state-badge")).toHaveText("Check this");
  await expect(liveMeaning(page)).toHaveText("count is declared with let later in this block (line 15). Using it before that line runs is an error (ReferenceError).");
});

test("detailed walkthrough: undefined parameters, defaults, pairing and undefined return", async ({ page }) => {
  const errors = trackErrors(page);
  await load(page);
  await setCaret(page, PROGRAM.indexOf("greet();"));
  await page.getByRole("button", { name: "Explain", exact: true }).click();
  const call = card(page, "Line 9");
  await call.locator("summary", { hasText: "How it fits together" }).evaluate((s) => { s.parentElement.open = true; });
  await expect(call).toContainText("No argument is given for person, so that parameter is undefined inside the function. JavaScript allows this.");
  await expect(call).toContainText("greeting uses its default value.");
  await expect(card(page, "Line 8").locator(".components-table")).toContainText("Argument 1 of the call to greet, given to the parameter person.");
  const attention = page.locator('section[aria-labelledby="attTitle"]');
  for (const line of ["Line 10", "Line 14"]) await expect(attention).toContainText(line);
  await expect(attention).not.toContainText("Line 9");
  expect(errors).toEqual([]);
});

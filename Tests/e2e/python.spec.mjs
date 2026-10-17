// Stage 5B: a representative Python program through both explanation levels.
import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage, setCaret, liveMeaning } from "./helpers.mjs";

const PROGRAM = `count = 0

def greet(person, greeting="Hi"):
    message = greeting + ", " + person
    return message

def bump():
    count = count + 1

print(greet("Ada"))
greet()
if count = 1:
    pass`;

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
  await selectLanguage(page, "Python");
  await page.locator("#codeInput").fill(PROGRAM);
  await page.locator("#codeInput").dispatchEvent("input");
}

const chips = (page) => page.locator("#liveView .component").evaluateAll((els) => els.map((el) => [el.querySelector("code").textContent, el.querySelector(".component-label").textContent]));
const card = (page, label) => page.locator(".walk-item").filter({ has: page.locator(".walk-lines", { hasText: new RegExp(`^${label}$`) }) });

test("live view: parameters inside the body, nested call arguments", async ({ page }) => {
  const errors = trackErrors(page);
  await load(page);
  await setCaret(page, PROGRAM.indexOf("message ="));
  expect(await chips(page)).toEqual([["message", "Name"], ["=", "Assignment"], ["greeting", "Parameter"], ["+", "Addition"], ['", "', "Literal"], ["+", "Addition"], ["person", "Parameter"]]);
  await page.locator('#liveView .component[data-part="2"]').click();
  await expect(page.locator("#liveView .component-detail")).toContainText("Uses the parameter greeting of the function greet (line 3)");

  await setCaret(page, PROGRAM.indexOf("print(greet"));
  await expect(liveMeaning(page)).toHaveText('Prints the result of greet("Ada"), then starts a new line.');
  expect(await chips(page)).toEqual([["print", "Built-in function"], ["( )", "Arguments"], ["greet", "Function name"], ["( )", "Arguments"], ['"Ada"', "Argument"]]);
  expect(errors).toEqual([]);
});

test("live view: Python-specific checks (local name, missing argument, = in a condition)", async ({ page }) => {
  await load(page);
  for (const [needle, text] of [
    ["count = count", "count is assigned in this function, so Python treats it as a local name here. The right side reads it before it has a value, which is an error (UnboundLocalError)."],
    ["greet()", "Calls greet without a value for person, a parameter of greet (line 3) with no default."],
    ["if count", "In Python, = can't be used in a condition: this line is a syntax error. To compare, write ==."],
  ]) {
    await setCaret(page, PROGRAM.indexOf(needle));
    await expect(page.locator("#liveView .state-badge")).toHaveText("Check this");
    await expect(liveMeaning(page)).toHaveText(text);
  }
});

test("detailed walkthrough: pairing, local-versus-global, block ends and None", async ({ page }) => {
  const errors = trackErrors(page);
  await load(page);
  await setCaret(page, PROGRAM.indexOf("print(greet"));
  await page.getByRole("button", { name: "Explain", exact: true }).click();
  await expect(card(page, "Line 10").locator(".components-table")).toContainText("Argument 1 of the call to greet, given to the parameter person.");
  await card(page, "Line 8").locator("summary", { hasText: "How it fits together" }).click();
  await expect(card(page, "Line 8")).toContainText("To change the global one, start the function with global count.");
  await card(page, "Line 7").locator("summary", { hasText: "How it fits together" }).click();
  await expect(card(page, "Line 7")).toContainText("gives back None");
  await expect(page.locator(".block-end").first()).toHaveText("End of the indented block of the Function definition (def) on line 3.");
  const attention = page.locator('section[aria-labelledby="attTitle"]');
  for (const line of ["Line 8", "Line 11", "Line 12"]) await expect(attention).toContainText(line);
  expect(errors).toEqual([]);
});

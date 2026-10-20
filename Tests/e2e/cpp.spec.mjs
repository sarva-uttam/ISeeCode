// Stage 5A: a representative C++ program through both explanation levels.
import { test, expect } from "@playwright/test";
import { freshPage, setCaret, liveMeaning } from "./helpers.mjs";

const PROGRAM = `#include <iostream>
using namespace std;

int add(int a, int b) {
    int total = a + b;
    return total;
}

int main() {
    int x = 1;
    int sum = add(x, 2);
    if (sum = 3) {
        cout << sum << endl;
    }
    add(sum);
    return 0;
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
  await page.locator("#codeInput").fill(PROGRAM);
  await page.locator("#codeInput").dispatchEvent("input");
}

const chips = (page) => page.locator("#liveView .component").evaluateAll((els) => els.map((el) => [el.querySelector("code").textContent, el.querySelector(".component-label").textContent]));
const card = (page, label) => page.locator(".walk-item").filter({ has: page.locator(".walk-lines", { hasText: new RegExp(`^${label}$`) }) });

test("live view: parameters, function names and arguments are named in context", async ({ page }) => {
  const errors = trackErrors(page);
  await freshPage(page);
  await load(page);
  await setCaret(page, PROGRAM.indexOf("int total"));
  expect(await chips(page)).toEqual([["int", "Type"], ["total", "Identifier"], ["=", "Introduces initializer"], ["a", "Parameter"], ["+", "Addition"], ["b", "Parameter"], [";", "Terminator"]]);
  await page.locator('#liveView .component[data-part="3"]').click();
  await expect(page.locator("#liveView .component-detail")).toContainText("Uses the parameter a of the function add (line 4)");
  // Hovering the parameter highlights that same token in the editor.
  await page.locator('#liveView .component[data-part="3"]').hover();
  await expect(page.locator("#codeOverlay .tok.is-linked")).toHaveText(["a"]);
  const linked = await page.locator("#codeOverlay .tok.is-linked").evaluate((el) => el.dataset.token);
  const expected = await page.evaluate((offset) => window.__iseecode.analysis.tokens.find((t) => t.start === offset).index, PROGRAM.indexOf("a + b"));
  expect(Number(linked)).toBe(expected);

  await setCaret(page, PROGRAM.indexOf("int sum"));
  expect(await chips(page)).toEqual([["int", "Type"], ["sum", "Identifier"], ["=", "Introduces initializer"], ["add", "Function name"], ["( )", "Arguments"], ["x", "Argument"], [",", "Separator"], ["2", "Argument"], [";", "Terminator"]]);
  expect(errors).toEqual([]);
});

test("live view flags = in a condition and a wrong argument count as 'Check this'", async ({ page }) => {
  await freshPage(page);
  await load(page);
  await setCaret(page, PROGRAM.indexOf("if (sum"));
  await expect(page.locator("#liveView .state-badge")).toHaveText("Check this");
  await expect(liveMeaning(page)).toHaveText("This condition stores 3 in sum instead of comparing them: = assigns. To compare, write ==.");
  await setCaret(page, PROGRAM.indexOf("add(sum)"));
  await expect(page.locator("#liveView .state-badge")).toHaveText("Check this");
  await expect(liveMeaning(page)).toHaveText("Calls add with 1 argument, but add (line 4) has 2 parameters: a and b.");
});

test("detailed walkthrough: call pairing, parameter links and honest checks", async ({ page }) => {
  const errors = trackErrors(page);
  await freshPage(page);
  await load(page);
  await setCaret(page, PROGRAM.indexOf("int sum"));
  await page.getByRole("button", { name: "Explain", exact: true }).click();
  const decl = card(page, "Line 11");
  await expect(decl.locator(".components-table")).toContainText("Argument 1 of the call to add, given to the parameter a.");
  await expect(decl.locator(".components-table")).toContainText("Argument 2 of the call to add, given to the parameter b.");
  await expect(card(page, "Line 5").locator(".walk-quick")).toHaveText("Creates a whole-number variable called total, starting with the result of a + b.");
  await expect(card(page, "Line 12")).toHaveClass(/state-malformed/);
  await card(page, "Line 12").locator("summary", { hasText: "How it fits together" }).click();
  await expect(card(page, "Line 12")).toContainText("any value other than 0 counts as true");
  const attention = page.locator('section[aria-labelledby="attTitle"]');
  await expect(attention).toContainText("Line 12");
  await expect(attention).toContainText("Line 15");
  // Nothing claims output from running.
  await expect(card(page, "Line 13")).toContainText("it has not run the program");
  expect(errors).toEqual([]);
});

# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: tests\playwright\04-clear-editor.spec.js >> clear button resets editor content
- Location: tests\playwright\04-clear-editor.spec.js:3:1

# Error details

```
Error: expect(locator).toHaveValue(expected) failed

Locator:  locator('textarea, [contenteditable="true"]').first()
Expected: ""
Received: "print(\"test\")"
Timeout:  5000ms

Call log:
  - Expect "toHaveValue" with timeout 5000ms
  - waiting for locator('textarea, [contenteditable="true"]').first()
    14 × locator resolved to <textarea id="codeInput" spellcheck="false" class="code-input code-input--with-lines" placeholder="let age = 20;↵↵if (age >= 18) {↵  print("Adult");↵}"></textarea>
       - unexpected value "print("test")"

```

```yaml
- textbox "Code input":
  - /placeholder: "let age = 20;\n\nif (age >= 18) {\n  print(\"Adult\");\n}"
  - text: print("test")
```

# Test source

```ts
  1  | const { test, expect } = require('@playwright/test');
  2  | 
  3  | test('clear button resets editor content', async ({ page }) => {
  4  |   await page.goto('http://127.0.0.1:5500/index.html');
  5  | 
  6  |   const editor = page.locator('textarea, [contenteditable="true"]').first();
  7  |   await editor.fill('print("test")');
  8  | 
  9  |   await page.getByRole('button', { name: /clear/i }).click();
  10 | 
  11 |   const tagName = await editor.evaluate(el => el.tagName.toLowerCase());
  12 | 
  13 |   if (tagName === 'textarea') {
> 14 |     await expect(editor).toHaveValue('');
     |                          ^ Error: expect(locator).toHaveValue(expected) failed
  15 |   } else {
  16 |     await expect(editor).toHaveText('');
  17 |   }
  18 | });
```
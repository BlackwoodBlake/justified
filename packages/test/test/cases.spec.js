/**
 * cases.spec.js: the helpers against small pages written here, for cases
 * the live examples do not show, such as patterns found in apps built by
 * agents. Each page is set with `page.setContent`, so these tests need no
 * Storybook build beyond the server Playwright starts anyway.
 */
import { expect, test } from "@playwright/test";

import { expectAnnounced, JustifiedFinding } from "../index.js";

/** A form whose error sits in the field's description, shown after a press on Send. */
const form = (/** @type {{ focus: boolean }} */ { focus }) => `
  <form id="f" novalidate>
    <label for="email">Email address</label>
    <input id="email" aria-describedby="email-error">
    <p id="email-error"></p>
    <button>Send invitation</button>
  </form>
  <script>
    document.getElementById("f").addEventListener("submit", (event) => {
      event.preventDefault();
      setTimeout(() => {
        const input = document.getElementById("email");
        document.getElementById("email-error").textContent = "Error: enter an email address, such as ana@example.com.";
        input.setAttribute("aria-invalid", "true");
        ${focus ? "input.focus();" : ""}
      }, 50);
    });
  </script>`;

const send = (/** @type {import("@playwright/test").Page} */ page) => () =>
  page.getByRole("button", { name: "Send invitation" }).click();

test.describe("FBK-004 expectAnnounced", () => {
  test("an error in the description of a field that focus moves to is left alone", async ({ page }) => {
    await page.setContent(form({ focus: true }));
    await expectAnnounced(page, "enter an email address", { action: send(page) });
  });

  test("the same error without the focus move is reported", async ({ page }) => {
    await page.setContent(form({ focus: false }));
    const error = await expectAnnounced(page, "enter an email address", { action: send(page) }).catch((e) => e);
    expect(error).toBeInstanceOf(JustifiedFinding);
    expect(error.ruleId).toBe("FBK-004");
  });

  test("a message in a list that was added whole is quoted on its own", async ({ page }) => {
    await page.setContent(`
      <p aria-live="polite" id="count"></p>
      <div id="list"></div>
      <button onclick="
        document.getElementById('count').textContent = '1 uploading, 1 failed.';
        document.getElementById('list').innerHTML =
          '<ul><li>receipt.png Uploading 10%</li><li>scan.pdf File is larger than 10 MB.</li></ul>';
      ">Upload files</button>`);
    const error = await expectAnnounced(page, "larger than 10 MB", {
      action: () => page.getByRole("button", { name: "Upload files" }).click(),
    }).catch((e) => e);
    expect(error).toBeInstanceOf(JustifiedFinding);
    expect(error.message).toContain('li "scan.pdf File is larger than 10 MB."');
    expect(error.message).not.toContain("receipt.png");
  });
});

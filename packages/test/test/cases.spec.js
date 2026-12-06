/**
 * cases.spec.js: the helpers against small pages written here, for cases
 * the live examples do not show, such as patterns found in apps built by
 * agents. Each page is set with `page.setContent`, so these tests need no
 * Storybook build beyond the server Playwright starts anyway.
 */
import { expect, test } from "@playwright/test";

import {
  expectAnnounced,
  expectFocusAfterRemoval,
  expectNoContextChangeOnInput,
  JustifiedFinding,
  JustifiedUsageError,
} from "../index.js";

/** A form whose error sits in the field's description, shown after a press on Send. */
const form = (/** @type {{ focus: boolean, when?: "later" | "at once" | "microtask" }} */ { focus, when = "later" }) => `
  <form id="f" novalidate>
    <label for="email">Email address</label>
    <input id="email" aria-describedby="email-error">
    <p id="email-error"></p>
    <button>Send invitation</button>
  </form>
  <script>
    document.getElementById("f").addEventListener("submit", (event) => {
      event.preventDefault();
      const show = () => {
        const input = document.getElementById("email");
        document.getElementById("email-error").textContent = "Error: enter an email address, such as ana@example.com.";
        input.setAttribute("aria-invalid", "true");
        ${focus ? "input.focus();" : ""}
      };
      ${when === "at once" ? "show();" : when === "microtask" ? "Promise.resolve().then(show);" : "setTimeout(show, 50);"}
    });
  </script>`;

const send = (/** @type {import("@playwright/test").Page} */ page) => () =>
  page.getByRole("button", { name: "Send invitation" }).click();

test.describe("FBK-004 expectAnnounced", () => {
  test("an error in the description of a field that focus moves to is left alone", async ({ page }) => {
    await page.setContent(form({ focus: true }));
    await expectAnnounced(page, "enter an email address", { action: send(page) });
  });

  for (const when of /** @type {const} */ (["at once", "microtask"])) {
    const how = when === "at once" ? "at once" : "in a microtask";
    test(`the same holds when the handler moves focus ${how}`, async ({ page }) => {
      await page.setContent(form({ focus: true, when }));
      await expectAnnounced(page, "enter an email address", { action: send(page) });
    });

    test(`an error shown ${how} without the focus move is reported`, async ({ page }) => {
      await page.setContent(form({ focus: false, when }));
      const error = await expectAnnounced(page, "enter an email address", { action: send(page) }).catch((e) => e);
      expect(error).toBeInstanceOf(JustifiedFinding);
    });
  }

  test("a pressed button that changes its own text is not a focus move", async ({ page }) => {
    await page.setContent(`<button onclick="this.textContent = 'Saved to drafts'">Save draft</button>`);
    const error = await expectAnnounced(page, "Saved to drafts", {
      action: () => page.getByRole("button", { name: "Save draft" }).click(),
    }).catch((e) => e);
    expect(error).toBeInstanceOf(JustifiedFinding);
    expect(error.ruleId).toBe("FBK-004");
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

test.describe("KBD-004 expectFocusAfterRemoval", () => {
  const clear = (/** @type {import("@playwright/test").Page} */ page) => page.getByRole("button", { name: "Clear filters" });

  test("a button hidden with the hidden attribute, focus left behind, is reported", async ({ page }) => {
    await page.setContent(`<h2 tabindex="-1">Recipes</h2><button onclick="this.hidden = true">Clear filters</button>`);
    const error = await expectFocusAfterRemoval(clear(page)).catch((e) => e);
    expect(error).toBeInstanceOf(JustifiedFinding);
    expect(error.ruleId).toBe("KBD-004");
    expect(error.message).toContain("This is a guideline");
  });

  test("focus set a moment after the removal passes", async ({ page }) => {
    await page.setContent(`<h2 tabindex="-1">Recipes</h2><button onclick="
      this.remove();
      setTimeout(() => document.querySelector('h2').focus(), 200);
    ">Clear filters</button>`);
    await expectFocusAfterRemoval(clear(page));
  });

  test("a button made unavailable but still shown is not a removal", async ({ page }) => {
    await page.setContent(`<button onclick="this.setAttribute('aria-disabled', 'true')">Clear filters</button>`);
    const error = await expectFocusAfterRemoval(clear(page)).catch((e) => e);
    expect(error).toBeInstanceOf(JustifiedUsageError);
  });

  test("a dialog that opens is left to DLG-006", async ({ page }) => {
    await page.setContent(`<dialog><button>Close</button></dialog><button onclick="
      this.remove();
      document.querySelector('dialog').showModal();
    ">Clear filters</button>`);
    const error = await expectFocusAfterRemoval(clear(page)).catch((e) => e);
    expect(error).toBeInstanceOf(JustifiedUsageError);
    expect(error.message).toContain("expectFocusReturns");
  });

  test("a move to another address is left alone", async ({ page }) => {
    await page.goto("/iframe.html");
    await page.setContent(`<button onclick="this.remove(); history.pushState(null, '', '/elsewhere')">Clear filters</button>`);
    await expectFocusAfterRemoval(clear(page));
  });
});

test.describe("FRM-012a expectNoContextChangeOnInput", () => {
  const sort = (/** @type {string} */ onchange) => `
    <label for="sort">Sort by</label>
    <select id="sort" onchange="${onchange}"><option>Newest</option><option>Oldest</option></select>
    <ul id="list"><li>Rye bread</li></ul>`;

  test("a change that loads the page again at the same address is reported", async ({ page }) => {
    await page.goto("/iframe.html");
    await page.setContent(sort("location.reload()"));
    const error = await expectNoContextChangeOnInput(page.getByLabel("Sort by")).catch((e) => e);
    expect(error).toBeInstanceOf(JustifiedFinding);
    expect(error.ruleId).toBe("FRM-012a");
    expect(error.message).toContain("loaded the page again");
  });

  test("a change in place passes", async ({ page }) => {
    await page.goto("/iframe.html");
    await page.setContent(sort("document.getElementById('list').append(document.createElement('li'))"));
    await expectNoContextChangeOnInput(page.getByLabel("Sort by"));
  });
});

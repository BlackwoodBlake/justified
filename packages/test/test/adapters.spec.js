/**
 * adapters.spec.js: the Radix and the Base UI versions of the components
 * behave alike.
 *
 * examples/stories/adapters/both-libraries.stories.tsx builds the same page
 * twice, once with each library. Every check below runs on both. A check that
 * passes on one and fails on the other is a fault in that version, not in
 * the check.
 */
import { expect, test } from "@playwright/test";

import { expectFocusInside, expectFocusReturns } from "../index.js";

/** @typedef {import("@playwright/test").Page} Page */

const LIBRARIES = {
  Radix: "components-radix-and-base-ui--radix",
  "Base UI": "components-radix-and-base-ui--base-ui",
};

/** @param {Page} page @param {string} id */
const open = async (page, id) => {
  await page.goto(`/iframe.html?id=${id}&viewMode=story`);
  await page.getByRole("heading", { name: "Dialogs" }).waitFor();
};

const button = (/** @type {Page} */ page, /** @type {string} */ name) => page.getByRole("button", { name, exact: true });

for (const [library, id] of Object.entries(LIBRARIES)) {
  test.describe(library, () => {
    test("dialog: focus starts after the close icon, stays inside and returns", async ({ page }) => {
      await open(page, id);
      const trigger = button(page, "Rename project");
      await trigger.focus();
      await page.keyboard.press("Enter");
      const dialog = page.getByRole("dialog", { name: "Rename project" });
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAttribute("aria-modal", "true");
      await expect(dialog).toHaveAccessibleDescription("The new name shows for everyone on the team.");
      await expect(dialog.getByLabel("Project name")).toBeFocused();
      await expectFocusInside(dialog);
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();

      await expectFocusReturns(trigger, { close: (d) => d.getByRole("button", { name: "Cancel" }).first().click() });
      await expectFocusReturns(trigger, { close: (d) => d.getByRole("button", { name: "Rename project" }).click() });
      await expect(page.getByTestId("log")).toHaveText("Project renamed.");
    });

    test("dialog: a press on the backdrop closes it, as Cancel does", async ({ page }) => {
      await open(page, id);
      await button(page, "Rename project").click();
      const dialog = page.getByRole("dialog", { name: "Rename project" });
      await expect(dialog).toBeVisible();
      await page.mouse.click(5, 5);
      await expect(dialog).toBeHidden();
      await expect(page.getByTestId("log")).toHaveText("Nothing yet.");
    });

    test("dialog: opened without a trigger, focus returns to the button that opened it", async ({ page }) => {
      await open(page, id);
      await expectFocusReturns(button(page, "Write a note"));
    });

    test("dialog over a dialog: the one beneath is inert, and focus returns into it", async ({ page }) => {
      await open(page, id);
      await button(page, "Rename project").click();
      const first = page.getByRole("dialog", { name: "Rename project" });
      const remove = first.getByRole("button", { name: "Delete project" });
      await remove.focus();
      await page.keyboard.press("Enter");
      const confirm = page.getByRole("alertdialog", { name: "Delete project?" });
      await expect(confirm).toBeVisible();
      await expect(confirm.getByRole("button", { name: "Cancel" })).toBeFocused();
      await expect(page.locator('[data-slot="dialog-content"]')).toHaveJSProperty("inert", true);
      await expectFocusInside(confirm);

      await page.keyboard.press("Escape");
      await expect(confirm).toBeHidden();
      await expect(first).toBeVisible();
      await expect(page.locator('[data-slot="dialog-content"]')).toHaveJSProperty("inert", false);
      await expect(remove).toBeFocused();
    });

    test("alert dialog: starts on Cancel, the backdrop leaves it open, the action runs and closes it", async ({ page }) => {
      await open(page, id);
      const trigger = button(page, "Archive invoices");
      await trigger.click();
      const confirm = page.getByRole("alertdialog", { name: "Archive 12 invoices?" });
      await expect(confirm).toBeVisible();
      await expect(confirm).toHaveAccessibleDescription("Archived invoices leave the list but stay searchable.");
      await expect(confirm.getByRole("button", { name: "Cancel" })).toBeFocused();
      // The footer keeps the order of the code: Cancel first, the action last.
      await expect(confirm.getByRole("button")).toHaveText(["Cancel", "Archive invoices"]);

      await page.mouse.click(5, 5);
      await expect(confirm).toBeVisible();

      await confirm.getByRole("button", { name: "Archive invoices" }).click();
      await expect(confirm).toBeHidden();
      await expect(page.getByTestId("log")).toHaveText("Invoices archived.");
      await expect(trigger).toBeFocused();

      await expectFocusReturns(trigger, { close: (d) => d.getByRole("button", { name: "Cancel" }).click() });
    });

    test("tooltip: opens on keyboard focus, closes with Escape and stays while hovered", async ({ page }) => {
      await open(page, id);
      const trigger = button(page, "Share");
      await trigger.focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await expect(trigger).toBeFocused();
      const tip = page.getByText("Anyone with the link can view").first();
      await expect(tip).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(tip).toBeHidden();
      await expect(trigger).toBeFocused();

      await page.mouse.move(0, 0);
      await trigger.hover();
      await expect(tip).toBeVisible();
      const box = await tip.boundingBox();
      if (!box) throw new Error("no tooltip box");
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 5 });
      await page.waitForTimeout(400);
      await expect(tip).toBeVisible();
    });

    test("hover card: opens on keyboard focus and closes with Escape", async ({ page }) => {
      await open(page, id);
      const link = page.getByRole("link", { name: "Robin Ek" });
      await button(page, "Share").focus();
      await page.keyboard.press("Tab");
      await expect(link).toBeFocused();
      const card = page.getByText("Robin Ek, project lead since March.");
      await expect(card).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(card).toBeHidden();
    });

    for (const reducedMotion of /** @type {const} */ (["no-preference", "reduce"])) {
      test(`dialog: appears with the theme's motion and ends visible (${reducedMotion} motion)`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion });
        await open(page, id);
        // Samples the dialog's scale and opacity on every frame from the moment it exists.
        await page.evaluate(() => {
          const w = /** @type {any} */ (window);
          w.samples = [];
          const tick = () => {
            const d = document.querySelector("[role=dialog]");
            if (d) {
              const cs = getComputedStyle(d);
              w.samples.push([cs.scale === "none" ? 1 : parseFloat(cs.scale), Number(cs.opacity)]);
            }
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
        await button(page, "Rename project").click();
        await expect(page.getByRole("dialog", { name: "Rename project" })).toBeVisible();
        await page.waitForTimeout(600);
        /** @type {[number, number][]} */
        const samples = await page.evaluate(() => /** @type {any} */ (window).samples);
        expect(samples.length).toBeGreaterThan(3);
        // VIS-006: it always ends on its final, visible state.
        expect(samples.at(-1)).toEqual([1, 1]);
        // The fade stays in both cases; the growth only when the person has not asked for less motion.
        expect(Math.min(...samples.map(([, o]) => o))).toBeLessThan(1);
        const smallest = Math.min(...samples.map(([s]) => s));
        if (reducedMotion === "reduce") expect(smallest).toBe(1);
        else expect(smallest).toBeLessThan(0.99);
      });
    }

    test("checkbox and switch: named by their label, which toggles them, with hint and error wired", async ({ page }) => {
      await open(page, id);
      const weekly = page.getByRole("checkbox", { name: "Email me a weekly summary" });
      await expect(weekly).toHaveAccessibleDescription("Sent on Mondays.");
      await expect(weekly).not.toBeChecked();
      await page.getByText("Email me a weekly summary").click();
      await expect(weekly).toBeChecked();
      await weekly.focus();
      await page.keyboard.press("Space");
      await expect(weekly).not.toBeChecked();

      const terms = page.getByRole("checkbox", { name: "Accept the terms" });
      await expect(terms).toHaveAttribute("aria-invalid", "true");
      await expect(terms).toHaveAttribute("aria-required", "true");
      await expect(terms).toHaveAccessibleDescription("Error: Accept the terms to continue.");

      const dark = page.getByRole("switch", { name: "Dark mode" });
      await expect(dark).not.toBeChecked();
      await page.getByText("Dark mode").click();
      await expect(dark).toBeChecked();

      // Neither control sends the form it sits in.
      await expect(page.getByTestId("sent")).toHaveText("Sent 0 times.");
    });

    test("radio group: named by the legend, arrow keys choose", async ({ page }) => {
      await open(page, id);
      const group = page.getByRole("radiogroup", { name: "Delivery" });
      await expect(group).toHaveAccessibleDescription("Choose one.");
      const standard = group.getByRole("radio", { name: "Standard" });
      await expect(standard).toBeChecked();
      await standard.focus();
      // Held as a person holds a key: Radix chooses the option only while the arrow is still down.
      await page.keyboard.down("ArrowDown");
      await page.waitForTimeout(50);
      await page.keyboard.up("ArrowDown");
      const express = group.getByRole("radio", { name: "Express" });
      await expect(express).toBeFocused();
      await expect(express).toBeChecked();
      await expect(standard).not.toBeChecked();
      await page.getByText("Pick up").click();
      await expect(group.getByRole("radio", { name: "Pick up" })).toBeChecked();
      await expect(page.getByTestId("sent")).toHaveText("Sent 0 times.");
    });

    test("button: does not send the form it sits in", async ({ page }) => {
      await open(page, id);
      await button(page, "Preview").click();
      await expect(page.getByTestId("sent")).toHaveText("Sent 0 times.");
    });

    // The theme builder's densities scale the spacing unit (--space-unit, Tailwind's --spacing): compact 0.875,
    // normal 1, spacious 1.125. A 24 by 24 px square must fit inside what responds to the pointer at each (ACT-006).
    for (const [density, unit] of Object.entries({ compact: "0.21875rem", normal: "0.25rem", spacious: "0.28125rem" })) {
      test(`targets: every control keeps 24 by 24 px at ${density} density`, async ({ page }) => {
        await open(page, id);
        await page.addStyleTag({ content: `:root { --space-unit: ${unit}; }` });
        const controls = page.locator("#storybook-root").getByRole(/** @type {any} */ ("button")).or(page.locator("#storybook-root [role=checkbox], #storybook-root [role=radio], #storybook-root [role=switch], #storybook-root input:not([type=hidden]):not([aria-hidden=true])"));
        const sizes = await controls.evaluateAll((els) =>
          els
            .filter((el) => el.getClientRects().length > 0)
            .map((el) => {
              const r = el.getBoundingClientRect();
              const cx = r.left + r.width / 2;
              const cy = r.top + r.height / 2;
              const on = (/** @type {number} */ x, /** @type {number} */ y) => {
                const hit = document.elementFromPoint(x, y);
                return !!hit && (hit === el || el.contains(hit));
              };
              // The span that responds through the centre, each way. Hit testing works on whole
              // pixels, so a span is exact to about half a pixel: 23.5 tells 24 from 22.
              const span = (/** @type {(d: number) => [number, number]} */ at) => {
                let lo = 0;
                let hi = 0;
                while (lo < 40 && on(...at(-(lo + 0.25)))) lo += 0.25;
                while (hi < 40 && on(...at(hi + 0.25))) hi += 0.25;
                return lo + hi + 0.25;
              };
              const width = span((d) => [cx + d, cy]);
              const height = span((d) => [cx, cy + d]);
              // And no hole in the square: every point a little inside it responds.
              let holes = 0;
              for (let x = cx - 11; x <= cx + 11; x += 0.5) for (let y = cy - 11; y <= cy + 11; y += 0.5) if (!on(x, y)) holes++;
              return { name: el.getAttribute("aria-label") || el.textContent?.trim() || el.getAttribute("role") || el.tagName, width, height, holes };
            }),
        );
        expect(sizes.length).toBeGreaterThan(8);
        expect(sizes.filter((s) => s.width < 23.5 || s.height < 23.5 || s.holes > 0)).toEqual([]);
      });
    }
  });
}

test("both versions give the same accessibility tree", async ({ page }) => {
  const trees = [];
  for (const id of Object.values(LIBRARIES)) {
    await open(page, id);
    trees.push(await page.locator("#storybook-root").ariaSnapshot());
  }
  expect(trees[1]).toBe(trees[0]);
});

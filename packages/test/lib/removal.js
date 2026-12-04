/**
 * removal.js: expectFocusAfterRemoval (KBD-004).
 *
 * Focuses an element, runs the action that removes or hides it, such as a
 * press on Remove, and checks that focus then lands on an element that is
 * shown, not on the page body. Where in the page it lands takes judgement
 * (the neighbour, the result's heading) and is left to people, and so is
 * where the next Tab goes, since browsers differ there.
 *
 * Left alone, as the rule's exceptions say: a dialog (DLG-006, use
 * expectFocusReturns), a move to another address, and an element that is
 * still shown after the action, such as a control that is only made
 * unavailable (STA-005b).
 */
import { DIALOGS, install } from "./page.js";
import { JustifiedFinding, JustifiedUsageError } from "./report.js";

/** @typedef {import("@playwright/test").Locator} Locator */

const WAIT = 1000;

/**
 * Waits until `test` is true, or the time is up.
 * @param {() => Promise<boolean>} test
 * @param {number} ms
 */
async function within(test, ms) {
  const end = Date.now() + ms;
  for (;;) {
    if (await test()) return true;
    if (Date.now() > end) return false;
    await new Promise((r) => setTimeout(r, 25));
  }
}

/**
 * KBD-004. Focuses `target`, runs `action` (by default Enter on `target`)
 * and waits for `target` to be removed or hidden. Then focus must be on an
 * element that is shown, within `timeout`.
 *
 * @param {Locator} target The element that has focus and goes away, such as a Remove button.
 * @param {{
 *   action?: (target: Locator) => Promise<void>,
 *   timeout?: number,
 * }} [options]
 */
export async function expectFocusAfterRemoval(target, options = {}) {
  const page = target.page();
  const timeout = options.timeout ?? WAIT;
  await install(page);

  const element = await target.elementHandle().catch(() => null);
  if (!element) throw new JustifiedUsageError("the target is not in the page.");
  await target.focus();
  const focused = await element.evaluate((el) => globalThis.__justifiedTest.active() === el);
  if (!focused) throw new JustifiedUsageError("the target cannot take focus. Pass the control that has focus when it is removed.");

  const address = page.url();
  if (options.action) await options.action(target);
  else await page.keyboard.press("Enter");

  const gone = () => element.evaluate((el) => !el.isConnected || !globalThis.__justifiedTest.shown(el)).catch(() => true);
  if (!(await within(gone, timeout))) {
    if (page.url() !== address) return;
    throw new JustifiedUsageError(
      "the target is still shown after the action, so nothing was removed. KBD-004 is about an element that goes away; a control that is only made unavailable is STA-005b.",
    );
  }

  // The action went to another page: the browser decides where focus starts there.
  if (page.url() !== address) return;
  await install(page);

  // A dialog that opened is DLG-006's case.
  const dialog = await page.locator(DIALOGS).filter({ visible: true }).count();
  if (dialog > 0) {
    throw new JustifiedUsageError("a dialog is open after the action. Where focus goes around a dialog is DLG-006: use expectFocusReturns.");
  }

  const placed = () =>
    page.evaluate(() => {
      const t = globalThis.__justifiedTest;
      const el = t.active();
      return !t.onNothing() && !!el && t.shown(el);
    });
  if (await within(placed, timeout)) return;

  const where = await page.evaluate(() => {
    const t = globalThis.__justifiedTest;
    return t.onNothing() ? null : t.describe(t.active());
  });
  if (where) {
    throw new JustifiedFinding(
      "KBD-004",
      `after the focused element went away, focus was on ${where}, which is hidden. Move focus to a nearby element that is still shown, such as the next item or the heading of the result.`,
    );
  }
  throw new JustifiedFinding(
    "KBD-004",
    `after the focused element went away, focus was on nothing (the page body), so nothing visibly has focus and a screen reader may say nothing. Move focus to a nearby element that is still shown, such as the next item or the heading of the result.`,
  );
}

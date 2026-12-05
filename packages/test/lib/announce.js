/**
 * announce.js: expectAnnounced (FBK-004).
 *
 * Runs the action, waits for new text that matches, and checks that the
 * element it appears in sits in a live region: `role="status"`, `"alert"`
 * or `"log"`, an `aria-live` other than "off", or an `output` element.
 *
 * A message reached by moving focus, such as one in a dialog that takes
 * focus, one that gets focus itself, or an error in the description of a
 * field that focus moves to, is not a status message, and the
 * rule does not apply; the helper then checks nothing. Focus counts as
 * moved when it sits somewhere else than before the action, and not on the
 * control the action pressed or typed in. Whether "alert" or
 * "polite" fits the message is our own advice, not the rule, and is not
 * checked.
 */
import { install } from "./page.js";
import { JustifiedFinding, JustifiedUsageError, quote } from "./report.js";

/** @typedef {import("@playwright/test").Page} Page */

/**
 * @param {Page} page
 * @param {string | RegExp} text The message, or part of it. Only text that appears or changes after the action counts.
 * @param {{ action?: () => Promise<void>, timeout?: number }} [options]
 */
export async function expectAnnounced(page, text, options = {}) {
  const timeout = options.timeout ?? 5000;
  await install(page);
  const match = typeof text === "string" ? { text } : { source: text.source, flags: text.flags };

  await page.evaluate(() => {
    const changed = new Set();
    const observer = new MutationObserver((records) => {
      // Only elements whose own text changed, or that were added, count; not a parent that got a new child.
      for (const r of records) {
        if (r.type === "characterData") {
          if (r.target.parentElement) changed.add(r.target.parentElement);
          continue;
        }
        for (const n of r.addedNodes) {
          if (n instanceof Element) changed.add(n);
          else if (n.nodeType === Node.TEXT_NODE && r.target instanceof Element) changed.add(r.target);
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    // Focus is read before the action, so a move the action's own handler makes at once is seen.
    // The controls the action presses or types in are noted: focus landing on them is not a move
    // to the message.
    const acted = new Set();
    const note = (/** @type {Event} */ event) => {
      if (event.target instanceof Element) acted.add(event.target);
    };
    document.addEventListener("click", note, true);
    document.addEventListener("keydown", note, true);
    const stop = () => {
      observer.disconnect();
      document.removeEventListener("click", note, true);
      document.removeEventListener("keydown", note, true);
    };
    globalThis.__justifiedTestChanged = { changed, stop, acted, focus: globalThis.__justifiedTest.active() };
  });

  if (options.action) await options.action();

  const found = await page
    .waitForFunction(
      (m) => {
        const words = (/** @type {Element} */ el) => (el.textContent ?? "").replace(/\s+/g, " ").trim();
        const test = m.text !== undefined ? (s) => s.includes(m.text) : (s) => new RegExp(m.source, m.flags).test(s);
        const hits = [...globalThis.__justifiedTestChanged.changed].filter((el) => el.isConnected && test(words(el)));
        if (hits.length === 0) return false;
        // The smallest element that holds the whole message, also inside an element that was added whole.
        hits.sort((a, b) => words(a).length - words(b).length);
        let el = hits[0];
        for (let inner = el; inner; ) {
          el = inner;
          inner = [...el.children].find((child) => test(words(child)));
        }
        const state = globalThis.__justifiedTestChanged;
        state.stop();
        const t = globalThis.__justifiedTest;
        const now = t.active();
        const onActed = !!now && [...state.acted].some((target) => target === now || now.contains(target));
        const moved = now !== state.focus && !onActed;
        const holder = now?.closest?.('[role="dialog"], [role="alertdialog"], dialog');
        // A field that focus moved to reads out what it points to, such as an error in its description.
        const pointsTo = ["aria-describedby", "aria-errormessage", "aria-labelledby"]
          .flatMap((name) => (now?.getAttribute?.(name) ?? "").split(/\s+/))
          .map((id) => (id ? document.getElementById(id) : null))
          .some((ref) => !!ref && (ref.contains(el) || el.contains(ref)));
        const byFocus =
          moved && !!now && (el.contains(now) || now.contains(el) || (!!holder && holder.contains(el)) || pointsTo);
        const live = el.closest(
          '[role="status"], [role="alert"], [role="log"], [aria-live="polite"], [aria-live="assertive"], output',
        );
        return { text: words(el), byFocus, live: !!live, where: t.describe(el) };
      },
      match,
      { timeout, polling: 25 },
    )
    .then((h) => h.jsonValue())
    .catch(() => null);

  if (!found) {
    throw new JustifiedUsageError(`no new text matching ${quote(String(text))} appeared within ${timeout} ms.`);
  }
  if (found.byFocus) return;
  if (!found.live) {
    throw new JustifiedFinding(
      "FBK-004",
      `the message ${quote(found.text)} appeared in ${found.where} with no live role around it, so a screen reader does not announce it. Put it in an element with role="status" or aria-live="polite" that is in the page before the message appears; keep role="alert" for an error that needs attention now.`,
    );
  }
}

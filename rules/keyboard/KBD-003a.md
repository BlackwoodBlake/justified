---
id: KBD-003a
title: Build every shortcut the product adds on a modifier key by default, and show it beside its command or in one list
short: Safe, findable shortcuts
area: keyboard
status: decided
version: "2.0.0"
verdict: unanimous
judges: { spoken: 2, agreeing: 2 }
law:
  - criterion: "2.1.1"
    name: Keyboard
    url: https://www.w3.org/TR/WCAG22/#keyboard
    relation: supports
  - criterion: "2.1.4"
    name: Character Key Shortcuts
    url: https://www.w3.org/TR/WCAG22/#character-key-shortcuts
    relation: supports
stances:
  material: { stance: supports, sources: [material-accessibility-flow, material-snackbar-accessibility] }
  apple:    { stance: supports, sources: [apple-the-menu-bar, apple-menus, apple-keyboards] }
  carbon:   { stance: silent }
  govuk:    { stance: silent }
  nngroup:  { stance: supports, sources: [nngroup-ui-copy, nngroup-user-control-and-freedom] }
replaces: [KBD-003b]
conflicts_checked: 2026-12-01
check: review
how_to_check:
  - '`useHotkeys` or `tinykeys` bound to the whole page with a single letter, digit, punctuation mark or symbol and no modifier or Shift, such as `"n"` or `"/"`, active before the person has turned single-key shortcuts on.'
  - 'A `keydown` listener on `document` or `window` that acts on a single character (`e.key.length === 1`) without requiring `e.ctrlKey`, `e.altKey`, `e.metaKey` or `e.shiftKey`, or a setting for single-key shortcuts whose starting value is on. Escape that closes an overlay does not match.'
  - 'A shortcut whose keys appear in no `Kbd`, `CommandShortcut`, `DropdownMenuShortcut`, `ContextMenuShortcut` or tooltip, and in no shortcuts list. The list may live in a help page, so look before calling it a break.'
  - 'A shortcuts list that opens only by its own key, such as `?`, with no menu item, button or link that opens it.'
  - 'Keys given only in `aria-keyshortcuts` or a `title` attribute, with nothing on screen that shows them.'
changelog:
  - version: "2.0.0"
    date: 2026-12-01
    note: Takes in KBD-003b, so the rule now also asks that shortcuts use a modifier key by default.
  - version: "1.0.0"
    date: 2026-11-26
    note: First version.
---

## Rule

A keyboard shortcut the product adds includes Ctrl, Alt, Cmd or Shift by default; a single key, such as `n` or `/`, works only after the person turns such shortcuts on, or while its own control has focus. Every shortcut is shown beside its command, such as in a menu item or tooltip, or in one list.

## Why

A key that types a character also arrives when someone types in the wrong place, brushes the keyboard or speaks to a speech input program that turns words into key presses. A shortcut that needs Ctrl, Alt or Cmd cannot fire that way, so it is safe from the start, without asking anyone to find a setting first. And a shortcut nobody knows about helps nobody: people learn keys where the command lives or in one list they can return to, which matters most to those who lean on the keyboard all day.

[WCAG 2.2, 2.1.4 Character Key Shortcuts](https://www.w3.org/TR/WCAG22/#character-key-shortcuts) asks less. It allows a single-key shortcut on from the start, if it can be turned off, changed or is bound to focus. That floor is KBD-003, a Requirement, and where both apply KBD-003 comes first. This rule raises it on the judges' verdict, not the law's. The two never pull apart: a product that follows this rule follows KBD-003 too, as long as single-key shortcuts a person turned on can be turned off again. Shift is not a modifier in these texts: Shift+N meets this rule's default but still types a character, so KBD-003 asks for a way out. No Level A or AA criterion asks that shortcuts be made known; [2.1.1 Keyboard](https://www.w3.org/TR/WCAG22/#keyboard) is met by the visible control that KBD-001 asks for. NN/g, an expert witness who does not vote, speaks to finding shortcuts only.

## Do

- In an invoicing app, Cmd+K or Ctrl+K opens the command menu, bound with `useHotkeys("mod+k", …)`. Libraries' `mod` means Cmd on a Mac and Ctrl elsewhere; `e.metaKey` alone does nothing on Windows. The button *Search* in the header opens it too (KBD-001).
- Give *New invoice* Alt+Shift+N, shown in a `DropdownMenuShortcut` at the end of its menu item and beside it in the command menu. That span sits inside the item, so give it `aria-hidden` and put the keys in `aria-keyshortcuts` on the item, keeping them out of its name. Match Alt and Option shortcuts on `e.code` (`KeyN`), because Option plus a letter types a special character on a Mac.
- Give an icon button a tooltip with its name and keys, such as "Rotate left (Alt+L)", shown on keyboard focus as well as on hover. The name itself is set on the button (ACT-001b).
- Or gather them: a dialog *Keyboard shortcuts*, opened from *Help* in the user menu, lists every shortcut grouped by area. It also holds the switch *Use single-key shortcuts*, off at first, which KBD-003 needs. Once it is on, `n` starts a new invoice, `/` focuses search and `?` may open the list, but the menu item still must.
- Shortcuts that act only inside one component, such as `j` and `k` in a list, count for finding: give the list a short hint or list them under their own heading.
- Our own advice: show Cmd on a Mac and Ctrl on Windows and Linux, and show only keys that work; shadcn's shortcut components only draw text.
- Our own advice: leave the browser's own combinations alone, such as Ctrl or Cmd with F, L, T, W or P. A page that saves its own documents may use Ctrl or Cmd+S for *Save*.
- Our own choice: prefer Ctrl, Alt or Cmd to Shift alone, so the shortcut needs none of KBD-003's ways out.

## Don't

- Ship `useHotkeys("n", newInvoice)` on from the start, even with a switch to turn it off. It meets KBD-003 but not this rule.
- Bind Alt+A and show it nowhere, so people only learn of it by accident.
- Open the list of shortcuts only by `?`, with no link to it anywhere on screen.
- Put the keys only in a `title` attribute, which never shows on keyboard focus, or only in `aria-keyshortcuts`, which reaches screen readers and nobody else.
- Name a button "Search Ctrl K", so a voice control user must say the keys to press it.
- Show ⌘S beside *Save* to everyone, or bind only `e.metaKey`, so people on Windows are left out.
- Call `preventDefault()` on Ctrl+F, so people lose find in page.

## Exceptions

- **Keys bound to focus.** Letter keys in an open `DropdownMenu`, `j` and `k` on a list's own `onKeyDown` or on a `useHotkeys` whose ref is attached to the list, and single-key tools on a drawing canvas that has focus are not page-wide shortcuts. They may be single keys.
- **Keys that are not the product's.** The browser's, the operating system's and the screen reader's own keys need no listing.
- **The standard keys of a control.** Escape in a dialog, the arrow keys in a menu, Enter in a form and typeahead in a `Select` or listbox come with the control and are not shortcuts the product adds.
- **Neighbouring rules.** A shortcut is always an extra beside a visible control (KBD-001). The legal floor for character keys is KBD-003; listing a single-key shortcut does not replace its way out.

---
id: ACT-009a
title: Build a control that goes somewhere as a link and one that acts as a button, whatever it looks like
short: Link or button by job
area: actions
status: decided
version: "2.1.0"
verdict: insufficient-evidence
judges: { spoken: 1, agreeing: 1 }
law:
  - criterion: "4.1.2"
    name: Name, Role, Value
    url: https://www.w3.org/TR/WCAG22/#name-role-value
    relation: supports
  - criterion: "2.1.1"
    name: Keyboard
    url: https://www.w3.org/TR/WCAG22/#keyboard
    relation: supports
stances:
  material: { stance: silent }
  apple:    { stance: silent }
  carbon:   { stance: supports, sources: [carbon-button, carbon-link, carbon-button-accessibility] }
  govuk:    { stance: supports, sources: [govuk-button] }
  nngroup:  { stance: supports, sources: [nngroup-command-links, nngroup-buttons-vs-links] }
replaces: [ACT-009b]
conflicts_checked: 2026-12-01
check: lint
how_to_check:
  - 'A `Button` without `asChild` and not `variant="link"`, or a `<button>`, whose `onClick` does nothing but call `router.push`, `navigate()`, `window.open` or set `window.location`. Leave alone one that saves, sends, deletes or signs out, or sends typed input such as *Search*, before it moves on.'
  - 'A `DropdownMenuItem`, `SidebarMenuButton`, pagination, breadcrumb or route tab built as a button whose handler only changes the address. Leave alone Radix `Tabs` that only mirror the open tab in a search param.'
  - 'An `<a>` or `Link` with `href="#"`, `href=""` or `href="javascript:void(0)"` and an `onClick`. Leave alone `href="#section"` that jumps to a part of the page, and a handler that only scrolls to the top.'
  - 'An `onClick` on an `<a href>` or `Link` that calls `preventDefault()` and then acts in place instead of going to the address. Leave alone a modifier-key check, a handler that then goes to the same address, or a smooth scroll to the `#section` it links to.'
  - 'A `DialogTrigger`, `AlertDialogTrigger`, `SheetTrigger`, `DropdownMenuTrigger`, `PopoverTrigger` or `CollapsibleTrigger` with `asChild` around an `<a>` or `Link`. The reverse on Base UI: a `Button` with `render={<a href />}` or `render={<Link />}`, which gives the link `role="button"`.'
changelog:
  - version: "2.1.0"
    date: 2026-12-04
    note: How to check now also looks for a Base UI Button that renders a link, which Base UI announces as a button.
  - version: "2.0.0"
    date: 2026-12-01
    note: Takes in ACT-009b, so the guideline now also asks that a control that acts is a button, also when it looks like a link.
  - version: "1.0.0"
    date: 2026-11-26
    note: First version.
---

## Rule

Build a control by its job, not its look. One that only takes people to another address, such as a page or a spot on a page, is a link in code. One that acts where the person is, such as saving or opening a dialog, is a button. This holds whatever its style.

## Why

A link and a button are announced differently, and people act on what they hear: a link takes them away, a button does something where they are. Each also brings its own tools. A link can be opened in a new tab, copied, previewed in the status bar and found in a screen reader's list of links. A button takes Enter and Space and carries the states a menu, a toggle or a disclosure needs. A button that calls `router.push` loses what links give, and an `<a href="#">` that opens a dialog promises a new place, puts `#` in the address and jumps to the top if its script fails.

[WCAG 2.2, 4.1.2 Name, Role, Value](https://www.w3.org/TR/WCAG22/#name-role-value) asks that a control's role can be read, and its Understanding text says an element given a job other than its usual one needs extra care. [2.1.1 Keyboard](https://www.w3.org/TR/WCAG22/#keyboard) is met by an anchor's Enter alone; it supports the button half only in that a button also takes Space, the key people expect, which is our own advice. Neither names a failure for a control built as the other element, so this is a guideline. A control that has no role at all, or something shown as a link that navigates, is ACT-009, a requirement.

## Our reasons

Fewer than two judges have spoken about which element to build, so the verdict is Insufficient evidence (1 of 3 judges spoke) and this guideline is our choice. Carbon supports both halves. NN/g, an expert witness who does not vote, supports both, and GOV.UK, also a witness, speaks to the link half only. We choose by job for four reasons.

- **The role sets the expectation.** "Button" says something will happen here; "link" promises a new place. When the other thing happens, the person has to work out where they are.
- **People keep what each element gives.** Opening a page in a new tab or copying its address is how many people work, and a scripted button takes it away. A button carries `aria-expanded`, `aria-pressed` and `aria-haspopup`, and Radix and shadcn triggers set them on the `<button>` they render; wrapping an `<a>` in them with `asChild` throws that away. That each state is kept in step is VIS-008a.
- **The look stays free.** `Button asChild` around a `Link` gives a link any button style, and `Button variant="link"` is a `<button>` that looks like a link.
- **Our own advice:** search engines and prefetching follow `href`, not click handlers.

## Do

- In a vet clinic's portal for pet owners, the dashboard has *View appointments* styled as a primary button: `<Button asChild><Link href="/appointments">View appointments</Link></Button>`. It renders an `<a href>` with button styling, and the adapter's `Button` leaves `type` off when `asChild` is used. It names where it goes, as TXT-003 asks for every link.
- *Open pharmacy site* goes to another site: `<Button variant="outline" asChild><a href="https://pharmacy.example.com">`. Whether it opens a new tab is outside this guideline.
- On Base UI, where `Button` has no `asChild`, the link takes the button look straight from the classes: `<Link href="/appointments" className={buttonVariants()}>View appointments</Link>`. It stays a link.
- The menu *My pets* lists each pet as `DropdownMenuItem asChild` with a `Link` inside. It is announced as a menu item, which is right, and the `<a href>` keeps the address. Sidebar items are `SidebarMenuButton asChild` with a `Link`; NAV-002a says how to mark the current one. Pagination with an address per page, breadcrumbs and tabs that are routes are links too.
- In a podcast app, each episode row has *Mark as played* styled as a text link: `<Button variant="link" onClick={markPlayed}>`. It renders a `<button>`, and the adapter sets `type="button"` so it never submits a form around it.
- *Share episode* opens a dialog: `<DialogTrigger asChild><Button variant="link">Share episode</Button></DialogTrigger>`. *Show episode notes* is a `CollapsibleTrigger`, which sets `aria-expanded`. *Load more episodes*, *Copy feed address* and *Remove from queue* are buttons.
- If the page guards unsaved changes, keep the guard on link clicks too once `router.push` becomes a `Link`, as FRM-004c asks.
- Our own choice for *Back*: link to the parent page where there is one, such as *Back to Bella's records*. Use a button that calls `router.back()` only when going back in history is truly the job.
- A download is a link to the file, `<a href download>`. When the file is made by script on request, it is a button.
- Our own choice: a route shown as a dialog, with an address that also opens on its own, is a link. A dialog with no address of its own opens from a button.
- A button inside running text may look like the links around it, but people may then expect it to go somewhere, so name the action plainly, as ACT-001a asks. Our own advice.

## Don't

- Write `<Button onClick={() => router.push("/appointments")}>View appointments</Button>`, or open the pharmacy site with `window.open` on a `Button`.
- Fill *My pets* with `DropdownMenuItem onSelect={() => router.push("/pets/bella")}`, or build the page numbers under *Past visits* as buttons that call `router.push("?page=3")`.
- Write `<a href="#" onClick={(e) => { e.preventDefault(); setShareOpen(true) }}>Share episode</a>`, or give *Remove from queue* `href="javascript:void(0)"`.
- Put `<a href="#">` inside `DropdownMenuTrigger asChild` for the menu *Episode options*.
- On Base UI, write `<Button render={<Link href="/appointments" />} nativeButton={false}>`. Base UI's `Button` gives the link `role="button"`, so it is announced as a button while it goes somewhere.
- Keep the anchor and add `role="button"` and a Space handler. That can meet 4.1.2, but it is the hand-built way ACT-009 calls worse; use a `<button>`.

## Exceptions

- **Act, then move.** A control whose job is to save, send, delete or sign out, or send typed input such as *Search*, is a button even when a new page follows, also when the result has an address. *Book appointment* saves the booking and then shows it, so it is a button.
- **A real link that also does something.** A link with a real address that records the click, prefetches its page, or opens another program, such as a `tel:` address, still goes somewhere. Leave it a link.
- **A jump on the same page.** `href="#vaccinations"` that moves to a part of the page is a link, not the `href="#"` this guideline is about.
- **Menus, tabs and form controls.** A menu item keeps the menu item role, and tabs inside one page keep the tab role; a menu item that goes somewhere wraps a real link. Switching something with a checkbox, a switch or a select keeps that control's own role; FRM-012b covers them.
- **Requirements first.** Something shown as a link that navigates, and an `<a>` with no `href` at all, are ACT-009's requirement, not this guideline.
- **A product that chooses otherwise.** This is a guideline. A control built as the other element still needs a role, a name and keyboard use (ACT-009, ACT-001b, KBD-001). FRM-012b's own wording allows a button, a link or a menu for going to another page; this guideline picks the link.

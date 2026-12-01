---
id: STA-002a
title: Say what will appear in a space that holds nothing, only once loading has finished, and offer the first step
short: Nothing here yet
area: states
status: decided
version: "2.0.0"
verdict: unanimous
judges: { spoken: 2, agreeing: 2 }
law:
  - criterion: "2.4.3"
    name: Focus Order
    url: https://www.w3.org/TR/WCAG22/#focus-order
    relation: supports
  - criterion: "4.1.3"
    name: Status Messages
    url: https://www.w3.org/TR/WCAG22/#status-messages
    relation: supports
stances:
  material: { stance: silent }
  apple:    { stance: supports, sources: [apple-writing, apple-loading] }
  carbon:   { stance: supports, sources: [carbon-empty-states-pattern, carbon-search-pattern, carbon-loading-pattern] }
  govuk:    { stance: silent }
  nngroup:  { stance: supports, sources: [nngroup-empty-state-interface-design] }
replaces: [STA-002b]
conflicts_checked: 2026-12-01
check: review
how_to_check:
  - 'The shadcn data table''s default empty row, a `TableCell colSpan={columns.length}` reading "No results.", on a list that is empty because nothing has been added yet.'
  - '`items.map(...)` with no branch for an empty array, or an empty message such as "No data" or "Nothing here". Ask: does the space say what will appear in it?'
  - 'An empty space where the person can add the first item but no button or link offers it. Leave it alone when the person cannot add items, items arrive on their own, or the line points to the same action in the page header.'
  - 'A list kept as `useState([])` and filled by a fetch, or `data ?? []` from TanStack Query or SWR, that reaches a `.length === 0` check with no earlier branch for loading.'
  - '`catch { setItems([]) }`, or an `isError` that falls through to the empty state, so a failed fetch reads as an empty list.'
changelog:
  - version: "2.0.0"
    date: 2026-12-01
    note: Takes in STA-002b, so the rule now also asks that the empty message waits until loading has finished.
  - version: "1.0.0"
    date: 2026-11-25
    note: First version.
---

## Rule

Until a list, table, panel or page has loaded, show that it is loading, never that it is empty. When it has loaded with nothing in it, show a short message there that says what will appear, and when the person can add the first item, offer that action as one button or link.

## Why

A space with nothing in it tells the person nothing. They cannot tell whether it is still working, has broken or was set up wrong, and they have to guess how to fill it. A line that names what belongs there, with the step that puts it there, turns a dead end into a start.

That line is an answer, and people act on it. Shown while the content is still on its way, it sends some people away from data they have, and teaches the rest not to trust the app. So the space says "on its way" until the reply is there, and "nothing" only after. How and where the wait is drawn is STA-001. When a search or a filter found nothing, the guideline STA-003 applies instead.

No WCAG criterion asks for an empty state; the rule rests on the judges. [WCAG 2.2, 2.4.3 Focus Order](https://www.w3.org/TR/WCAG22/#focus-order) bears on where focus goes when the last item is removed, and [WCAG 2.2, 4.1.3 Status Messages](https://www.w3.org/TR/WCAG22/#status-messages) on announcing a line that changes in place, both described under Do.

## Do

- Give the component at least three states, not two: loading, empty and ready, and a fourth for a failure. A plain `useState([])` cannot tell "not fetched yet" from "fetched, nothing there". With TanStack Query, show the wait while `isPending` is true and the empty state only when `isSuccess` is true and the data is an empty array. A query with `enabled: false`, such as a search before anything is typed, shows neither, only the prompt to type.
- A bike repair workshop opens its new app for the first time. Once the fetch has returned no jobs, the page *Repair jobs* shows a heading "No repair jobs yet", the line "Jobs you add will show here, with the bike, the customer and the due date." and one button, *Add repair job*. It is the page's main task, so it may have the `default` style, as ACT-002b allows. If the page header already has that button in `default` style, give the empty state's button `variant="outline"`, or point to the header button in the line.
- Name the action with a verb and the item, as ACT-001a asks. Our own choice: a second route may follow as a quiet text link, never as a second button, with text that says where it goes, such as "Import jobs from a spreadsheet" (TXT-003).
- Put the message where the items would be: inside the card, the panel or the table's area, not in a toast or a page-wide banner.
- A start page has three cards. *Parts on order* and *Open quotes* each give one `variant="outline"` button, *Order parts* and *Write a quote*, so the page does not end up with three primary buttons (ACT-002a, ACT-002b). *Bikes ready for collection* fills on its own, so it has no button; its line says "Bikes show here when a mechanic marks the repair as done." A person whose role cannot create jobs sees how the items arrive, when the product knows, and no button.
- Our own choice for a table: replace the whole table, header row included, with the message, so a screen reader user does not pass a row of column headers before learning there are no rows. The table's title stays as the heading above the message (TBL-004); if it is a `TableCaption`, move it out as a heading. If the header row has to stay, put the message under the table, not as a fake data row.
- A table refetches after the person changes a filter. Keep the old rows, dimmed, with an indicator, as STA-001 says, until the new rows or STA-003's no-match message arrive. With TanStack Query, set `placeholderData: keepPreviousData` and dim the rows while `isPlaceholderData` is true. A command menu that searches the server says "Searching customers …" while the request runs.
- When the fetch fails, the space shows a failure, not an empty state: FBK-002 says where it goes and TXT-001a what it says, with a way to try again.
- An icon or image in the empty state only decorates: `alt=""` on an `img`, or `aria-hidden="true"` on an inline SVG (STR-005). Our own choice: use it sparingly, or not at all.
- The person deletes the last job in *Today's jobs*. The empty state appears in that place. Our own choice, resting on 2.4.3: focus moves to its heading (with `tabindex="-1"`) or to its button, so it is never lost (KBD-001). When the delete ran through a confirmation dialog, the fallback DLG-006 asks for, set in `onCloseAutoFocus`, points at the empty state. If *Undo* brings the job back (DST-001a), the list returns.
- An empty state that is there when the page loads is page content. A line that changes in place while focus stays elsewhere, from "Loading invoices" to "No overdue invoices", is a status message, announced as FBK-004 says: write it into a polite live region that was already in the page.

## Don't

- Write `const [items, setItems] = useState([])` and render `items.length === 0 ? <Empty /> : <List />`, so "No invoices yet" flashes before the effect has fetched anything.
- Write `catch { setItems([]) }`, or pass `data ?? []` to the shadcn data table, so a dropped connection shows the table's "No results." row.
- Keep that "No results." row as it comes on a list that is empty because nothing has been added. Nobody searched, and it offers no way forward.
- Map over an empty array and render nothing, so *Repair jobs* is a heading over white space, or use `fallback={null}` on a Suspense boundary.
- Clear the rows as soon as a filter changes, so the empty row shows for as long as the request takes.
- Write "No data" or "Nothing here" with no noun and no next step, or fill the space with a large illustration and a joke and no button.
- Offer *Add repair job*, *Import jobs*, *Invite a mechanic* and *Watch the tour* as four buttons of equal weight.
- Put something the person must keep, such as a setup code, only in the empty state. It disappears once the first item exists.

## Exceptions

- **Content already on the page.** A list rendered with the page, with nothing to fetch, has no loading state. Show the items or the empty state at once.
- **A very quick reply.** Whether to show a wait at all is STA-001's own choice of about half a second. For that half second the space shows neither the wait nor the empty state.
- **No matches.** A search or filter that found nothing is the guideline STA-003. Its way out is to change the query, not to create an item.

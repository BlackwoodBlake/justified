import { Button } from "@blackwoodblake/justified-shadcn/button";
import { useEffect, useId, useRef, useState } from "react";
import { Announced, cell, DemoTable, EmptyState, focusRing, rowLine, Spinner, useFetch } from "./empty-demo";
import type { RuleExample, RuleExamples } from "./frame";
import { AlertIcon } from "@blackwoodblake/justified-shadcn/icons";
import { Alert, AlertDescription, AlertTitle } from "@blackwoodblake/justified-shadcn/alert";
import { Field } from "@blackwoodblake/justified-shadcn/field";
import { NativeSelect } from "@blackwoodblake/justified-shadcn/native-select";

/*
 * STA-002a: when loading is over and a space holds nothing, say what will
 * appear there and offer the first step.
 *
 * Scenes from the rule's own text, a bike repair workshop's app. The first
 * Do is a table that really empties: marking the last job done replaces the
 * whole table, header row included, with the message, and focus moves to its
 * heading. The line "No repair jobs left" is written into a status region
 * that was in the page from the start, for the case where focus stays put
 * (Mark all done). The Don'ts break one thing each.
 */

type Job = { id: number; title: string; customer: string; due: string };

const JOBS: Omit<Job, "id">[] = [
  { title: "Brake service", customer: "Ines Moreau", due: "Tue 2 Dec" },
  { title: "Tyre change", customer: "Tomas Reiter", due: "Wed 3 Dec" },
  { title: "Gear tune", customer: "Aisha Okafor", due: "Fri 5 Dec" },
  { title: "Wheel truing", customer: "Jonas Lindqvist", due: "Mon 8 Dec" },
];

function RepairJobs() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [made, setMade] = useState(0);
  const [said, setSaid] = useState("");
  const [moveFocus, setMoveFocus] = useState(0);
  const removedAt = useRef(0);
  // Mark all done stays while it holds focus, after it emptied the list.
  const [keepAll, setKeepAll] = useState(false);
  const titleId = useId();
  const emptyHeading = useRef<HTMLHeadingElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const status = useRef<HTMLParagraphElement>(null);

  // After a job is marked done, put focus where the person can carry on.
  useEffect(() => {
    if (!moveFocus) return;
    const buttons = root.current?.querySelectorAll<HTMLElement>("[data-mark]");
    // The button now at the removed row's place, or the one before it when the last row went.
    const next = buttons && buttons.length > 0 ? buttons[Math.min(removedAt.current, buttons.length - 1)] : null;
    (next ?? emptyHeading.current)?.focus();
  }, [moveFocus]);

  const add = (fromEmpty = false) => {
    const base = JOBS[made % JOBS.length];
    const round = Math.floor(made / JOBS.length);
    setJobs((j) => [...j, { ...base, title: round ? `${base.title} (${round + 1})` : base.title, id: made }]);
    setKeepAll(false);
    setMade(made + 1);
    setSaid("");
    // The button that was pressed is gone once the first job is there, so focus moves to that job.
    if (fromEmpty) setMoveFocus((n) => n + 1);
  };
  const markDone = (id: number) => {
    removedAt.current = jobs.findIndex((x) => x.id === id);
    setJobs((j) => j.filter((x) => x.id !== id));
    setMoveFocus((n) => n + 1);
  };
  const markAll = () => {
    if (jobs.length === 0) return;
    setJobs([]);
    setKeepAll(true);
    setSaid("No repair jobs left");
  };

  return (
    <div ref={root} className="grid w-full max-w-md gap-3 rounded-lg border border-border bg-background p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 id={titleId} className="m-0 text-base font-semibold">
          Repair jobs
        </h4>
        <div className="flex flex-wrap gap-2">
          {jobs.length > 0 && <Button size="sm" onClick={() => add()}>Add repair job</Button>}
          {(jobs.length > 0 || keepAll) && (
            <Button size="sm" variant="outline" aria-disabled={jobs.length === 0 || undefined} onClick={markAll}>
              Mark all done
            </Button>
          )}
        </div>
      </div>

      {/* In the page from the start, so a line written here is read while focus stays on the toolbar. */}
      <p ref={status} role="status" className="sr-only">
        {said}
      </p>

      {jobs.length === 0 ? (
        <EmptyState
          heading="No repair jobs yet"
          headingRef={emptyHeading}
          actions={<Button onClick={() => add(true)}>Add repair job</Button>}
        >
          Jobs you add will show here, with the bike, the customer and the due date.
        </EmptyState>
      ) : (
        <DemoTable labelledBy={titleId} head={["Job", "Due", { hidden: "Action" }]}>
          {jobs.map((j) => (
            <tr key={j.id} className={rowLine}>
              <td className={cell}>
                {j.title}
                <span className="block text-muted-foreground">{j.customer}</span>
              </td>
              <td className={`${cell} whitespace-nowrap`}>{j.due}</td>
              <td className={`${cell} text-right`}>
                <Button size="sm" variant="outline" data-mark onClick={() => markDone(j.id)} aria-label={`Mark done: ${j.title}`}>
                  Mark done
                </Button>
              </td>
            </tr>
          ))}
        </DemoTable>
      )}

      <Announced target={status} />
    </div>
  );
}

function StartPage() {
  const [said, setSaid] = useState("");
  const card = "grid content-start gap-2 rounded-md border border-border bg-background p-3";
  return (
    <div className="grid w-full max-w-md gap-3">
      <section className={card}>
        <h4 className="m-0 text-base font-semibold">Parts on order</h4>
        <p className="m-0 text-sm text-muted-foreground">Parts you order for a repair will show here.</p>
        <div>
          <Button size="sm" variant="outline" onClick={() => setSaid("The Order parts form would open here.")}>
            Order parts
          </Button>
        </div>
      </section>
      <section className={card}>
        <h4 className="m-0 text-base font-semibold">Open quotes</h4>
        <p className="m-0 text-sm text-muted-foreground">Quotes you write will show here, until the customer answers.</p>
        <div>
          <Button size="sm" variant="outline" onClick={() => setSaid("The Write a quote form would open here.")}>
            Write a quote
          </Button>
        </div>
      </section>
      <section className={card}>
        <h4 className="m-0 text-base font-semibold">Bikes ready for collection</h4>
        <p className="m-0 text-sm text-muted-foreground">Bikes show here when a mechanic marks the repair as done.</p>
      </section>
      <p role="status" className="m-0 min-h-5 text-sm text-muted-foreground">
        {said}
      </p>
    </div>
  );
}

function NoResultsRow() {
  const titleId = useId();
  return (
    <div className="grid w-full max-w-md gap-3 rounded-lg border border-border bg-background p-4">
      <h4 id={titleId} className="m-0 text-base font-semibold">
        Repair jobs
      </h4>
      <DemoTable labelledBy={titleId} head={["Job", "Due"]}>
        <tr>
          <td colSpan={2} className="h-24 text-center text-muted-foreground">
            No results.
          </td>
        </tr>
      </DemoTable>
    </div>
  );
}

function BlankSpace() {
  return (
    <div className="grid w-full max-w-md gap-3 rounded-lg border border-border bg-background p-4">
      <h4 className="m-0 text-base font-semibold">Repair jobs</h4>
      <div className="min-h-28" />
    </div>
  );
}

function FourButtons() {
  return (
    <div className="grid w-full max-w-md gap-3 rounded-lg border border-border bg-background p-4">
      <h4 className="m-0 text-base font-semibold">Repair jobs</h4>
      <EmptyState
        heading="No repair jobs yet"
        actions={
          <>
            <Button>Add repair job</Button>
            <Button>Import jobs</Button>
            <Button>Invite a mechanic</Button>
            <Button>Watch the tour</Button>
          </>
        }
      >
        Jobs you add will show here.
      </EmptyState>
    </div>
  );
}

/*
 * STA-002a, the loading half: while content is on its way, show that it is loading, never that
 * it is empty. Say "nothing" only after the reply came back with no items.
 *
 * Two scenes. An invoices card fetches on its own; a select says what the
 * pretend server answers (invoices, nothing, or a failure), and the wait is
 * about two seconds so every state can be seen. Following STA-001, nothing is
 * drawn for the first half second, then a small indicator shows. The status
 * line is a status region that is in the page from the start, so "Loading",
 * the count, "No overdue invoices" and the failure are all announced.
 *
 * The Don'ts are the rule's own: an empty state drawn from the first render
 * (a list state that cannot tell "not fetched" from "nothing"), and a failure
 * turned into an empty list (catch sets []). The second scene filters a list;
 * the Do keeps the old rows, dimmed; the Don't clears them at once.
 */

type Invoice = [number: string, customer: string, due: string];

const OVERDUE: Invoice[] = [
  ["INV-2041", "Harbour Café", "3 Dec"],
  ["INV-2044", "Norberg Joinery", "5 Dec"],
  ["INV-2047", "Studio Aalto", "12 Dec"],
];

type Reply = "items" | "nothing" | "fails";
type Bug = "flash" | "swallow" | undefined;

function InvoiceTable({ rows, labelledBy, dim }: { rows: Invoice[]; labelledBy: string; dim?: boolean }) {
  return (
    <DemoTable labelledBy={labelledBy} head={["Invoice", "Customer", "Due"]} dim={dim} busy={dim}>
      {rows.map(([no, name, due]) => (
        <tr key={no} className={rowLine}>
          <td className={`${cell} whitespace-nowrap`}>{no}</td>
          <td className={cell}>{name}</td>
          <td className={`${cell} whitespace-nowrap`}>{due}</td>
        </tr>
      ))}
    </DemoTable>
  );
}

function OverdueCard({ start, bug }: { start: Reply; bug?: Bug }) {
  const [reply, setReply] = useState<Reply>(start);
  const replyRef = useRef(reply);
  const titleId = useId();
  const status = useRef<HTMLParagraphElement>(null);
  const reload = useRef<HTMLButtonElement>(null);
  const { phase, slow, data, load } = useFetch<Invoice>({
    resolve: () => (replyRef.current === "fails" ? null : replyRef.current === "nothing" ? [] : OVERDUE),
  });

  useEffect(() => {
    load("overdue", false);
  }, [load]);

  // The select only sets what the next reply will be; Reload invoices sends the request.
  const run = () => {
    replyRef.current = reply;
    load("overdue", false);
  };

  const rows = data ?? [];
  // A list state that cannot tell "not fetched" from "nothing" treats the wait as empty,
  // and a failure that is swallowed as an empty list.
  const knowsWait = bug !== "flash";
  const pending = knowsWait && phase === "pending";
  const failed = bug !== "swallow" && phase === "error";

  let line = "";
  if (pending) line = slow ? "Loading overdue invoices" : "";
  else if (failed) line = "Could not load overdue invoices";
  else if (phase !== "pending") line = rows.length ? `${rows.length} overdue invoices` : "No overdue invoices";

  return (
    <div className="grid w-full max-w-md gap-3 rounded-lg border border-border bg-background p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 id={titleId} className="m-0 text-base font-semibold">
          Overdue invoices
        </h4>
        <Button ref={reload} size="sm" variant="outline" onClick={run}>
          Reload invoices
        </Button>
      </div>

      <p ref={status} role="status" className="m-0 flex min-h-6 items-center gap-2 text-sm text-muted-foreground">
        {pending && slow && <Spinner />}
        <span className={failed ? "sr-only" : undefined}>{line}</span>
      </p>

      <div className="min-h-40" aria-busy={pending ? true : undefined}>
        {failed ? (
          <Alert variant="destructive">
            <AlertIcon aria-hidden="true" />
            <AlertTitle>Could not load overdue invoices</AlertTitle>
            <AlertDescription className="col-start-2 grid justify-items-start gap-2">
              Check your connection, then try again.
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  run();
                  // The failure box goes while the request runs, so focus moves to the card's own button.
                  reload.current?.focus();
                }}
              >
                Try again
              </Button>
            </AlertDescription>
          </Alert>
        ) : pending ? null : rows.length > 0 ? (
          <InvoiceTable rows={rows} labelledBy={titleId} />
        ) : (
          <EmptyState heading="Nothing is overdue">Invoices that pass their due date will show here.</EmptyState>
        )}
      </div>

      <div className="grid gap-2 border-t border-dashed border-border pt-3">
        <p className="m-0 text-xs font-medium uppercase tracking-wide text-muted-foreground">Example control</p>
        <Field label="Simulated server reply" hint="Sets the next reply. Press Reload invoices to send the request.">
          <NativeSelect value={reply} onChange={(e) => setReply(e.target.value as Reply)}>
            <option value="items">Returns three invoices</option>
            <option value="nothing">Returns nothing</option>
            <option value="fails">Fails</option>
          </NativeSelect>
        </Field>
        <Announced target={status} />
      </div>
    </div>
  );
}

const FILTERS = {
  all: "All unpaid",
  week: "Due this week",
  next: "Due next month",
} as const;
type FilterKey = keyof typeof FILTERS;

const UNPAID: Invoice[] = [
  ["INV-2041", "Harbour Café", "3 Dec"],
  ["INV-2044", "Norberg Joinery", "5 Dec"],
  ["INV-2047", "Studio Aalto", "12 Dec"],
  ["INV-2050", "Dunmore Print", "19 Dec"],
];
const BY_FILTER: Record<FilterKey, Invoice[]> = { all: UNPAID, week: UNPAID.slice(0, 2), next: [] };

function FilteredInvoices({ clearAtOnce }: { clearAtOnce: boolean }) {
  // The filter starts on "Due this week" with that fetch already out, over the rows of "All unpaid".
  const [filter, setFilter] = useState<FilterKey>("week");
  const titleId = useId();
  const select = useRef<HTMLSelectElement>(null);
  const { phase, slow, data, load } = useFetch<Invoice>({
    resolve: (key) => BY_FILTER[key as FilterKey],
    initial: UNPAID,
  });

  useEffect(() => {
    load("week", !clearAtOnce);
  }, [load, clearAtOnce]);

  const choose = (next: FilterKey) => {
    setFilter(next);
    load(next, !clearAtOnce);
  };

  const rows = data ?? [];
  const pending = phase === "pending";
  let line = "";
  if (pending) line = slow ? "Loading invoices" : "";
  else line = `${rows.length} ${rows.length === 1 ? "invoice" : "invoices"}`;

  return (
    <div className="grid w-full max-w-md gap-3 rounded-lg border border-border bg-background p-4">
      <h4 id={titleId} className="m-0 text-base font-semibold">
        Unpaid invoices
      </h4>
      <Field label="Show">
        <NativeSelect ref={select} value={filter} onChange={(e) => choose(e.target.value as FilterKey)}>
          {(Object.keys(FILTERS) as FilterKey[]).map((k) => (
            <option key={k} value={k}>
              {FILTERS[k]}
            </option>
          ))}
        </NativeSelect>
      </Field>

      <p role="status" className="m-0 flex min-h-6 items-center gap-2 text-sm text-muted-foreground">
        {pending && slow && <Spinner />}
        {line}
      </p>

      <div className="min-h-44">
        {clearAtOnce && pending && rows.length === 0 ? (
          // The Don't: the rows are gone, so the empty row shows for as long as the request takes.
          <DemoTable labelledBy={titleId} head={["Invoice", "Customer", "Due"]}>
            <tr>
              <td colSpan={3} className="h-24 text-center text-muted-foreground">
                No results.
              </td>
            </tr>
          </DemoTable>
        ) : rows.length > 0 ? (
          <InvoiceTable rows={rows} labelledBy={titleId} dim={pending && slow} />
        ) : pending ? (
          // Nothing to dim: the small indicator sits in the area itself once the wait passes half a second.
          <div className="flex min-h-24 items-center justify-center text-muted-foreground">{slow && <Spinner className="size-6" />}</div>
        ) : (
          <EmptyState
            actions={
              <Button
                variant="outline"
                onClick={() => {
                  choose("all");
                  setTimeout(() => select.current?.focus(), 0);
                }}
              >
                Clear filter
              </Button>
            }
          >
            No unpaid invoices are due next month.
          </EmptyState>
        )}
      </div>
    </div>
  );
}

export const STA002a: RuleExamples = {
  id: "STA-002a",
  examples: [
    {
      kind: "do",
      title: "The empty table says what will appear",
      caption: (
        <>
          The page has finished loading and holds no jobs. The whole table, header row included, is replaced by a
          message and one button. Press <em>Add repair job</em>, then <em>Mark done</em> on the last job: focus goes
          to the message heading. With jobs listed, <em>Mark all done</em> keeps focus on itself and writes "No repair
          jobs left" to a status region that was in the page from the start.
        </>
      ),
      Demo: RepairJobs,
    },
    {
      kind: "do",
      title: "Three empty cards, one way forward each",
      caption: (
        <>
          Two cards give one quiet button, so the page does not end up with three primary buttons. The third fills on
          its own, so it has no button and says how it fills.
        </>
      ),
      Demo: StartPage,
    },
    {
      kind: "dont",
      title: "“No results.” on a list nobody searched",
      caption: (
        <>
          Nothing has been added and nobody searched, so "No results." is the wrong answer. The header row is read
          before it, and nothing says what to do.
        </>
      ),
      Demo: NoResultsRow,
    },
    {
      kind: "dont",
      title: "A heading over white space",
      caption: (
        <>
          The list maps over an empty array and renders nothing. It looks the same as a page that is still loading or
          has broken.
        </>
      ),
      Demo: BlankSpace,
    },
    {
      kind: "dont",
      title: "Four buttons of equal weight",
      caption: (
        <>
          The message is there, but four primary buttons leave the person to guess which step comes first. Give one
          button, and a quiet link for a second route.
        </>
      ),
      Demo: FourButtons,
    },
    {
      kind: "do",
      title: "Wait first, then the answer",
      caption: (
        <>
          For half a second the card shows neither the wait nor an empty space, then a small indicator named "Loading
          overdue invoices". Only the reply decides what follows. Choose another <em>Simulated server reply</em>, then
          press <em>Reload invoices</em>, to see the empty state and the failure, which is not an empty list.
        </>
      ),
      Demo: () => <OverdueCard start="items" />,
    },
    {
      kind: "dont",
      title: "“Nothing” drawn before the reply",
      caption: (
        <>
          The list starts as an empty array, so the empty state shows from the first render, for as long as the
          request takes. Someone who reads it and leaves never sees their invoices. Press <em>Reload invoices</em> to see it
          happen again.
        </>
      ),
      Demo: () => <OverdueCard start="items" bug="flash" />,
    },
    {
      kind: "dont",
      title: "A failure shown as an empty list",
      caption: (
        <>
          The request fails, and the error is swallowed into an empty array. The card says nothing is overdue when the
          truth is that the invoices could not be loaded.
        </>
      ),
      Demo: () => <OverdueCard start="fails" bug="swallow" />,
    },
    {
      kind: "do",
      title: "Old rows stay, dimmed, until the new ones arrive",
      caption: (
        <>
          A new filter is already out. The previous rows stay in place, dimmed, with "Loading invoices" above them, and
          the filter stays usable. Choose <em>Due next month</em> to reach the no-match message once the reply is in.
        </>
      ),
      Demo: () => <FilteredInvoices clearAtOnce={false} />,
    },
    {
      kind: "dont",
      title: "Rows cleared as soon as the filter changes",
      caption: (
        <>
          The rows are emptied at once, so "No results." shows while the reply is still on its way. Choose another
          filter to see it.
        </>
      ),
      Demo: () => <FilteredInvoices clearAtOnce />,
    },
  ],
};

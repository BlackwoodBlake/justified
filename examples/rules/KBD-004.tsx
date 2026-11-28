import { Button } from "@blackwoodblake/justified-shadcn/button";
import { Checkbox } from "@blackwoodblake/justified-shadcn/checkbox";
import { Field } from "@blackwoodblake/justified-shadcn/field";
import { Input } from "@blackwoodblake/justified-shadcn/input";
import { Label } from "@blackwoodblake/justified-shadcn/label";
import { useEffect, useRef, useState } from "react";

import { EmptyState, focusRing, rowLine } from "./empty-demo";
import type { RuleExamples } from "./frame";
import { FocusLine, useFocusReadout } from "./focus-demo";

/*
 * KBD-004: when the element that has focus is removed or hidden, outside a
 * dialog, focus moves to a nearby element that remains.
 *
 * Scenes from the rule's own text. Each one says where focus is, in a line
 * under the scene that is hidden from assistive technology. The line starts
 * once focus enters the scene. After a press that removes the focused
 * button, the Do puts focus on a neighbour and the Don't leaves it on the
 * page body, which the line reports as "the page body".
 *
 *   Do 1 / Don't 1: a basket line is removed.
 *   Do 2 / Don't 2: a saved-search form is replaced by its result.
 *   Do 3:           Clear filters hides itself.
 */

type Line = { id: number; name: string; price: string };

const LINES: Line[] = [
  { id: 1, name: "Rain jacket", price: "89.00" },
  { id: 2, name: "Trail socks", price: "14.00" },
  { id: 3, name: "Water bottle", price: "18.50" },
];

function Basket({ moveFocus }: { moveFocus: boolean }) {
  const [lines, setLines] = useState(LINES);
  const [said, setSaid] = useState("");
  const [tick, setTick] = useState(0);
  const at = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const readout = useFocusReadout(root);

  // Runs after the new list is in the page, so the target exists.
  useEffect(() => {
    if (!tick) return;
    if (moveFocus) {
      const buttons = root.current?.querySelectorAll<HTMLElement>("[data-remove]");
      const next = buttons && buttons.length > 0 ? buttons[Math.min(at.current, buttons.length - 1)] : null;
      (next ?? heading.current)?.focus();
    }
    readout.read(60);
    // Only a new removal should run this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  const remove = (id: number) => {
    const line = lines.find((l) => l.id === id);
    at.current = lines.findIndex((l) => l.id === id);
    setLines((all) => all.filter((l) => l.id !== id));
    setSaid(`${line?.name} removed from the basket.`);
    setTick((n) => n + 1);
  };
  const reset = () => {
    setLines(LINES);
    setSaid("");
    setTick(0);
    readout.reset();
  };

  return (
    <div ref={root} onFocusCapture={readout.enter} className="grid w-full max-w-md gap-3 rounded-lg border border-border bg-background p-4">
      <h4 className="m-0 text-base font-semibold">Basket</h4>
      <p role="status" className="sr-only">
        {said}
      </p>
      {lines.length === 0 ? (
        <EmptyState heading="Your basket is empty" headingRef={heading}>
          Items you add will show here.
        </EmptyState>
      ) : (
        <ul className="m-0 list-none p-0">
          {lines.map((l) => (
            <li key={l.id} className={`${rowLine} flex items-center justify-between gap-3 py-2`}>
              <span>
                {l.name}
                <span className="block text-muted-foreground">{l.price}</span>
              </span>
              <Button size="sm" variant="outline" data-remove onClick={() => remove(l.id)} aria-label={`Remove ${l.name}`}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      <FocusLine text={readout.text} empty="Press Remove to see where focus goes." />
      <div>
        <Button size="sm" variant="ghost" onClick={reset}>
          Put the items back
        </Button>
      </div>
    </div>
  );
}

function SavedSearch({ moveFocus }: { moveFocus: boolean }) {
  const [done, setDone] = useState(false);
  const [name, setName] = useState("Flights to Oslo");
  const root = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLHeadingElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const sent = useRef(false);
  const readout = useFocusReadout(root);

  useEffect(() => {
    if (!done) {
      // Start again removed its own button, so focus goes to the form's first field.
      if (sent.current) nameField.current?.focus();
      return;
    }
    sent.current = true;
    if (moveFocus) result.current?.focus();
    readout.read(60);
    // Runs once per send.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  return (
    <div ref={root} onFocusCapture={readout.enter} className="grid w-full max-w-md gap-3 rounded-lg border border-border bg-background p-4">
      {done ? (
        <div className="grid gap-2">
          <h4 ref={result} tabIndex={-1} className={`m-0 rounded-sm text-base font-semibold ${focusRing}`}>
            Search saved
          </h4>
          <p className="m-0 text-sm text-muted-foreground">We will email you when new results match "{name}".</p>
          <div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setDone(false);
                readout.reset();
              }}
            >
              Start again
            </Button>
          </div>
        </div>
      ) : (
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setDone(true);
          }}
        >
          <h4 className="m-0 text-base font-semibold">Save this search</h4>
          <Field label="Name">
            <Input ref={nameField} value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <div>
            <Button type="submit">Save search</Button>
          </div>
        </form>
      )}
      <FocusLine text={readout.text} empty="Press Save search to see where focus goes." />
    </div>
  );
}

const FILTERS = ["Vegetarian", "Under 30 minutes"];
const RECIPES = ["Lentil soup", "Veggie stir-fry", "Beef stew", "Fish tacos"];

function Filters() {
  const [on, setOn] = useState<string[]>(FILTERS);
  const root = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLHeadingElement>(null);
  const readout = useFocusReadout(root);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!tick) return;
    results.current?.focus();
    readout.read(60);
    // Runs once per clearing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  const shown = on.length > 0 ? RECIPES.slice(0, 2) : RECIPES;
  return (
    <div ref={root} onFocusCapture={readout.enter} className="grid w-full max-w-md gap-3 rounded-lg border border-border bg-background p-4">
      <div className="flex flex-wrap items-center gap-3">
        {FILTERS.map((f) => (
          <div key={f} className="flex items-center gap-2">
            <Checkbox
              id={`kbd004-${f}`}
              checked={on.includes(f)}
              onCheckedChange={(v) => setOn((all) => (v === true ? [...all, f] : all.filter((x) => x !== f)))}
            />
            <Label htmlFor={`kbd004-${f}`}>{f}</Label>
          </div>
        ))}
        {on.length > 0 && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setOn([]);
              setTick((n) => n + 1);
            }}
          >
            Clear filters
          </Button>
        )}
      </div>
      {/* In the page from the start, so a change of count is read while focus stays on a filter. */}
      <p role="status" className="sr-only">
        {shown.length} recipes
      </p>
      <h4 ref={results} tabIndex={-1} className={`m-0 rounded-sm text-base font-semibold ${focusRing}`}>
        Recipes
      </h4>
      <ul className="m-0 grid list-none gap-1 p-0 text-sm">
        {shown.map((r) => (
          <li key={r}>
            <a href="#recipe" onClick={(e) => e.preventDefault()} className={`rounded-sm underline ${focusRing}`}>
              {r}
            </a>
          </li>
        ))}
      </ul>
      <FocusLine text={readout.text} empty="Press Clear filters to see where focus goes." />
    </div>
  );
}

export const KBD004: RuleExamples = {
  id: "KBD-004",
  examples: [
    {
      kind: "do",
      title: "A removed basket line hands focus to its neighbour",
      caption: (
        <>
          Press <em>Remove</em> on any line with Enter. Focus goes to the <em>Remove</em> button of the line that took
          its place, or the one before it when the last line went. Remove them all and focus goes to the heading of
          the empty message, as STA-002a says. The message is read from a status region that was in the page from the
          start.
        </>
      ),
      Demo: () => <Basket moveFocus />,
    },
    {
      kind: "do",
      title: "A form that gives way to its result",
      caption: (
        <>
          Press <em>Save search</em>. The form and its button are gone, and focus is on the heading of the result,
          which takes focus from script. No second announcement is added.
        </>
      ),
      Demo: () => <SavedSearch moveFocus />,
    },
    {
      kind: "do",
      title: "A button that hides itself",
      caption: (
        <>
          Press <em>Clear filters</em>. The button goes, because nothing is left to clear, and focus goes to the
          results heading instead of the page body. The next Tab goes on into the recipes.
        </>
      ),
      Demo: Filters,
    },
    {
      kind: "dont",
      title: "A removed line leaves focus on nothing",
      caption: (
        <>
          Press <em>Remove</em> with the keyboard. The line goes and nothing takes focus: the line under the scene
          says focus is on nothing. Enter and Space have nothing to act on, and a screen reader may say nothing.
        </>
      ),
      Demo: () => <Basket moveFocus={false} />,
    },
    {
      kind: "dont",
      title: "A result replaces the form and nobody gets focus",
      caption: (
        <>
          Press <em>Save search</em>. The result shows, but focus fell with the button that was pressed. Nothing is
          focused, and a screen reader user hears nothing about the result.
        </>
      ),
      Demo: () => <SavedSearch moveFocus={false} />,
    },
  ],
};

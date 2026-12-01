import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@blackwoodblake/justified-shadcn/alert-dialog";
import { Button } from "@blackwoodblake/justified-shadcn/button";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { DialogPicture, drawnRing, Outcome, Still, useSay } from "./dialog";
import type { RuleExample, RuleExamples } from "./frame";

/* DLG-004: a destructive confirmation opens with focus on Cancel. */

function DeleteProject({ focusOn }: { focusOn: "cancel" | "delete" }) {
  const [open, setOpen] = useState(false);
  const [said, setSaid] = useState("");

  const close = (outcome: string) => {
    setSaid(outcome);
    setOpen(false);
  };

  // A drawn ring, the same as the real focus ring, on the button where focus starts.
  const ring = drawnRing;

  return (
    <div className="flex w-full flex-col items-center gap-4">
      {/* A picture of the dialog as it opens. The live one opens from the button below. */}
      <div aria-hidden="true" inert className="w-full max-w-sm">
        <DialogPicture
          title="Delete the project Autumn 2026?"
          footer={
            <>
              <Button variant="outline" tabIndex={-1} className={focusOn === "cancel" ? ring : undefined}>
                Cancel
              </Button>
              <Button variant="destructive" tabIndex={-1} className={focusOn === "delete" ? ring : undefined}>
                Delete project
              </Button>
            </>
          }
        >
          Its 14 tasks and their files are removed for everyone. This cannot be undone.
        </DialogPicture>
        <p className="mt-2 mb-0 text-center text-xs text-muted-foreground">
          Focus starts on <em>{focusOn === "cancel" ? "Cancel" : "Delete project"}</em>
        </p>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          setSaid("");
          setOpen(true);
        }}
      >
        Try it: open the dialog
      </Button>
      {/* Escape and Cancel both close through onOpenChange, with nothing changed (DLG-001). */}
      <AlertDialog
        open={open}
        onOpenChange={(next) => {
          if (!next && open) close("Nothing changed. Autumn 2026 is still there.");
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete the project Autumn 2026?</AlertDialogTitle>
            <AlertDialogDescription>
              Its 14 tasks and their files are removed for everyone. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel />
            <AlertDialogAction
              variant="destructive"
              // Only the Don't moves first focus here. The Do keeps AlertDialog's own start on Cancel.
              data-autofocus={focusOn === "delete" ? "" : undefined}
              onClick={(e) => {
                e.preventDefault();
                close("Autumn 2026 was deleted. (Only in this example: open it again to retry.)");
              }}
            >
              Delete project
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Outcome>{said}</Outcome>
    </div>
  );
}

/*
 * DLG-004, the style part: in a destructive confirmation, the destructive button has the
 * danger style, also when the person just asked for the action, and its
 * label names the action.
 *
 * A list of invoices with Delete on each row. Delete opens the system's
 * AlertDialog, which asks before the invoice is erased for good (DST-001b).
 * The three examples differ only in how the two buttons look:
 *
 *   - Do: Delete invoice is red (variant="destructive"), Cancel is outline.
 *   - Don't: Delete invoice looks like any main button, such as Save.
 *   - Don't: Cancel is the filled main button, to steer people away, and
 *     Delete invoice stays red.
 *
 * After a deletion the row goes, and focus moves to the next row's Delete
 * button, or the previous one, or the list's heading when none is left.
 */

const all = [
  { no: "2026-0412", to: "Lindqvist Bakery", amount: "$1,240" },
  { no: "2026-0413", to: "North Pier Studio", amount: "$380" },
  { no: "2026-0414", to: "Hale & Daughters", amount: "$2,015" },
];

/** What the list hands to the dialog drawn by each example. */
type Controls = {
  asking: string | null;
  onOpenChange: (next: boolean) => void;
  onCloseAutoFocus: (e: Event) => void;
  confirm: () => void;
};

function Invoices({ picture, dialog }: { picture: ReactNode; dialog: (controls: Controls) => ReactNode }) {
  const [rows, setRows] = useState(all);
  const [asking, setAsking] = useState<string | null>(null);
  const [said, say] = useSay();
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const deleteRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  // Where focus goes after a row is deleted, since its own Delete button is gone.
  const afterDelete = useRef<HTMLElement | null>(null);
  const deleted = useRef(false);
  const resetRef = useRef<HTMLButtonElement>(null);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    if (!resetting) return;
    setResetting(false);
    deleteRefs.current[all[0].no]?.focus();
  }, [resetting]);

  const remove = (no: string) => {
    const i = rows.findIndex((r) => r.no === no);
    const next = rows[i + 1] ?? rows[i - 1];
    afterDelete.current = next ? deleteRefs.current[next.no] : null;
    deleted.current = true;
    setRows(rows.filter((r) => r.no !== no));
    setAsking(null);
    say(`Deleted. Invoice ${no} is gone.`);
  };

  return (
    <div className="flex w-full flex-col items-center gap-4">
      {picture}

      <div className="w-full max-w-sm rounded-lg border border-border bg-background p-4 text-sm">
        <h4
          ref={headingRef}
          id={headingId}
          tabIndex={-1}
          className="m-0 rounded-sm text-base font-semibold outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Invoices
        </h4>
        {rows.length > 0 ? (
          <ul aria-labelledby={headingId} className="m-0 mt-2 list-none p-0">
            {rows.map((r) => (
              <li
                key={r.no}
                className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-border py-1.5 last:border-0"
              >
                <span>
                  <span className="font-medium">{r.no}</span> · {r.to} · {r.amount}
                </span>
                <Button
                  ref={(el) => {
                    deleteRefs.current[r.no] = el;
                  }}
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    say("");
                    setAsking(r.no);
                  }}
                >
                  Delete<span className="sr-only"> invoice {r.no}</span>
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <p className="m-0">No invoices.</p>
            <Button
              ref={resetRef}
              variant="outline"
              size="sm"
              onClick={() => {
                setRows(all);
                say("");
                setResetting(true);
              }}
            >
              Reset example
            </Button>
          </div>
        )}
      </div>

      {dialog({
        asking,
        onOpenChange: (next) => {
          if (!next && asking) {
            setAsking(null);
            say(`Cancelled. Invoice ${asking} is kept.`);
          }
        },
        onCloseAutoFocus: (e) => {
          // After Cancel, focus goes back to the row's Delete button as usual.
          if (!deleted.current) return;
          deleted.current = false;
          e.preventDefault();
          (afterDelete.current ?? resetRef.current ?? headingRef.current)?.focus();
          afterDelete.current = null;
        },
        confirm: () => {
          if (asking) remove(asking);
        },
      })}
      <Outcome>{said}</Outcome>
    </div>
  );
}

const filledCancel =
  "border-transparent bg-primary text-primary-foreground not-disabled:not-aria-disabled:hover:bg-primary/90 not-disabled:not-aria-disabled:hover:text-primary-foreground not-disabled:not-aria-disabled:active:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_20%)] not-disabled:not-aria-disabled:active:text-primary-foreground";

function Danger() {
  return (
    <Invoices
      picture={
        <Still>
          <DialogPicture
            title="Delete invoice 2026-0412?"
            footer={
              <>
                <Button variant="outline" tabIndex={-1} className={drawnRing}>
                  Cancel
                </Button>
                <Button variant="destructive" tabIndex={-1}>
                  Delete invoice
                </Button>
              </>
            }
          >
            It is erased for good, and its number cannot be used again.
          </DialogPicture>
        </Still>
      }
      dialog={(c) => (
        <AlertDialog open={c.asking !== null} onOpenChange={c.onOpenChange}>
          <AlertDialogContent onCloseAutoFocus={c.onCloseAutoFocus}>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete invoice {c.asking}?</AlertDialogTitle>
              <AlertDialogDescription>It is erased for good, and its number cannot be used again.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel />
              <AlertDialogAction
                variant="destructive"
                onClick={(e) => {
                  e.preventDefault();
                  c.confirm();
                }}
              >
                Delete invoice
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    />
  );
}

function PlainDelete() {
  return (
    <Invoices
      picture={
        <Still>
          <DialogPicture
            title="Delete invoice 2026-0412?"
            footer={
              <>
                <Button variant="outline" tabIndex={-1} className={drawnRing}>
                  Cancel
                </Button>
                <Button variant="default" tabIndex={-1}>
                  Delete invoice
                </Button>
              </>
            }
          >
            It is erased for good, and its number cannot be used again.
          </DialogPicture>
        </Still>
      }
      dialog={(c) => (
        <AlertDialog open={c.asking !== null} onOpenChange={c.onOpenChange}>
          <AlertDialogContent onCloseAutoFocus={c.onCloseAutoFocus}>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete invoice {c.asking}?</AlertDialogTitle>
              <AlertDialogDescription>It is erased for good, and its number cannot be used again.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel />
              <AlertDialogAction
                variant="default"
                onClick={(e) => {
                  e.preventDefault();
                  c.confirm();
                }}
              >
                Delete invoice
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    />
  );
}

function FilledCancel() {
  return (
    <Invoices
      picture={
        <Still>
          <DialogPicture
            title="Delete invoice 2026-0412?"
            footer={
              <>
                <Button variant="outline" tabIndex={-1} className={`${filledCancel} ${drawnRing}`}>
                  Cancel
                </Button>
                <Button variant="destructive" tabIndex={-1}>
                  Delete invoice
                </Button>
              </>
            }
          >
            It is erased for good, and its number cannot be used again.
          </DialogPicture>
        </Still>
      }
      dialog={(c) => (
        <AlertDialog open={c.asking !== null} onOpenChange={c.onOpenChange}>
          <AlertDialogContent onCloseAutoFocus={c.onCloseAutoFocus}>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete invoice {c.asking}?</AlertDialogTitle>
              <AlertDialogDescription>It is erased for good, and its number cannot be used again.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel className="border-transparent bg-primary text-primary-foreground not-disabled:not-aria-disabled:hover:bg-primary/90 not-disabled:not-aria-disabled:hover:text-primary-foreground not-disabled:not-aria-disabled:active:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_20%)] not-disabled:not-aria-disabled:active:text-primary-foreground" />
              <AlertDialogAction
                variant="destructive"
                onClick={(e) => {
                  e.preventDefault();
                  c.confirm();
                }}
              >
                Delete invoice
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    />
  );
}

export const DLG004: RuleExamples = {
  id: "DLG-004",
  examples: [
    {
      kind: "do",
      title: "Focus starts on Cancel",
      caption: (
        <>
          The dialog opens with focus on <em>Cancel</em>. Open it with the keyboard and press Enter at once: nothing is
          lost. To delete, move to <em>Delete project</em> with Tab first.
        </>
      ),
      Demo: () => <DeleteProject focusOn="cancel" />,
    },
    {
      kind: "dont",
      title: "Focus starts on the destructive button",
      caption: (
        <>
          The dialog opens with focus on <em>Delete project</em>. The same habit, pressing Enter to get the dialog out
          of the way, now deletes the project. The person never chose it.
        </>
      ),
      Demo: () => <DeleteProject focusOn="delete" />,
    },
    {
      kind: "do",
      title: "The destructive button is red",
      caption: (
        <>
          Press <em>Delete</em> on a row. The person asked for it, and <em>Delete invoice</em> is still red, with{" "}
          <em>Cancel</em> in outline. The colour is a last cue that the wrong row may be about to go, and the label says
          the same in words.
        </>
      ),
      Demo: Danger,
    },
    {
      kind: "dont",
      title: "Drawn like any main button",
      caption: (
        <>
          <em>Delete invoice</em> looks just like <em>Save</em> elsewhere in the product. Nothing in its look says that
          this step erases something for good.
        </>
      ),
      Demo: PlainDelete,
    },
    {
      kind: "dont",
      title: "Cancel styled as the main button",
      caption: (
        <>
          <em>Cancel</em> is filled, to steer people away from deleting, while <em>Delete invoice</em> stays red. The
          styles now push towards the answer the product prefers, and the safe choice looks like the main one.
        </>
      ),
      notLinted:
        "Lint gap: the rule sentence asks only that the destructive button has the danger style; a filled Cancel beside it is our own advice in Don't.",
      Demo: FilledCancel,
    },
  ],
};

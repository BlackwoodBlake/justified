import { useRef, type MouseEvent, type RefObject } from "react";

/*
 * Focus and layering for the Base UI Dialog and AlertDialog, kept apart from
 * both so either can be added on its own. It does what the Radix version does:
 *
 *   - Focus starts on the element marked data-autofocus. In a Dialog without
 *     one, it starts on the first control after the close icon. In an
 *     AlertDialog, it starts on Cancel (DLG-004).
 *   - When the dialog closes, focus goes back to the control that was focused
 *     when it opened, also when it was opened without a trigger (DLG-006).
 *   - A dialog that opens while another is open makes the one beneath inert,
 *     so a screen reader, the keyboard and the mouse reach only the top layer
 *     (DLG-002, DLG-007).
 *   - A press on the dimmed backdrop keeps focus where it was.
 *
 * initialFocus and finalFocus passed to DialogContent or AlertDialogContent
 * still win: a ref, an element or false returned from them is used as given.
 */

const TABBABLE = [
  "button",
  "[href]",
  'input:not([type="hidden"])',
  "select",
  "textarea",
  "summary",
  "audio[controls]",
  "video[controls]",
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

const OPEN_DIALOGS = '[data-slot="dialog-content"][data-open], [data-slot="alert-dialog-content"][data-open]';

function canTakeFocus(el: HTMLElement) {
  return !el.matches(":disabled") && !el.closest("[inert]") && el.getClientRects().length > 0;
}

type InteractionType = "mouse" | "touch" | "pen" | "keyboard" | "";
type FocusTarget = boolean | void | HTMLElement | null;
export type FocusProp =
  | boolean
  | RefObject<HTMLElement | null>
  | ((type: InteractionType) => FocusTarget);

/** What the caller asked for, or undefined to use ours. */
function callers(prop: FocusProp | undefined, type: InteractionType): FocusTarget | undefined {
  if (prop === undefined || prop === true) return undefined;
  if (prop === false) return false;
  if (typeof prop === "function") {
    const result = prop(type);
    return result === undefined || result === true ? undefined : result;
  }
  return prop.current ?? undefined;
}

export function useDialogFocus({
  initialFocus,
  finalFocus,
  first,
}: {
  initialFocus?: FocusProp;
  finalFocus?: FocusProp;
  /** Where focus starts when nothing is marked data-autofocus. */
  first: "after-close-icon" | "cancel";
}) {
  const popup = useRef<HTMLDivElement | null>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const madeInert = useRef<HTMLElement[]>([]);

  const release = () => {
    for (const el of madeInert.current) el.inert = false;
    madeInert.current = [];
  };
  return {
    ref: popup,
    initialFocus: (type: InteractionType): FocusTarget => {
      const content = popup.current;
      const opener = document.activeElement;
      returnTo.current = opener instanceof HTMLElement && opener !== document.body ? opener : null;

      // Only the top layer can be reached while it is open.
      release();
      madeInert.current = Array.from(document.querySelectorAll<HTMLElement>(OPEN_DIALOGS)).filter(
        (el) => el !== content && !el.contains(content) && !el.inert,
      );
      for (const el of madeInert.current) el.inert = true;

      const asked = callers(initialFocus, type);
      if (asked !== undefined) return asked;
      if (!content) return true;
      const marked = content.querySelector<HTMLElement>("[data-autofocus]");
      if (marked) return marked;
      if (first === "cancel") return content.querySelector<HTMLElement>('[data-slot="alert-dialog-cancel"]') ?? true;
      const all = Array.from(content.querySelectorAll<HTMLElement>(TABBABLE)).filter(canTakeFocus);
      return all.find((el) => !el.closest('[data-slot="dialog-close-icon"]')) ?? all[0] ?? true;
    },
    finalFocus: (type: InteractionType): FocusTarget => {
      // The layer beneath comes back first, so focus can return into it.
      release();
      const asked = callers(finalFocus, type);
      const back = returnTo.current;
      returnTo.current = null;
      if (asked !== undefined) return asked;
      return back?.isConnected ? back : true;
    },
  };
}

/** A press on the dimmed backdrop keeps focus where it was, instead of dropping it on the page. */
export function keepFocusOnBackdrop(e: MouseEvent<HTMLElement>) {
  if (e.target === e.currentTarget) e.preventDefault();
}

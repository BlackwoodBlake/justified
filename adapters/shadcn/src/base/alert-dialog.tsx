import { AlertDialog as AlertDialogPrimitive } from "@base-ui/react/alert-dialog";
import type { ComponentProps } from "react";

import { dialogFooter, dialogOverlay, dialogSurface, enterFade, enterGrow } from "../lib/styles";
import { cn } from "../lib/utils";
import { Button, type ButtonProps } from "./button";
import { keepFocusOnBackdrop, useDialogFocus } from "./dialog-focus";

/*
 * A dialog that asks the person to confirm a step before it runs, built on
 * Base UI with shadcn's API for Base UI, and behaves as the Radix version
 * does. Use it only when DST-001b says to ask; for a step
 * that Undo fully reverses, run it and offer Undo instead (DST-001a).
 *
 *   - It has role="alertdialog", is named by its title and described by its
 *     description, and a click on the backdrop does not close it.
 *   - Focus starts on AlertDialogCancel, never on the action (DLG-004). Enter
 *     only presses the button that has focus; do not wrap the dialog in a form
 *     whose submit button is the action.
 *   - AlertDialogCancel says "Cancel" unless you give it other words, stays
 *     enabled and closes with nothing changed. Escape does the same (DLG-001,
 *     DLG-003). Always include it.
 *   - Name the action with a verb that says what it does, such as
 *     "Delete project", never "OK" or "Yes" (DLG-003). For a destructive
 *     action, give it variant="destructive" (DLG-004).
 *   - The footer keeps the order of the code: Cancel first, the action last
 *     (ACT-003a). Stacked on a narrow screen, the order stays (LAY-002).
 *   - data-autofocus on another element moves the first focus there. Only for
 *     a dialog with no Cancel, such as a time-out warning (STA-004).
 *
 * When it closes, focus goes back to the control that opened it (DLG-006). If that
 * control is gone, for example because its row was deleted, set focus in
 * finalFocus. AlertDialogAction closes the dialog, as in the Radix version;
 * shadcn's Base UI version leaves it open. There is no animation.
 */

export function AlertDialog(props: AlertDialogPrimitive.Root.Props) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />;
}

export function AlertDialogTrigger(props: AlertDialogPrimitive.Trigger.Props) {
  return <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />;
}

export function AlertDialogContent({
  className,
  initialFocus,
  finalFocus,
  ...props
}: Omit<AlertDialogPrimitive.Popup.Props, "className"> & { className?: string }) {
  // Without data-autofocus, first focus goes to Cancel.
  const focus = useDialogFocus({ initialFocus, finalFocus, first: "cancel" });
  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Viewport
        data-slot="alert-dialog-overlay"
        className={cn(dialogOverlay, enterFade)}
        onMouseDown={keepFocusOnBackdrop}
      >
        <AlertDialogPrimitive.Popup
          data-slot="alert-dialog-content"
          className={cn(dialogSurface, enterGrow, className)}
          aria-modal="true"
          {...focus}
          {...props}
        />
      </AlertDialogPrimitive.Viewport>
    </AlertDialogPrimitive.Portal>
  );
}

export function AlertDialogHeader({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="alert-dialog-header" className={cn("grid gap-2", className)} {...props} />;
}

/** Write AlertDialogCancel first and the action last. */
export function AlertDialogFooter({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="alert-dialog-footer" className={cn(dialogFooter, className)} {...props} />;
}

export function AlertDialogTitle({
  className,
  ...props
}: Omit<AlertDialogPrimitive.Title.Props, "className"> & { className?: string }) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn("m-0 font-heading text-base font-(--font-weight-heading) leading-snug", className)}
      {...props}
    />
  );
}

export function AlertDialogDescription({
  className,
  ...props
}: Omit<AlertDialogPrimitive.Description.Props, "className"> & { className?: string }) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn("m-0 text-sm text-muted-foreground", className)}
      {...props}
    />
  );
}

type ActionProps = ButtonProps;

/** The step itself. Its words name it; for a destructive step use variant="destructive". It closes the dialog. */
export function AlertDialogAction({ variant = "default", size, ...props }: ActionProps) {
  return (
    <AlertDialogPrimitive.Close
      render={<Button data-slot="alert-dialog-action" variant={variant} size={size} {...props} />}
    />
  );
}

type CancelProps = Omit<ButtonProps, "variant">;

/**
 * The safe way back. It says "Cancel" and stays enabled. Only after the action
 * has started, while the dialog shows that it is working, may it be disabled (DLG-003).
 */
export function AlertDialogCancel({ children = "Cancel", size, ...props }: CancelProps) {
  return (
    <AlertDialogPrimitive.Close
      render={
        <Button data-slot="alert-dialog-cancel" variant="outline" size={size} {...props}>
          {children}
        </Button>
      }
    />
  );
}

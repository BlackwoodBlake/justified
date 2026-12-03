import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox";

import { CheckIcon, MinusIcon } from "../lib/icons";
import { colourTransition, focusRing, targetArea } from "../lib/styles";
import { cn } from "../lib/utils";

/**
 * A checkbox. Use it inside a Field with layout="inline", or in a FieldSet
 * with one Field per option. Supports checked, unchecked and
 * indeterminate. The clickable area is at least 24 px, and the label is
 * clickable too.
 *
 * Built on Base UI. It renders a native <button>, as the Radix version does,
 * so a sibling <label htmlFor> names it and disabled styles apply.
 */
export function Checkbox({ className, ...props }: Omit<CheckboxPrimitive.Root.Props, "className"> & { className?: string }) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      nativeButton
      render={<button type="button" />}
      className={cn(
        "peer group size-5 shrink-0 cursor-pointer rounded-sm border border-input bg-background text-primary-foreground",
        "data-checked:border-primary data-checked:bg-primary",
        "data-indeterminate:border-primary data-indeterminate:bg-primary",
        "aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50",
        // Hover and press (VIS-008). The box keeps its edge, and a checked box stays
        // filled with its mark, so the state still shows (VIS-004, VIS-008b).
        "data-unchecked:not-disabled:not-aria-disabled:hover:bg-accent",
        "data-unchecked:not-disabled:not-aria-disabled:active:bg-[color-mix(in_oklab,var(--accent),var(--foreground)_10%)]",
        "not-data-unchecked:not-disabled:not-aria-disabled:hover:border-primary/90",
        "not-data-unchecked:not-disabled:not-aria-disabled:hover:bg-primary/90",
        "not-data-unchecked:not-disabled:not-aria-disabled:active:border-[color-mix(in_oklab,var(--primary),var(--foreground)_20%)]",
        "not-data-unchecked:not-disabled:not-aria-disabled:active:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_20%)]",
        colourTransition,
        focusRing,
        targetArea,
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex items-center justify-center">
        <CheckIcon className="size-3.5 group-data-indeterminate:hidden" />
        <MinusIcon className="hidden size-3.5 group-data-indeterminate:block" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

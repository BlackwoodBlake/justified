import { Radio as RadioPrimitive } from "@base-ui/react/radio";
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group";

import { colourTransition, focusRing, targetArea } from "../lib/styles";
import { cn } from "../lib/utils";
import { useFieldSet } from "../components/field";

/**
 * One choice from a short list. Put it in a FieldSet, which gives the group
 * its name, hint and error; give each RadioGroupItem a Field with
 * layout="inline". Arrow keys move between the options.
 *
 * Built on Base UI. Each option renders a native <button>, as the Radix
 * version does, so its Field's <label htmlFor> names it.
 */
export function RadioGroup({ className, ...props }: Omit<RadioGroupPrimitive.Props, "className"> & { className?: string }) {
  const group = useFieldSet();
  return (
    <RadioGroupPrimitive
      data-slot="radio-group"
      aria-labelledby={group.labelledBy}
      aria-describedby={group.describedBy}
      aria-invalid={group.invalid || undefined}
      aria-required={group.required || undefined}
      className={cn("grid gap-3", className)}
      {...props}
    />
  );
}

export function RadioGroupItem({ className, ...props }: Omit<RadioPrimitive.Root.Props, "className"> & { className?: string }) {
  return (
    <RadioPrimitive.Root
      data-slot="radio-group-item"
      nativeButton
      render={<button type="button" />}
      className={cn(
        "peer size-5 shrink-0 cursor-pointer rounded-full border border-input bg-background",
        "data-checked:border-primary aria-invalid:border-destructive",
        "disabled:cursor-not-allowed disabled:opacity-50",
        // Hover and press (VIS-008). The ring keeps its edge and the chosen option its
        // dot, so the choice still shows (VIS-004, VIS-008b).
        "not-disabled:not-aria-disabled:hover:bg-accent",
        "not-disabled:not-aria-disabled:active:bg-[color-mix(in_oklab,var(--accent),var(--foreground)_10%)]",
        colourTransition,
        focusRing,
        targetArea,
        className,
      )}
      {...props}
    >
      <RadioPrimitive.Indicator className="flex items-center justify-center">
        <span className="size-2.5 rounded-full bg-primary" />
      </RadioPrimitive.Indicator>
    </RadioPrimitive.Root>
  );
}

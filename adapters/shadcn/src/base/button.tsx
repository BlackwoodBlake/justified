import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";

import { colourTransition, focusRing, targetArea, targetMin } from "../lib/styles";
import { cn } from "../lib/utils";

/*
 * A button on Base UI that follows shadcn's API for Base UI, styled with
 * Justified's tokens. It looks and behaves as the Radix version does.
 *
 * A link that should look like a button stays a link: give the <a> the
 * classes with className={buttonVariants()}. Never pass render={<a />} here,
 * since Base UI then gives the link role="button" and a screen reader calls it
 * a button. (The Radix version's asChild keeps the link a link; this is the
 * one place the two differ.)
 * The focus ring is always visible on keyboard focus (WCAG 2.2, 2.4.7
 * Focus Visible). Behaviour rules are added here as they are decided.
 *
 * Every variant changes while the pointer is over it and while it is pressed
 * (VIS-008). Tailwind applies hover: only where the pointer can hover, so a tap
 * on a phone shows the active: look alone. Hover moves a strong fill towards
 * the page, and a press moves it towards the text colour; the pale secondary
 * fill moves towards the text colour for both, since fading it would barely
 * show. The label and the
 * edge keep their contrast in both themes (VIS-001, VIS-004). Both looks are
 * scoped with not-disabled:not-aria-disabled:, so a button that is off,
 * including one marked aria-disabled="true" while it sends (STA-005b), stays
 * still. To give a button another hover or press look, write it with the same
 * scope, for example className="not-disabled:not-aria-disabled:hover:bg-muted"; a plain hover:
 * class does not override the scoped one.
 *
 * The default variant also reads the theme's primary gradients (--primary-gradient and its
 * -hover and -active states), which the contrast test measures against the label at their
 * worst point. To give one button another fill in a theme with gradients, add bg-none too.
 *
 * The filled and outline variants carry the theme's shadow for controls (shadow-xs), which is
 * flat unless the theme's shadow style gives controls one. The label carries the meaning, never the shadow.
 *
 * Sizes are multiples of the spacing unit, so they follow the theme's density. targetMin keeps even
 * icon-xs at 24 by 24 px or more when a compact theme shrinks the unit (2.5.8, ACT-006).
 */
export const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium " +
    `${colourTransition} ${focusRing} ${targetMin} ` +
    "disabled:cursor-not-allowed disabled:opacity-50 " +
    "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-xs not-disabled:not-aria-disabled:hover:bg-primary/90 " +
          "not-disabled:not-aria-disabled:active:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_20%)] " +
          // A theme's gradient, one per state, over the solid fill. A fill with transparency does not change a
          // background image, so each state has its own token; with none (the default) the solid fill shows.
          "bg-(image:--primary-gradient) not-disabled:not-aria-disabled:hover:bg-(image:--primary-gradient-hover) " +
          "not-disabled:not-aria-disabled:active:bg-(image:--primary-gradient-active)",
        secondary:
          "bg-secondary text-secondary-foreground shadow-xs " +
          // A pale fill: fading it towards the page would barely show, so hover and press both move it towards the text colour.
          "not-disabled:not-aria-disabled:hover:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_10%)] " +
          "not-disabled:not-aria-disabled:active:bg-[color-mix(in_oklab,var(--secondary),var(--foreground)_20%)]",
        outline:
          "border border-input bg-background text-foreground shadow-xs " +
          "not-disabled:not-aria-disabled:hover:bg-accent not-disabled:not-aria-disabled:hover:text-accent-foreground " +
          "not-disabled:not-aria-disabled:active:bg-[color-mix(in_oklab,var(--accent),var(--foreground)_10%)] " +
          "not-disabled:not-aria-disabled:active:text-accent-foreground",
        ghost:
          "text-foreground " +
          "not-disabled:not-aria-disabled:hover:bg-accent not-disabled:not-aria-disabled:hover:text-accent-foreground " +
          "not-disabled:not-aria-disabled:active:bg-[color-mix(in_oklab,var(--accent),var(--foreground)_10%)] " +
          "not-disabled:not-aria-disabled:active:text-accent-foreground",
        destructive:
          "bg-destructive text-destructive-foreground shadow-xs not-disabled:not-aria-disabled:hover:bg-destructive/90 " +
          "not-disabled:not-aria-disabled:active:bg-[color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]",
        link:
          "text-primary underline underline-offset-4 not-disabled:not-aria-disabled:hover:decoration-2 " +
          "not-disabled:not-aria-disabled:active:text-foreground not-disabled:not-aria-disabled:active:decoration-2",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-9 px-3",
        lg: "h-11 px-6 text-base",
        // A square button for one icon. Give it a name with aria-label (ACT-001b).
        icon: "size-10 px-0",
        // The other icon sizes shadcn has, matching sm and lg. The smallest is 24 by 24 pixels, the least ACT-006 allows.
        // 24 px with rounded corners: a 24 px square does not fit inside, so it gets a square target area too.
        "icon-xs": `size-6 px-0 ${targetArea}`,
        "icon-sm": "size-9 px-0",
        "icon-lg": "size-11 px-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export type ButtonProps = Omit<ButtonPrimitive.Props, "className"> & VariantProps<typeof buttonVariants> & { className?: string };

export function Button({ className, variant, size, render, type, ...props }: ButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      render={render}
      // A plain <button> defaults to "submit" inside a form; make that a choice.
      type={render ? type : (type ?? "button")}
      {...props}
    />
  );
}

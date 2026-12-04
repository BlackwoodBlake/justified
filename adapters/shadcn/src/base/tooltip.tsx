import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";

import { cn } from "../lib/utils";
import { enterFadeFast } from "../lib/styles";

/*
 * A tooltip built on Base UI, with shadcn's API for Base UI. Base UI opens it
 * when the trigger gets keyboard focus, closes it with Escape while focus stays
 * on the trigger, and keeps it open while the pointer moves onto it
 * (TXT-002a, TXT-002b). Do not set disableHoverablePopup, and do not wrap it in
 * anything that changes those three things.
 *
 *   - The trigger must be able to take focus: render it as a Button or a link
 *     with render={…}, never a plain span (TXT-002b).
 *   - A tooltip holds extra help only. What people need to finish the task
 *     goes on the page (TXT-002b).
 *   - On an icon-only button the tooltip uses the same words as the button's
 *     aria-label (ACT-001b).
 *
 * Text is 14 px, not shadcn's 12 px, and the colours are the foreground and
 * background pair, which the tokens check for contrast. There is no animation.
 * The open delay is 300 ms, as in the Radix version.
 */
export function TooltipProvider({ delay = 300, ...props }: TooltipPrimitive.Provider.Props) {
  return <TooltipPrimitive.Provider data-slot="tooltip-provider" delay={delay} {...props} />;
}

export function Tooltip(props: TooltipPrimitive.Root.Props) {
  return <TooltipPrimitive.Root data-slot="tooltip" {...props} />;
}

export function TooltipTrigger(props: TooltipPrimitive.Trigger.Props) {
  return <TooltipPrimitive.Trigger data-slot="tooltip-trigger" {...props} />;
}

export function TooltipContent({
  className,
  side = "top",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  children,
  ...props
}: Omit<TooltipPrimitive.Popup.Props, "className"> & { className?: string } & Pick<
    TooltipPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        className="z-50"
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
      >
        <TooltipPrimitive.Popup
          data-slot="tooltip-content"
          className={cn(
            "w-fit max-w-xs rounded-md bg-foreground px-3 py-1.5 text-sm text-balance text-background",
            enterFadeFast,
            className,
          )}
          {...props}
        >
          {children}
          <TooltipPrimitive.Arrow
            className={cn(
              "flex data-[side=top]:-bottom-[5px] data-[side=bottom]:-top-[5px] data-[side=bottom]:rotate-180",
              "data-[side=left]:-right-[7.5px] data-[side=left]:-rotate-90 data-[side=right]:-left-[7.5px] data-[side=right]:rotate-90",
            )}
          >
            <svg width={10} height={5} viewBox="0 0 10 5" aria-hidden="true" className="fill-foreground">
              <path d="M0 0 L5 5 L10 0 Z" />
            </svg>
          </TooltipPrimitive.Arrow>
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}

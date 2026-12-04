import { PreviewCard as PreviewCardPrimitive } from "@base-ui/react/preview-card";

import { cn } from "../lib/utils";
import { enterGrow } from "../lib/styles";

/*
 * A hover card built on Base UI's PreviewCard, with shadcn's API for Base UI.
 * Base UI opens it on hover and on keyboard focus of the trigger, closes it
 * with Escape, and keeps it open while the pointer is on the trigger or the
 * card; the close delay covers the small gap between them (TXT-002a). Do not
 * shorten closeDelay to zero.
 *
 *   - The card is extra information for sighted people. Screen readers do not
 *     get its content, so anything people need must also be on the page or
 *     behind the trigger's link (TXT-002b).
 *   - The trigger is a link (Base UI renders an <a>) or another element that
 *     can take focus.
 *   - Links or buttons inside the card are not covered by our rules yet.
 *
 * The delays sit on the trigger in Base UI: 500 ms to open and 300 ms to close,
 * as in the Radix version. There is no animation.
 */
export function HoverCard(props: PreviewCardPrimitive.Root.Props) {
  return <PreviewCardPrimitive.Root data-slot="hover-card" {...props} />;
}

export function HoverCardTrigger({ delay = 500, closeDelay = 300, ...props }: PreviewCardPrimitive.Trigger.Props) {
  return (
    <PreviewCardPrimitive.Trigger data-slot="hover-card-trigger" delay={delay} closeDelay={closeDelay} {...props} />
  );
}

export function HoverCardContent({
  className,
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  ...props
}: Omit<PreviewCardPrimitive.Popup.Props, "className"> & { className?: string } & Pick<
    PreviewCardPrimitive.Positioner.Props,
    "align" | "alignOffset" | "side" | "sideOffset"
  >) {
  return (
    <PreviewCardPrimitive.Portal data-slot="hover-card-portal">
      <PreviewCardPrimitive.Positioner
        className="z-50"
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
      >
        <PreviewCardPrimitive.Popup
          data-slot="hover-card-content"
          className={cn(
            "w-64 rounded-md border border-border bg-popover p-4 text-sm text-popover-foreground shadow-md outline-hidden",
            enterGrow,
            className,
          )}
          {...props}
        />
      </PreviewCardPrimitive.Positioner>
    </PreviewCardPrimitive.Portal>
  );
}

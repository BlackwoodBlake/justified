import type { ComponentProps } from "react";

import { cn } from "../lib/utils";

/**
 * A visible label. Every form control has one; a placeholder never replaces it.
 * Base UI has no label part of its own, so this is the browser's <label>, as in
 * shadcn's Base UI version.
 */
export function Label({ className, ...props }: ComponentProps<"label">) {
  return (
    <label
      data-slot="label"
      className={cn(
        "text-sm font-medium text-foreground select-none",
        "peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );
}

import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * A native <select> with our own chevron. The browser's arrow sits against
 * the edge and can't be spaced in most browsers, so it is hidden
 * (appearance-none) and an icon is drawn with room on the inline-end side.
 *
 * Still a real <select>: keyboard, screen readers and the phone's own picker
 * all keep working, which a custom dropdown would have to rebuild.
 */
export function NativeSelect({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <div className={cn("relative", className)}>
      <select
        {...props}
        className="h-11 w-full appearance-none rounded-xl border border-line-2 bg-surface ps-3 pe-10 text-[15px] text-text outline-none focus:border-accent"
      >
        {children}
      </select>

      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute end-3.5 top-1/2 size-4 -translate-y-1/2 text-muted"
      />
    </div>
  );
}

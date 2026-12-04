import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap text-sm font-semibold no-underline transition-[background-color,filter,color] duration-200 disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-45",
  {
    variants: {
      // iOS-style fills from the design: solid tint, card on page, fill on card.
      variant: {
        gradient: "bg-accent text-on-accent hover:brightness-110",
        glass: "bg-surface text-text hover:bg-surface-2",
        ghost: "bg-surface text-text hover:bg-surface-2",
        outline: "border border-line-2 bg-transparent text-text hover:bg-surface-2",
        tinted: "bg-surface text-accent hover:bg-surface-2",
        fill: "bg-surface-2 text-text hover:brightness-95 dark:hover:brightness-125",
        quiet: "bg-transparent text-muted hover:bg-surface-2 hover:text-text",
        icon: "bg-surface text-accent hover:bg-surface-2",
        link: "bg-transparent text-muted hover:text-text",
      },
      size: {
        default: "h-11 rounded-full px-4",
        compact: "h-10 rounded-full px-3.5",
        small: "h-8 rounded-full px-3",
        large: "h-12 rounded-full px-6 text-[15px]",
        icon: "size-11 rounded-full p-0",
        iconSmall: "size-9 rounded-full p-0",
      },
    },
    defaultVariants: {
      variant: "glass",
      size: "default",
    },
  },
);

export type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Component = asChild ? Slot.Root : "button";

  return (
    <Component
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

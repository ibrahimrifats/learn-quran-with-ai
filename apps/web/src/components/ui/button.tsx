import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap text-sm font-medium no-underline transition-[background-color,filter,color,box-shadow] duration-200 disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-45",
  {
    variants: {
      variant: {
        gradient: "bg-brand-gradient font-semibold brand-sheen hover:brightness-107",
        glass: "glass text-text hover:glass-hover",
        ghost: "glass text-text hover:glass-hover",
        outline: "glass text-text hover:glass-hover",
        quiet: "bg-transparent text-muted hover:glass-hover hover:text-text",
        icon: "glass text-text hover:glass-hover",
        link: "bg-transparent text-muted hover:text-text",
      },
      size: {
        default: "h-10 rounded-full px-4",
        compact: "h-9 rounded-full px-3.5",
        small: "h-8 rounded-full px-3",
        large: "h-12 rounded-full px-6 text-[15px]",
        icon: "size-10 rounded-full p-0",
        iconSmall: "size-8 rounded-full p-0",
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

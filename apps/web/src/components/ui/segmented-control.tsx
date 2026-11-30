import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
  disabled?: boolean;
  highlight?: boolean;
}

interface SegmentedControlProps<T extends string> {
  label: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  stretch?: boolean;
  className?: string;
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  stretch = false,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "glass gap-0.5 rounded-full p-1",
        stretch ? "flex w-full" : "inline-flex",
        className,
      )}
    >
      {options.map((option) => {
        const isActive = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isActive}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex h-8 items-center justify-center gap-1.5 rounded-full px-3.5 text-sm font-medium whitespace-nowrap text-muted transition-[background-color,color,box-shadow] duration-200 hover:text-text disabled:cursor-not-allowed disabled:opacity-40",
              stretch && "flex-1 px-2",
              isActive && "glass-active text-text shadow-tab",
              isActive && option.highlight && "bg-brand-gradient font-semibold brand-sheen",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

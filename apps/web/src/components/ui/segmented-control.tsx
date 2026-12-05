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
  /** An option is about to be chosen (hover, focus, press): a chance to start slow work early. */
  onOptionIntent?: (value: T) => void;
  className?: string;
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  stretch = false,
  onOptionIntent,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      // iOS segmented control (design: 11px track, 9px thumb, card on fill).
      className={cn(
        "gap-0.5 rounded-[11px] bg-surface-2 p-0.5",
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
            onPointerEnter={onOptionIntent && (() => onOptionIntent(option.value))}
            onPointerDown={onOptionIntent && (() => onOptionIntent(option.value))}
            onFocus={onOptionIntent && (() => onOptionIntent(option.value))}
            className={cn(
              "inline-flex h-9 items-center justify-center gap-1.5 rounded-[9px] px-3.5 text-sm font-semibold whitespace-nowrap text-muted transition-[background-color,color,box-shadow] duration-200 hover:text-text disabled:cursor-not-allowed disabled:opacity-40",
              stretch && "flex-1 px-2",
              isActive && "bg-surface text-text shadow-tab",
              isActive && option.highlight && "text-accent hover:text-accent",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

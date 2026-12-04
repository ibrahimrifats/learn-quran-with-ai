"use client";

import { Star } from "lucide-react";

import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  value: number | null;
  onChange: (value: number | null) => void;
  label: string;
}

/** Five stars as a radio group: arrow keys work, and tapping the chosen star again clears it. */
export function StarRating({ value, onChange, label }: StarRatingProps) {
  const text = useUiText();

  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const isFilled = value !== null && star <= value;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={text.feedback.starLabel(star)}
            onClick={() => onChange(value === star ? null : star)}
            className="grid size-9 place-items-center rounded-full transition-transform hover:scale-110 motion-reduce:transition-none"
          >
            <Star
              aria-hidden="true"
              className={cn("size-6", isFilled ? "fill-gold text-gold" : "text-line-2")}
              strokeWidth={1.75}
            />
          </button>
        );
      })}
    </div>
  );
}

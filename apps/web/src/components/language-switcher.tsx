"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";

import { LanguageFlag } from "@/components/language-flag";
import { LanguageOptions } from "@/components/language-options";
import { useLanguage } from "@/components/providers/language-provider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";

type TriggerVariant = "pill" | "menu-item";

interface LanguageSwitcherProps {
  variant?: TriggerVariant;
  /** Flag only when the surrounding @container is under 720px wide (the reader's top bar). */
  compact?: boolean;
  /** Flag only, always (the reader's narrow icon rail). */
  iconOnly?: boolean;
  className?: string;
}

export function LanguageSwitcher({ variant = "pill", compact = false, iconOnly = false, className }: LanguageSwitcherProps) {
  const text = useUiText();
  const { currentLanguage } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  const triggerLabel = text.language.change(currentLanguage.nameEnglish);
  const codeLabel = currentLanguage.code.toUpperCase();

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        {variant === "pill" ? (
          <button
            type="button"
            aria-label={triggerLabel}
            className={cn(
              "inline-flex h-11 items-center gap-2 rounded-full bg-surface px-3.5 text-text transition-colors duration-200 hover:bg-surface-2",
              compact && "@max-[720px]:size-11 @max-[720px]:justify-center @max-[720px]:px-0",
              iconOnly && "size-11 justify-center px-0",
              className,
            )}
          >
            <span aria-hidden="true" className="text-lg leading-none">
              <LanguageFlag language={currentLanguage} fallback="icon" />
            </span>
            {!iconOnly && (
              <>
                <span className={cn("text-sm font-semibold", compact && "@max-[720px]:hidden")}>{codeLabel}</span>
                <ChevronDown
                  aria-hidden="true"
                  className={cn("size-4", compact && "@max-[720px]:hidden")}
                  strokeWidth={2}
                />
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            aria-label={triggerLabel}
            className={cn(
              "flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3.5 text-start text-base font-medium text-text hover:bg-surface-2",
              className,
            )}
          >
            <span className="inline-flex items-center gap-2.5">
              <span aria-hidden="true" className="text-lg leading-none">
                <LanguageFlag language={currentLanguage} fallback="icon" />
              </span>
              {text.language.label}
            </span>
            <span className="text-sm font-semibold text-muted">{codeLabel}</span>
          </button>
        )}
      </PopoverTrigger>

      <PopoverContent className={cn("rounded-3xl p-2", layoutClasses.popover.language)}>
        <LanguageOptions
          onSelected={() => setIsOpen(false)}
          listClassName="max-h-[min(380px,60vh)] overflow-y-auto overscroll-contain"
        />
      </PopoverContent>
    </Popover>
  );
}

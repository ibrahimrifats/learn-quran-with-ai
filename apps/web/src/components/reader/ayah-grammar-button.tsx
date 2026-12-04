"use client";

import { Languages, Lightbulb, type LucideIcon } from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { layoutClasses } from "@/config/layout-classes";
import { useUiText } from "@/i18n/ui-text/client";

interface ComingSoonActionProps {
  icon: LucideIcon;
  label: string;
  ariaLabel: string;
  message: string;
}

/**
 * An ayah action whose content is not in the app yet. Grammar needs a
 * verified morphology dataset and Tadabbur needs reviewed reflections
 * (INVARIANT 2: never AI-written), so for now each one says so honestly.
 */
function ComingSoonAction({ icon: Icon, label, ariaLabel, message }: ComingSoonActionProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" aria-label={ariaLabel} className={layoutClasses.reader.ayahAction}>
          <Icon aria-hidden="true" className="size-4" strokeWidth={2} />
          <span aria-hidden="true">{label}</span>
        </button>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-[min(300px,calc(100vw-32px))] p-4 text-sm leading-relaxed text-muted">
        {message}
      </PopoverContent>
    </Popover>
  );
}

export function AyahGrammarButton({ reference }: { reference: string }) {
  const text = useUiText();
  return (
    <ComingSoonAction
      icon={Languages}
      label={text.reader.grammar}
      ariaLabel={text.reader.grammarLabel(reference)}
      message={text.reader.grammarSoon}
    />
  );
}

export function AyahTadabburButton({ reference }: { reference: string }) {
  const text = useUiText();
  return (
    <ComingSoonAction
      icon={Lightbulb}
      label={text.reader.tadabbur}
      ariaLabel={text.reader.tadabburLabel(reference)}
      message={text.reader.tadabburSoon}
    />
  );
}

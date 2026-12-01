"use client";

import { Download } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { layoutClasses } from "@/config/layout-classes";
import { useInstallPrompt } from "@/hooks/use-install-prompt";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";

export function InstallAppPopover() {
  const text = useUiText();
  const { canPromptInstall, isInstalled, promptInstall } = useInstallPrompt();
  const [isOpen, setIsOpen] = useState(false);

  if (isInstalled) return null;

  const handleInstall = async () => {
    await promptInstall();
    setIsOpen(false);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button variant="glass" aria-label={text.nav.installLabel} className="max-tablet:size-10 max-tablet:px-0">
          <Download aria-hidden="true" className="size-[18px]" strokeWidth={2} />
          <span className="max-tablet:hidden">{text.nav.install}</span>
        </Button>
      </PopoverTrigger>

      <PopoverContent aria-label={text.install.title} className={cn("p-5", layoutClasses.popover.install)}>
        <div className="font-heading text-lg font-semibold">{text.install.title}</div>

        <p className="mt-1.5 mb-4 text-sm leading-[1.55] text-muted">{text.install.body}</p>

        <Button
          variant="gradient"
          className="w-full"
          disabled={!canPromptInstall}
          onClick={handleInstall}
        >
          {text.install.action}
        </Button>

        <div className="mt-4 border-t border-line pt-4 text-sm leading-relaxed text-muted">
          <strong className="font-semibold text-text">{text.install.iosTitle}</strong>{" "}
          {text.install.iosSteps}
        </div>

        <PopoverClose asChild>
          <Button variant="ghost" className="mt-4 w-full">
            {text.install.dismiss}
          </Button>
        </PopoverClose>
      </PopoverContent>
    </Popover>
  );
}

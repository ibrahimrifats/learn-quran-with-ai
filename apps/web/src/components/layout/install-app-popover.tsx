"use client";

import { ChevronLeft, Download, Smartphone, WifiOff, X, Zap, type LucideIcon } from "lucide-react";
import { Dialog } from "radix-ui";
import { useState, type ReactElement } from "react";

import { NoorLogoImage } from "@/components/brand/noor-logo";
import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { useInstallPrompt } from "@/hooks/use-install-prompt";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";

/**
 * "Install Noor" dialog. Chrome, Edge and Samsung Internet on Android (and
 * desktop) offer a real install prompt (`beforeinstallprompt`). iPhone and
 * iPad have no such API, and some browsers never fire it, so there the
 * Install button shows the manual Add to Home Screen steps instead of being
 * disabled.
 */
export function InstallAppPopover({ trigger }: { trigger?: ReactElement } = {}) {
  const text = useUiText();
  const { canPromptInstall, isIos, isInstalled, promptInstall } = useInstallPrompt();
  const [isOpen, setIsOpen] = useState(false);
  const [showSteps, setShowSteps] = useState(false);

  if (isInstalled) return null;

  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) setShowSteps(false);
  };

  const handleInstall = async () => {
    if (!canPromptInstall) {
      setShowSteps(true);
      return;
    }

    const accepted = await promptInstall();
    if (accepted) handleOpenChange(false);
  };

  const features: { icon: LucideIcon; label: string }[] = [
    { icon: Zap, label: text.install.features.instant },
    { icon: WifiOff, label: text.install.features.offline },
    { icon: Smartphone, label: text.install.features.native },
  ];

  const steps = isIos ? text.install.iosStepsList : text.install.otherStepsList;

  return (
    <Dialog.Root open={isOpen} onOpenChange={handleOpenChange}>
      <Dialog.Trigger asChild>
        {trigger ?? (
        <Button variant="glass" aria-label={text.nav.installLabel} className="max-tablet:size-10 max-tablet:px-0">
          <Download aria-hidden="true" className="size-[18px]" strokeWidth={2} />
          <span className="max-tablet:hidden">{text.nav.install}</span>
        </Button>
      )}
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-md" />

        <Dialog.Content
          className={cn(
            "fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-32px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto",
            "rounded-[32px] border border-line bg-surface px-6 pt-8 pb-6 text-center text-text shadow-elevation outline-none tablet:px-8",
            layoutClasses.popover.installDialog,
          )}
        >
          {/* Soft glow behind the icon, from the theme's accent. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(circle_at_50%_40%,var(--glow),transparent_65%)]"
          />

          <Dialog.Close
            aria-label={text.install.close}
            className="absolute end-4 top-4 grid size-11 place-items-center rounded-full bg-surface-2 text-text hover:brightness-95"
          >
            <X aria-hidden="true" className="size-5" strokeWidth={2.2} />
          </Dialog.Close>

          <div className="relative mx-auto w-fit">
            <NoorLogoImage size={96} className="shadow-glow" />
            <span
              aria-hidden="true"
              className="absolute -end-3 -bottom-3 grid size-11 place-items-center rounded-full border border-line bg-surface text-accent shadow-tab"
            >
              <Download className="size-5" strokeWidth={2.2} />
            </span>
          </div>

          <Dialog.Title className="relative mt-7 font-heading text-[28px] leading-tight font-bold tracking-[-0.02em] tablet:text-[32px]">
            {showSteps ? text.install.stepsTitle : text.install.title}
          </Dialog.Title>

          {showSteps ? (
            <ol className="relative mt-5 flex flex-col gap-2.5 text-start">
              {steps.map((step, index) => (
                <li key={step} className="flex items-start gap-3 rounded-2xl bg-surface-2 p-3.5 text-[15px] leading-snug">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-accent text-sm font-bold text-surface">
                    {index + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          ) : (
            <>
              <Dialog.Description className="relative mt-2.5 text-base leading-normal text-muted tablet:text-[17px]">
                {text.install.body}
              </Dialog.Description>

              <ul className="relative mt-6 grid grid-cols-3 divide-x divide-line rounded-2xl bg-surface-2 py-4 rtl:divide-x-reverse">
                {features.map(({ icon: Icon, label }) => (
                  <li key={label} className="flex flex-col items-center gap-2 px-1.5 text-[13px] leading-tight tablet:text-sm">
                    <Icon aria-hidden="true" className="size-6 text-accent" strokeWidth={2} />
                    {label}
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="relative mt-6 flex flex-col gap-3">
            {showSteps ? (
              <Button variant="glass" size="large" className="h-13 w-full text-base" onClick={() => setShowSteps(false)}>
                <ChevronLeft aria-hidden="true" className="size-5 rtl:-scale-x-100" />
                {text.install.back}
              </Button>
            ) : (
              <Button variant="gradient" size="large" className="h-14 w-full text-[17px]" onClick={handleInstall}>
                <Download aria-hidden="true" className="size-5" strokeWidth={2.2} />
                {text.install.action}
              </Button>
            )}

            <Dialog.Close asChild>
              <Button variant="outline" size="large" className="h-13 w-full text-base">
                {text.install.dismiss}
              </Button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

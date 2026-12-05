"use client";

import { ChevronLeft, Download, Smartphone, WifiOff, X, Zap, type LucideIcon } from "lucide-react";
import { Dialog } from "radix-ui";
import { useEffect, useState, type ReactElement } from "react";

import { Button } from "@/components/ui/button";
import { layoutClasses } from "@/config/layout-classes";
import { useInstallPrompt } from "@/hooks/use-install-prompt";
import { useUiText } from "@/i18n/ui-text/client";
import { DIALOG_LOGO_SRC, warmBrandAssets, warmBrandAssetsWhenIdle } from "@/lib/brand/brand-assets";
import { cn } from "@/lib/utils";

import { InstallDialogBackdrop } from "./install-dialog-backdrop";

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#5EEAD4]";
const ghostButton = cn(
  "flex h-12 w-full items-center justify-center gap-2 rounded-3xl border border-white/20 text-base font-semibold text-[#F3EEE6]",
  "transition-[background-color,border-color] duration-200 hover:border-white/32 hover:bg-white/6",
  focusRing,
);

/**
 * "Install Noor" dialog, on the night-scene brand card (always dark, like the
 * tafseer card). Chrome, Edge and Samsung Internet offer a real install
 * prompt (`beforeinstallprompt`). iPhone and iPad have no such API, and some
 * browsers never fire it, so there the Install button shows the manual Add to
 * Home Screen steps instead of being disabled.
 *
 * Its logo, picture and serif are warmed at idle and again on hover or tap,
 * so the dialog paints complete on its first frame.
 */
export function InstallAppPopover({ trigger }: { trigger?: ReactElement } = {}) {
  const text = useUiText();
  const { canPromptInstall, isIos, isInstalled, promptInstall } = useInstallPrompt();
  const [isOpen, setIsOpen] = useState(false);
  const [showSteps, setShowSteps] = useState(false);

  useEffect(() => {
    if (!isInstalled) return warmBrandAssetsWhenIdle("installDialog");
  }, [isInstalled]);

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

  const warmOnIntent = () => warmBrandAssets("installDialog");

  const features: { icon: LucideIcon; label: string }[] = [
    { icon: Zap, label: text.install.features.instant },
    { icon: WifiOff, label: text.install.features.offline },
    { icon: Smartphone, label: text.install.features.native },
  ];

  const steps = isIos ? text.install.iosStepsList : text.install.otherStepsList;

  return (
    <Dialog.Root open={isOpen} onOpenChange={handleOpenChange}>
      <Dialog.Trigger asChild onPointerEnter={warmOnIntent} onPointerDown={warmOnIntent} onFocus={warmOnIntent}>
        {trigger ?? (
          <Button variant="glass" aria-label={text.nav.installLabel} className="max-tablet:size-10 max-tablet:px-0">
            <Download aria-hidden="true" className="size-[18px]" strokeWidth={2} />
            <span className="max-tablet:hidden">{text.nav.install}</span>
          </Button>
        )}
      </Dialog.Trigger>

      <Dialog.Portal>
        {/* A light blur: a wide one is redrawn over the whole page and stutters on low-end phones. */}
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm" />

        <Dialog.Content
          className={cn(
            "fixed top-1/2 left-1/2 z-50 isolate max-h-[calc(100dvh-32px)] -translate-x-1/2 -translate-y-1/2 overflow-x-hidden overflow-y-auto",
            "flex flex-col items-center rounded-[32px] border border-white/14 bg-[#0D1528] px-6 pb-6 text-center text-[#F3EEE6] outline-none",
            layoutClasses.popover.installDialog,
          )}
        >
          <InstallDialogBackdrop />

          <Dialog.Close
            aria-label={text.install.close}
            className={cn(
              "absolute end-4 top-4 grid size-10 place-items-center rounded-full border border-white/18 bg-white/10 backdrop-blur-[14px]",
              "transition-colors duration-200 hover:bg-white/18",
              focusRing,
            )}
          >
            <X aria-hidden="true" className="size-4" strokeWidth={2.4} />
          </Dialog.Close>

          {/* eslint-disable-next-line @next/next/no-img-element -- a 5 KB WebP that must paint with the dialog: next/image would lazy-load it after open. */}
          <img
            src={DIALOG_LOGO_SRC}
            alt=""
            width={96}
            height={96}
            fetchPriority="high"
            className="mt-14 size-24 shrink-0 rounded-[22%]"
          />

          <Dialog.Title className="mt-[26px] text-[30px] leading-[1.15] font-bold tracking-[-0.005em]">
            {showSteps ? text.install.stepsTitle : <BrandedTitle title={text.install.title} brand={text.brand.name} />}
          </Dialog.Title>

          {showSteps ? (
            <ol className="mt-5 flex w-full flex-col gap-2.5 text-start">
              {steps.map((step, index) => (
                <li
                  key={step}
                  className="flex items-start gap-3 rounded-2xl border border-white/12 bg-white/6 p-3.5 text-[15px] leading-snug"
                >
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#5EEAD4] text-sm font-bold text-[#052A33]">
                    {index + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          ) : (
            <>
              <Dialog.Description className="mt-2 max-w-[344px] text-[15px] leading-[1.6] text-[#F3EEE6]/72">
                {text.install.body}
              </Dialog.Description>

              {/* No backdrop blur here: the panel sits on the flat card colour, where a blur shows nothing but costs a full redraw. */}
              <ul className="mt-5 grid w-full grid-cols-3 divide-x divide-white/10 rounded-[20px] border border-white/12 bg-white/6 px-1.5 py-3.5 rtl:divide-x-reverse">
                {features.map(({ icon: Icon, label }) => (
                  <li key={label} className="flex flex-col items-center gap-1.5 px-1 text-[13px] leading-tight font-medium">
                    <Icon aria-hidden="true" className="size-6 text-[#5EEAD4]" strokeWidth={1.8} />
                    {label}
                  </li>
                ))}
              </ul>
            </>
          )}

          <div className="mt-5 flex w-full flex-col gap-2.5">
            {showSteps ? (
              <button type="button" className={ghostButton} onClick={() => setShowSteps(false)}>
                <ChevronLeft aria-hidden="true" className="size-5 rtl:-scale-x-100" />
                {text.install.back}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleInstall}
                className={cn(
                  "flex h-[54px] w-full items-center justify-center gap-2.5 rounded-[27px] text-lg font-bold text-[#052A33]",
                  "bg-[linear-gradient(90deg,#5BEFB4_0%,#3FD3C2_50%,#2EBDF3_100%)]",
                  "transition-[transform,filter] duration-200 hover:brightness-[1.06] active:scale-[0.98] motion-reduce:transition-none",
                  focusRing,
                )}
              >
                <Download aria-hidden="true" className="size-5" strokeWidth={2.2} />
                {text.install.action}
              </button>
            )}

            <Dialog.Close className={ghostButton}>{text.install.dismiss}</Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Sets the brand name in the brand serif, wherever the translation puts it ("Install Noor", "Noor ইনস্টল করুন"). */
function BrandedTitle({ title, brand }: { title: string; brand: string }) {
  const at = title.indexOf(brand);
  if (at < 0) return title;

  return (
    <>
      {title.slice(0, at)}
      <span className="font-display text-[34px]">{brand}</span>
      {title.slice(at + brand.length)}
    </>
  );
}

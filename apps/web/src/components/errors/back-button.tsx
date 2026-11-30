"use client";

import { ArrowLeft } from "lucide-react";
import { useRouter } from "next/navigation";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { Button } from "@/components/ui/button";
import { withLocale } from "@/lib/locale-path";

export function BackButton({ label }: { label: string }) {
  const router = useRouter();
  const locale = useCurrentLocale();

  // A visitor who opened a broken link directly has no page to go back to,
  // so "back" would leave the site; send them home instead.
  const handleBack = () => {
    const cameFromThisSite = document.referrer.startsWith(window.location.origin);

    if (cameFromThisSite && window.history.length > 1) router.back();
    else router.push(withLocale(locale, "/"));
  };

  return (
    <Button variant="glass" size="large" onClick={handleBack}>
      <ArrowLeft aria-hidden="true" className="size-[18px]" strokeWidth={2} />
      {label}
    </Button>
  );
}

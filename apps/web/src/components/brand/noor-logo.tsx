"use client";

import Image from "next/image";

import { LocaleLink } from "@/components/navigation/locale-link";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";

const LOGO_SOURCES = {
  compact: "/brand/logo-80.webp",
  small: "/brand/logo-128.png",
  large: "/brand/logo-256.png",
} as const;

interface NoorLogoImageProps {
  size: number;
  className?: string;
}

/**
 * The logo files are already resized for their display size, so the image
 * optimizer is skipped (it also needs `sharp`, which this project doesn't build).
 * Eager but low priority, which also stops React from adding a preload
 * for it: that preload competed with the page's real LCP (the hero poster,
 * the Quran font) for a 32 px icon.
 */
export function NoorLogoImage({ size, className }: NoorLogoImageProps) {
  const source = size <= 40 ? LOGO_SOURCES.compact : size <= 64 ? LOGO_SOURCES.small : LOGO_SOURCES.large;

  return (
    <Image
      src={source}
      alt=""
      width={size}
      height={size}
      unoptimized
      loading="eager"
      fetchPriority="low"
      className={cn("shrink-0 rounded-[22%]", className)}
    />
  );
}

interface NoorLogoProps {
  href?: string;
  compact?: boolean;
  hideNameOnMobile?: boolean;
  className?: string;
}

export function NoorLogo({
  href = "/",
  compact = false,
  hideNameOnMobile = false,
  className,
}: NoorLogoProps) {
  const text = useUiText();

  return (
    <LocaleLink
      href={href}
      aria-label={text.brand.homeLabel}
      className={cn("inline-flex items-center gap-3 text-inherit no-underline", className)}
    >
      <NoorLogoImage size={compact ? 32 : 40} />

      <span
        className={cn(
          "font-heading font-bold tracking-[-0.02em]",
          compact ? "text-xl" : "text-[22px]",
          hideNameOnMobile && "max-tablet:hidden",
        )}
      >
        {text.brand.name}
      </span>
    </LocaleLink>
  );
}

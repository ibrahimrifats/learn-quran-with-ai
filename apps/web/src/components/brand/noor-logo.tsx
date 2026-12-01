"use client";

import Image from "next/image";

import { LocaleLink } from "@/components/navigation/locale-link";
import { useUiText } from "@/i18n/ui-text/client";
import { cn } from "@/lib/utils";

const LOGO_SOURCES = {
  small: "/brand/logo-128.png",
  large: "/brand/logo-256.png",
} as const;

interface NoorLogoImageProps {
  size: number;
  className?: string;
}

/**
 * The PNGs are already resized for their display size, so the image
 * optimizer is skipped (it also needs `sharp`, which this project doesn't build).
 */
export function NoorLogoImage({ size, className }: NoorLogoImageProps) {
  const source = size <= 64 ? LOGO_SOURCES.small : LOGO_SOURCES.large;

  return (
    <Image
      src={source}
      alt=""
      width={size}
      height={size}
      unoptimized
      priority={size <= 64}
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

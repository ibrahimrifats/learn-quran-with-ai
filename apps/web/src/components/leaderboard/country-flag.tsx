import type { ReactNode } from "react";

interface CountryFlagProps {
  code: string;
  className?: string;
}

/**
 * Crisp inline SVG flags so country flags load reliably on Windows browsers
 * (where Unicode flag emojis render as two-letter codes like "US" or "BD")
 * and work offline with zero external network requests.
 */
const INLINE_FLAGS: Record<string, ReactNode> = {
  CN: (
    <>
      <rect width="24" height="16" fill="#DE2910" />
      <polygon points="4.5,2.4 5.1,4.2 7,4.2 5.5,5.3 6,7.1 4.5,6 3,7.1 3.5,5.3 2,4.2 3.9,4.2" fill="#FFDE00" />
      <g fill="#FFDE00">
        <circle cx="8.6" cy="2.2" r="0.6" />
        <circle cx="9.8" cy="3.8" r="0.6" />
        <circle cx="9.8" cy="5.8" r="0.6" />
        <circle cx="8.6" cy="7.4" r="0.6" />
      </g>
    </>
  ),
  CA: (
    <>
      <rect width="24" height="16" fill="#FFF" />
      <rect width="6" height="16" fill="#D80621" />
      <rect x="18" width="6" height="16" fill="#D80621" />
      <path d="M12 3.4l.9 2.3 1.7-.7-.6 2.1 1.6.4-.8 1.4 1 .7-2.6.8.2 1.2h-2.8l.2-1.2-2.6-.8 1-.7-.8-1.4 1.6-.4-.6-2.1 1.7.7z" fill="#D80621" />
      <rect x="11.65" y="10.8" width="0.7" height="2.4" fill="#D80621" />
    </>
  ),
  IN: (
    <>
      <rect width="24" height="5.33" fill="#FF9933" />
      <rect y="5.33" width="24" height="5.34" fill="#FFF" />
      <rect y="10.67" width="24" height="5.33" fill="#138808" />
      <circle cx="12" cy="8" r="2.1" fill="none" stroke="#000080" strokeWidth="0.6" />
      <circle cx="12" cy="8" r="0.5" fill="#000080" />
    </>
  ),
  FR: (
    <>
      <rect width="8" height="16" fill="#002395" />
      <rect x="8" width="8" height="16" fill="#FFF" />
      <rect x="16" width="8" height="16" fill="#ED2939" />
    </>
  ),
  DE: (
    <>
      <rect width="24" height="5.33" fill="#000" />
      <rect y="5.33" width="24" height="5.34" fill="#DD0000" />
      <rect y="10.67" width="24" height="5.33" fill="#FFCE00" />
    </>
  ),
  US: (
    <>
      <rect width="24" height="16" fill="#B22234" />
      <path d="M0 2.46h24M0 4.92h24M0 7.38h24M0 9.85h24M0 12.31h24M0 14.77h24" stroke="#FFF" strokeWidth="1.23" />
      <rect width="10.5" height="8.6" fill="#3C3B6E" />
      <g fill="#FFF">
        <circle cx="2" cy="2" r="0.55" /><circle cx="4.2" cy="2" r="0.55" /><circle cx="6.4" cy="2" r="0.55" /><circle cx="8.6" cy="2" r="0.55" />
        <circle cx="3.1" cy="3.6" r="0.55" /><circle cx="5.3" cy="3.6" r="0.55" /><circle cx="7.5" cy="3.6" r="0.55" />
        <circle cx="2" cy="5.2" r="0.55" /><circle cx="4.2" cy="5.2" r="0.55" /><circle cx="6.4" cy="5.2" r="0.55" /><circle cx="8.6" cy="5.2" r="0.55" />
        <circle cx="3.1" cy="6.8" r="0.55" /><circle cx="5.3" cy="6.8" r="0.55" /><circle cx="7.5" cy="6.8" r="0.55" />
      </g>
    </>
  ),
  GB: (
    <>
      <rect width="24" height="16" fill="#012169" />
      <path d="M0 0l24 16M24 0L0 16" stroke="#FFF" strokeWidth="3.2" />
      <path d="M0 0l24 16M24 0L0 16" stroke="#C8102E" strokeWidth="1.6" />
      <path d="M12 0v16M0 8h24" stroke="#FFF" strokeWidth="4.8" />
      <path d="M12 0v16M0 8h24" stroke="#C8102E" strokeWidth="2.8" />
    </>
  ),
  BD: (
    <>
      <rect width="24" height="16" fill="#006A4E" />
      <circle cx="10.8" cy="8" r="4.8" fill="#F42A41" />
    </>
  ),
  TR: (
    <>
      <rect width="24" height="16" fill="#E30A17" />
      <circle cx="9.6" cy="8" r="4" fill="#FFF" />
      <circle cx="10.8" cy="8" r="3.2" fill="#E30A17" />
      <polygon points="14.5,6.2 15.1,7.6 16.6,7.7 15.4,8.6 15.8,10 14.5,9.2 13.2,10 13.6,8.6 12.4,7.7 13.9,7.6" fill="#FFF" />
    </>
  ),
  KE: (
    <>
      <rect width="24" height="4.8" fill="#000" />
      <rect y="4.8" width="24" height="1" fill="#FFF" />
      <rect y="5.8" width="24" height="4.4" fill="#BB0000" />
      <rect y="10.2" width="24" height="1" fill="#FFF" />
      <rect y="11.2" width="24" height="4.8" fill="#006600" />
      <ellipse cx="12" cy="8" rx="2.1" ry="3.8" fill="#BB0000" stroke="#FFF" strokeWidth="0.6" />
      <circle cx="12" cy="8" r="0.7" fill="#FFF" />
    </>
  ),
  ID: (
    <>
      <rect width="24" height="8" fill="#CE1126" />
      <rect y="8" width="24" height="8" fill="#FFF" />
    </>
  ),
  PK: (
    <>
      <rect width="24" height="16" fill="#01411C" />
      <rect width="6" height="16" fill="#FFF" />
      <circle cx="15" cy="8" r="4.2" fill="#FFF" />
      <circle cx="16.4" cy="7.2" r="3.5" fill="#01411C" />
      <polygon points="17.2,5.1 17.6,6.1 18.6,6.2 17.8,6.8 18.1,7.8 17.2,7.2 16.3,7.8 16.6,6.8 15.8,6.2 16.8,6.1" fill="#FFF" />
    </>
  ),
  EG: (
    <>
      <rect width="24" height="5.33" fill="#CE1126" />
      <rect y="5.33" width="24" height="5.34" fill="#FFF" />
      <rect y="10.67" width="24" height="5.33" fill="#000" />
      <rect x="10.8" y="6.6" width="2.4" height="2.8" rx="0.6" fill="#C09300" />
    </>
  ),
  MY: (
    <>
      <rect width="24" height="16" fill="#CC0001" />
      <path d="M0 2.3h24M0 4.6h24M0 6.9h24M0 9.2h24M0 11.5h24M0 13.8h24" stroke="#FFF" strokeWidth="1.15" />
      <rect width="12" height="9.2" fill="#010066" />
      <circle cx="5.2" cy="4.6" r="2.6" fill="#FFCC00" />
      <circle cx="6.2" cy="4.6" r="2.2" fill="#010066" />
      <circle cx="8.6" cy="4.6" r="1.2" fill="#FFCC00" />
    </>
  ),
  SA: (
    <>
      <rect width="24" height="16" fill="#006C35" />
      <rect x="5" y="5.4" width="14" height="1.6" rx="0.8" fill="#FFF" />
      <rect x="6.5" y="10.2" width="11" height="1" rx="0.5" fill="#FFF" />
    </>
  ),
};

export function CountryFlag({ code, className }: CountryFlagProps) {
  const upper = code.trim().toUpperCase();
  const svg = INLINE_FLAGS[upper];

  if (svg) {
    return (
      <svg
        viewBox="0 0 24 16"
        width={22}
        height={15}
        aria-hidden="true"
        className={className ?? "shrink-0 rounded-[2px] shadow-[0_0_0_1px_rgba(0,0,0,0.08)]"}
      >
        {svg}
      </svg>
    );
  }

  return (
    <img
      src={`https://flagcdn.com/w40/${upper.toLowerCase()}.png`}
      alt=""
      width={22}
      height={15}
      loading="lazy"
      aria-hidden="true"
      className={className ?? "h-[15px] w-[22px] shrink-0 rounded-[2px] object-cover shadow-[0_0_0_1px_rgba(0,0,0,0.08)]"}
    />
  );
}

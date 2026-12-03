/**
 * Our own grain-gradient background: three soft colour blobs (emerald, sky,
 * gold) blurred together, with fine film grain on top from an SVG noise
 * filter. It is inline SVG, so it costs no image request, scales to any
 * size, and takes its colours from the theme tokens, so light and dark mode
 * both work. Decorative only (aria-hidden).
 */
export function GrainBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-surface-2">
      <svg className="size-full" preserveAspectRatio="none" viewBox="0 0 600 400">
        <defs>
          <filter id="tafseer-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="55" />
          </filter>
          <filter id="tafseer-grain" x="0" y="0" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>

        <g filter="url(#tafseer-blur)" opacity="0.55">
          <circle cx="110" cy="80" r="150" style={{ fill: "var(--accent)" }} />
          <circle cx="520" cy="120" r="140" fill="#38bdf8" />
          <circle cx="330" cy="360" r="150" style={{ fill: "var(--gold)" }} opacity="0.7" />
        </g>

        <rect width="600" height="400" filter="url(#tafseer-grain)" opacity="0.22" style={{ mixBlendMode: "overlay" }} />
      </svg>

      {/* Keeps text readable over the colour in both themes. */}
      <div className="absolute inset-0 bg-surface/45" />
    </div>
  );
}

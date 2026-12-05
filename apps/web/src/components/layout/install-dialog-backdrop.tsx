import { NIGHT_SCENE_SRC } from "@/lib/brand/brand-assets";

/**
 * The install dialog's painted night: sky picture, a mosque silhouette on
 * the horizon, a fade into the card's ink (#0D1528), a cyan glow in the far
 * corner and fine film grain. Decorative, behind the content (the dialog is
 * `isolate`, so -z-10 stays inside it).
 */
export function InstallDialogBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      {/* eslint-disable-next-line @next/next/no-img-element -- an 18 KB WebP warmed before the dialog opens; next/image would lazy-load it. */}
      <img
        src={NIGHT_SCENE_SRC}
        alt=""
        width={928}
        height={520}
        fetchPriority="high"
        className="absolute inset-x-0 top-0 h-[260px] w-full object-cover"
      />

      <MosqueSilhouette className="absolute end-[22px] top-[158px] h-[52px] w-[104px] rtl:-scale-x-100" />

      <div className="absolute inset-x-0 top-0 h-[262px] bg-[linear-gradient(180deg,rgba(13,21,40,0)_40%,rgba(13,21,40,0.78)_78%,#0D1528_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_100%_100%,rgba(34,195,240,0.16)_0,rgba(34,195,240,0)_45%)]" />
      <div className="film-grain absolute inset-0 opacity-[0.22]" />
    </div>
  );
}

function MosqueSilhouette({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 168 84" fill="#0B1222" className={className}>
      <rect x="0" y="72" width="168" height="12" />
      <rect x="20" y="22" width="7" height="54" />
      <path d="M23.5 6 L27 18 L20 18 Z" />
      <rect x="18" y="30" width="11" height="3" rx="1.5" />
      <rect x="146" y="14" width="8" height="62" />
      <path d="M150 0 L154 10 L146 10 Z" />
      <rect x="144" y="24" width="12" height="3" rx="1.5" />
      <rect x="48" y="50" width="86" height="26" />
      <path d="M58 52 C58 30 78 22 91 14 C104 22 124 30 124 52 Z" />
      <rect x="90" y="6" width="2" height="9" />
      <circle cx="91" cy="5" r="2.2" />
      <path d="M34 62 C34 52 40 48 45 46 C50 48 56 52 56 62 Z" />
      <rect x="34" y="60" width="22" height="16" />
      <path d="M126 62 C126 52 132 48 137 46 C142 48 148 52 148 62 Z" />
      <rect x="126" y="60" width="22" height="16" />
    </svg>
  );
}

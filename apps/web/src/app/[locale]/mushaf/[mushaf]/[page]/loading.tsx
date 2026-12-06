import { AppShell } from "@/components/layout/app-shell";

const block = "animate-pulse rounded-2xl bg-surface-2 motion-reduce:animate-none";

/**
 * Shown while a mushaf page that was not prerendered is built. Same frame as
 * the page (header, then a page box of the same shape), so nothing moves
 * when the real page arrives.
 */
export default function MushafPageLoading() {
  return (
    <AppShell current="home">
      <div aria-busy="true" className="mx-auto flex w-full flex-col items-center px-3 pb-24 tablet:pb-10">
        <div className="flex w-full max-w-xl items-center justify-between py-3">
          <div className={`${block} size-11 rounded-full`} />
          <div className={`${block} h-10 w-40`} />
          <div className={`${block} size-11 rounded-full`} />
        </div>
        <div
          className="@container w-full rounded-2xl border border-line bg-surface px-[4%] py-[3%]"
          style={{ maxWidth: "min(36rem, calc((100dvh - 11rem) / 1.7))" }}
        >
          <div className="grid gap-[2.4cqw]" style={{ gridTemplateRows: "repeat(15, 8.2cqw)" }}>
            {Array.from({ length: 15 }, (_, index) => (
              <div key={index} className={block} />
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

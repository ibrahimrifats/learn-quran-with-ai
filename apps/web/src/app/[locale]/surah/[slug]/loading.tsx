import { AppShell } from "@/components/layout/app-shell";
import { layoutClasses } from "@/config/layout-classes";
import { cn } from "@/lib/utils";

const block = "animate-pulse rounded-2xl bg-surface-2 motion-reduce:animate-none";

/**
 * Shown while a surah that was not prerendered is built. It uses the reader's
 * own frame (app shell, surah list column, reading column) so nothing moves
 * when the real page replaces it: a skeleton in a different frame made the
 * navigation and the sidebar pop in, the pages' largest layout shift (CLS).
 */
export default function SurahReaderLoading() {
  return (
    <AppShell current="home" variant="reader">
      <div aria-busy="true" className="flex flex-1 flex-col">
        <div className={cn("reader-shell", layoutClasses.reader.shell)}>
          <div className={cn(layoutClasses.reader.sidebar, "p-4")}>
            <div className={cn(block, "h-11 w-full")} />
            {Array.from({ length: 8 }, (_, index) => (
              <div key={index} className={cn(block, "mt-3 h-14 w-full")} />
            ))}
          </div>

          <div className="@container min-w-0">
            <div className={cn(layoutClasses.reader.column, "py-3")}>
              <div className="flex items-center justify-between py-3">
                <div className={cn(block, "size-11 rounded-xl")} />
                <div className={cn(block, "h-11 w-48")} />
                <div className={cn(block, "h-11 w-24")} />
              </div>

              <div className="flex flex-wrap gap-3 py-3">
                <div className={cn(block, "h-[54px] w-full tablet:w-80")} />
                <div className={cn(block, "h-[54px] w-full tablet:w-64")} />
              </div>

              <div className={cn("mt-4 grid items-start gap-x-6 gap-y-4", layoutClasses.reader.layout)}>
                <div className={cn(block, "h-[640px] rounded-3xl", layoutClasses.reader.ayahColumn)} />
                <div className={cn(block, "h-[420px] rounded-3xl", layoutClasses.reader.reportColumn)} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

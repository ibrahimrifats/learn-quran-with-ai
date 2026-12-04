"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useUiText } from "@/i18n/ui-text/client";
import { formatBytes } from "@/lib/offline/format-bytes";

import { percentOf, RowButton } from "./storage-row";
import type { OfflineOverview, OfflineOverviewState } from "./use-offline-overview";

interface AudioDownloadsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  overview: OfflineOverview;
  state: OfflineOverviewState;
}

/**
 * Recitation audio, surah by surah, each with its size: the whole Quran is
 * about 1.6 GB, too much to download without choosing. "Download all" asks
 * first. One download runs at a time; Stop keeps what is already saved.
 */
export function AudioDownloadsSheet({ open, onOpenChange, overview, state }: AudioDownloadsSheetProps) {
  const text = useUiText();
  const t = text.downloads;
  const locale = useCurrentLocale();
  const [confirm, setConfirm] = useState<"downloadAll" | "deleteAll" | null>(null);

  const { index, audioSizes, status } = overview;
  const running = state.activity.audio;
  const totalBytes = audioSizes.reduce((sum, bytes) => sum + bytes, 0);
  const downloadedBytes = index.surahs.reduce(
    (sum, surah) => sum + ((status.audioAyat.get(surah.number) ?? 0) / surah.ayahCount) * (audioSizes[surah.number - 1] ?? 0),
    0,
  );
  const size = (bytes: number) => formatBytes(bytes, locale);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent closeLabel={t.close}>
        <div className="border-b border-line px-5 pt-5 pb-4 pe-16">
          <SheetTitle className="font-heading text-xl font-semibold">{t.audio}</SheetTitle>
          <SheetDescription className="mt-1 text-sm text-muted">{t.audioSheetBody}</SheetDescription>

          <div className="mt-3 flex flex-wrap gap-2">
            {running ? (
              <RowButton onClick={() => state.stop("audio")}>{t.stop}</RowButton>
            ) : (
              <RowButton onClick={() => setConfirm("downloadAll")}>
                {t.downloadAll} · {t.about(size(totalBytes))}
              </RowButton>
            )}
            {downloadedBytes > 0 && !running && (
              <RowButton isDestructive onClick={() => setConfirm("deleteAll")}>
                {t.deleteAll}
              </RowButton>
            )}
          </div>
          {running && (
            <p role="status" className="mt-2 text-[13px] text-muted">
              {t.downloading(percentOf(running.done, running.total))}
            </p>
          )}
          {state.failedKinds.has("audio") && !running && <p className="mt-2 text-[13px] text-bad">{t.failed}</p>}
        </div>

        <ul className="flex-1 divide-y divide-line overflow-y-auto overscroll-contain px-5">
          {index.surahs.map((surah) => {
            const saved = status.audioAyat.get(surah.number) ?? 0;
            const isComplete = saved >= surah.ayahCount;

            return (
              <li key={surah.number} className="flex min-h-14 items-center gap-3 py-2">
                <span className="w-7 shrink-0 text-sm text-muted tabular-nums">{surah.number}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px]">{surah.name}</span>
                  <span className="block text-[13px] text-muted">
                    {isComplete ? (
                      <span className="inline-flex items-center gap-1 text-ok">
                        <Check aria-hidden="true" className="size-3.5" />
                        {t.downloaded}
                      </span>
                    ) : saved > 0 ? (
                      t.partly(percentOf(saved, surah.ayahCount))
                    ) : (
                      t.about(size(audioSizes[surah.number - 1] ?? 0))
                    )}
                  </span>
                </span>

                {saved > 0 && !running && (
                  <RowButton isDestructive onClick={() => void state.removeAudio([surah.number])}>
                    {t.delete}
                  </RowButton>
                )}
                {!isComplete && (
                  <RowButton disabled={Boolean(running)} onClick={() => void state.download("audio", [surah])}>
                    {t.download}
                  </RowButton>
                )}
              </li>
            );
          })}
        </ul>

        <ConfirmDialog
          open={confirm === "downloadAll"}
          onOpenChange={(isOpen) => !isOpen && setConfirm(null)}
          title={t.downloadAllTitle}
          body={t.downloadAllBody(size(totalBytes))}
          confirmLabel={t.downloadAll}
          cancelLabel={t.cancel}
          onConfirm={() => void state.download("audio")}
        />
        <ConfirmDialog
          open={confirm === "deleteAll"}
          onOpenChange={(isOpen) => !isOpen && setConfirm(null)}
          title={t.deleteAudioTitle}
          body={t.deleteAudioBody(size(downloadedBytes))}
          confirmLabel={t.deleteAll}
          cancelLabel={t.cancel}
          isDestructive
          onConfirm={() => void state.removeAudio()}
        />
      </SheetContent>
    </Sheet>
  );
}

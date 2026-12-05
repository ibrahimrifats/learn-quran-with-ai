"use client";

import { BookOpen, BookText, Cpu, Headphones } from "lucide-react";
import { useState } from "react";

import { useCurrentLocale } from "@/components/navigation/locale-link";
import { useLanguage } from "@/components/providers/language-provider";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ListGroup } from "@/components/ui/list-group";
import { useUiText } from "@/i18n/ui-text/client";
import { formatBytes } from "@/lib/offline/format-bytes";

import { AudioDownloadsSheet } from "./audio-downloads-sheet";
import { percentOf, RowButton, STORAGE_LINE_CLASS, StorageRow } from "./storage-row";
import { useOfflineOverview } from "./use-offline-overview";

const iconClass = "size-5";
/** Keeps an empty line one line tall. */
const NBSP = String.fromCharCode(0xa0);

type Confirm = "deleteTafseer" | "deleteModel" | null;

/**
 * Settings → Offline & storage. The Quran itself downloads by itself (see
 * OfflinePackStarter); tafseer and audio are the reader's choice, each with
 * its size shown first. Every delete explains what stops working before it
 * happens.
 */
export function OfflineSettings() {
  const text = useUiText();
  const t = text.downloads;
  const locale = useCurrentLocale();
  const { currentLanguage } = useLanguage();
  const state = useOfflineOverview(locale);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [isAudioOpen, setIsAudioOpen] = useState(false);

  const size = (bytes: number) => formatBytes(bytes, locale);
  const { overview, activity, modelBytes } = state;

  if (!state.isSupported || state.hasFailed) {
    return (
      <ListGroup title={t.title}>
        <StorageRow icon={<BookOpen aria-hidden="true" className={iconClass} />} title={t.quran(currentLanguage.nameNative)} status={t.unsupported} />
      </ListGroup>
    );
  }

  const quranStatus = (() => {
    if (activity.quran) return t.downloading(percentOf(activity.quran.done, activity.quran.total));
    if (!overview) return "…";
    const { done, total } = overview.status.quranPages;
    return done >= total ? t.quranReady : t.quranProgress(done, total);
  })();

  const tafseer = overview?.index.tafseer ?? null;
  const tafseerDone = overview?.status.tafseerSurahs;
  const isTafseerComplete = tafseerDone ? tafseerDone.done >= tafseerDone.total : false;

  const tafseerStatus = (() => {
    if (activity.tafseer) return t.downloading(percentOf(activity.tafseer.done, activity.tafseer.total));
    if (state.failedKinds.has("tafseer")) return t.failed;
    if (!overview) return "…";
    if (!tafseer) return t.tafseerNone;
    if (isTafseerComplete) return `${t.downloaded} · ${t.about(size(tafseer.bytes))}`;
    if (tafseerDone && tafseerDone.done > 0) return t.partly(percentOf(tafseerDone.done, tafseerDone.total));
    return t.about(size(tafseer.bytes));
  })();

  const audioTotal = overview?.audioSizes.reduce((sum, bytes) => sum + bytes, 0) ?? 0;
  const audioComplete = overview
    ? overview.index.surahs.filter((surah) => (overview.status.audioAyat.get(surah.number) ?? 0) >= surah.ayahCount).length
    : 0;

  return (
    <>
      <ListGroup title={t.title}>
        <StorageRow
          icon={<BookOpen aria-hidden="true" className={iconClass} />}
          title={t.quran(currentLanguage.nameNative)}
          status={
            <>
              {quranStatus}
              <span className="block">{t.quranBody}</span>
            </>
          }
        />

        <StorageRow
          icon={<BookText aria-hidden="true" className={iconClass} />}
          title={t.tafseer}
          status={tafseerStatus}
          isWarning={state.failedKinds.has("tafseer") && !activity.tafseer}
        >
          {activity.tafseer ? (
            <RowButton onClick={() => state.stop("tafseer")}>{t.stop}</RowButton>
          ) : (
            tafseer && (
              <>
                {tafseerDone && tafseerDone.done > 0 && (
                  <RowButton isDestructive onClick={() => setConfirm("deleteTafseer")}>
                    {t.delete}
                  </RowButton>
                )}
                {!isTafseerComplete && <RowButton onClick={() => void state.download("tafseer")}>{t.download}</RowButton>}
              </>
            )
          )}
        </StorageRow>

        <StorageRow
          icon={<Headphones aria-hidden="true" className={iconClass} />}
          title={t.audio}
          status={
            activity.audio
              ? t.downloading(percentOf(activity.audio.done, activity.audio.total))
              : overview
                ? [t.audioBody(size(audioTotal)), audioComplete > 0 && t.audioDownloadedCount(audioComplete)].filter(Boolean).join(" · ")
                : "…"
          }
        >
          {overview && <RowButton onClick={() => setIsAudioOpen(true)}>{t.chooseSurahs}</RowButton>}
        </StorageRow>

        {modelBytes !== null && (
          <StorageRow
            icon={<Cpu aria-hidden="true" className={iconClass} />}
            title={t.model}
            status={
              modelBytes === undefined
                ? "…"
                : modelBytes > 0
                  ? `${t.modelBody} ${t.about(size(modelBytes))}`
                  : t.modelNotDownloaded
            }
          >
            {Boolean(modelBytes) && (
              <RowButton isDestructive onClick={() => setConfirm("deleteModel")}>
                {t.delete}
              </RowButton>
            )}
          </StorageRow>
        )}
      </ListGroup>

      {/* Always rendered, so the line's height is there before the count. */}
      <p className={STORAGE_LINE_CLASS}>
        {overview?.storage ? t.storageUsed(size(overview.storage.usage), size(overview.storage.quota)) : NBSP}
      </p>

      {overview && (
        <AudioDownloadsSheet open={isAudioOpen} onOpenChange={setIsAudioOpen} overview={overview} state={state} />
      )}

      <ConfirmDialog
        open={confirm === "deleteTafseer"}
        onOpenChange={(isOpen) => !isOpen && setConfirm(null)}
        title={t.deleteTafseerTitle}
        body={t.deleteTafseerBody(size(tafseer?.bytes ?? 0))}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        isDestructive
        onConfirm={() => void state.removeTafseer()}
      />
      <ConfirmDialog
        open={confirm === "deleteModel"}
        onOpenChange={(isOpen) => !isOpen && setConfirm(null)}
        title={t.deleteModelTitle}
        body={t.deleteModelBody}
        confirmLabel={t.delete}
        cancelLabel={t.cancel}
        isDestructive
        onConfirm={() => void state.removeModel()}
      />
    </>
  );
}

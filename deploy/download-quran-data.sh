#!/bin/bash
# Downloads every Quran translation the app lists (manifest.json) from the
# Supabase Storage bucket "quran" onto the server, into ~/shared/quran, and
# the printed-mushaf fonts (see the end of this script).
# production_deploy.sh links them into each release before `next build`.
#
# Why this exists: git keeps only english_saheeh (the rest are ~8,800 generated
# files, see apps/web/.gitignore), so a release had no other translation and
# every language (e.g. /bn) silently showed English.
#
# Safe to re-run (idempotent): files already present are skipped, so an
# interrupted run continues. Each file is written to a temp name and renamed
# when complete, so a build never reads a half-downloaded JSON.
#
# Usage on the server:  ~/download-quran-data.sh
# Source override:      QURAN_DATA_SOURCE=https://…/quran ~/download-quran-data.sh
set -euo pipefail

REPO_DIR=~/learn-quran-with-ai
MANIFEST="$REPO_DIR/apps/web/public/quran/manifest.json"
SHARED_ENV=~/shared/.env.development
TARGET=~/shared/quran/translations
PARALLEL=8

if [ -z "${QURAN_DATA_SOURCE:-}" ]; then
  SUPABASE_URL=$(grep -E '^NEXT_PUBLIC_SUPABASE_URL=' "$SHARED_ENV" | cut -d= -f2- | tr -d '"\r')
  [ -n "$SUPABASE_URL" ] || { echo "NEXT_PUBLIC_SUPABASE_URL missing in $SHARED_ENV" >&2; exit 1; }
  QURAN_DATA_SOURCE="${SUPABASE_URL%/}/storage/v1/object/public/quran"
fi

# Translation ids, e.g. "bengali_rwwad", from the manifest the app is built with.
IDS=$(grep -o '"id":"[a-z0-9_]*"' "$MANIFEST" | cut -d'"' -f4)
[ -n "$IDS" ] || { echo "No translation ids in $MANIFEST" >&2; exit 1; }

# One line per missing file: "<id>/<surah>.json".
missing_files() {
  for id in $IDS; do
    for surah in $(seq 1 114); do
      [ -s "$TARGET/$id/$surah.json" ] || echo "$id/$surah.json"
    done
  done
}

download_one() {
  local file="$1"
  local dest="$TARGET/$file" tmp="$TARGET/$file.part"
  mkdir -p "$(dirname "$dest")"
  # --fail: an HTTP error is a failure, never saved as if it were data.
  if curl --fail --silent --show-error --location --retry 3 --retry-delay 2 \
       --max-time 60 -o "$tmp" "$QURAN_DATA_SOURCE/translations/$file"; then
    mv "$tmp" "$dest"
  else
    rm -f "$tmp"
    echo "FAILED $file" >&2
  fi
}
export -f download_one
export QURAN_DATA_SOURCE TARGET

total=$(( $(echo "$IDS" | wc -l) * 114 ))
echo "==> $(missing_files | wc -l) of $total translation files to download into $TARGET"

missing_files | xargs -P "$PARALLEL" -I {} bash -c 'download_one "$1"' _ {}

left=$(missing_files | wc -l)
echo "==> Done. $((total - left)) of $total present, $left missing."
du -sh "$TARGET"

# Mushaf fonts (git-ignored, ~98 MB): the Madani page fonts (one per printed
# page) and the IndoPak font, from the sources named in each mushaf's
# index.json. Same rules as above: skip what is there, write to .part first.
MUSHAF_TARGET=~/shared/quran/mushaf
mkdir -p "$MUSHAF_TARGET/madani/fonts" "$MUSHAF_TARGET/indopak/fonts"
mushaf_font_jobs() {
  for page in $(seq 1 604); do
    [ -s "$MUSHAF_TARGET/madani/fonts/p$page.woff2" ] ||       echo "https://static.qurancdn.com/fonts/quran/hafs/v2/woff2/p$page.woff2 $MUSHAF_TARGET/madani/fonts/p$page.woff2"
  done
  [ -s "$MUSHAF_TARGET/indopak/fonts/indopak-nastaleeq.woff2" ] ||     echo "https://quran.com/fonts/quran/hafs/nastaleeq/indopak/indopak-nastaleeq-waqf-lazim-v4.2.1.woff2 $MUSHAF_TARGET/indopak/fonts/indopak-nastaleeq.woff2"
}
download_font() {
  local url="$1" dest="$2"
  if curl --fail --silent --show-error --location --retry 3 --retry-delay 2 --max-time 60 -o "$dest.part" "$url"; then
    mv "$dest.part" "$dest"
  else
    rm -f "$dest.part"
    echo "FAILED $url" >&2
  fi
}
export -f download_font
echo "==> $(mushaf_font_jobs | wc -l) mushaf font files to download into $MUSHAF_TARGET"
mushaf_font_jobs | xargs -P "$PARALLEL" -L 1 bash -c 'download_font "$1" "$2"' _
fonts_left=$(mushaf_font_jobs | wc -l)
du -sh "$MUSHAF_TARGET"

[ "$left" -eq 0 ] && [ "$fonts_left" -eq 0 ] || { echo "Re-run the script to retry the missing files." >&2; exit 1; }

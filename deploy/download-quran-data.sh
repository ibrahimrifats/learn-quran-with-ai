#!/bin/bash
# Downloads every Quran translation (manifest.json) and word-by-word language
# (words/manifest.json) from the Supabase Storage bucket "quran" onto the
# server, into ~/shared/quran.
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
WORDS_MANIFEST="$REPO_DIR/apps/web/public/quran/words/manifest.json"
SHARED_ENV=~/shared/.env.development
TARGET=~/shared/quran
PARALLEL=8

if [ -z "${QURAN_DATA_SOURCE:-}" ]; then
  SUPABASE_URL=$(grep -E '^NEXT_PUBLIC_SUPABASE_URL=' "$SHARED_ENV" | cut -d= -f2- | tr -d '"\r')
  [ -n "$SUPABASE_URL" ] || { echo "NEXT_PUBLIC_SUPABASE_URL missing in $SHARED_ENV" >&2; exit 1; }
  QURAN_DATA_SOURCE="${SUPABASE_URL%/}/storage/v1/object/public/quran"
fi

# Translation ids, e.g. "bengali_rwwad", from the manifest the app is built with.
IDS=$(grep -o '"id":"[a-z0-9_]*"' "$MANIFEST" | cut -d'"' -f4)
[ -n "$IDS" ] || { echo "No translation ids in $MANIFEST" >&2; exit 1; }

# Word-by-word languages, e.g. "bn": the codes after "glosses" (the
# transliteration's own languageCode comes before it).
GLOSSES=$(sed 's/.*"glosses"://' "$WORDS_MANIFEST" | grep -o '"languageCode":"[a-z]*"' | cut -d'"' -f4)
[ -n "$GLOSSES" ] || { echo "No word-by-word languages in $WORDS_MANIFEST" >&2; exit 1; }

# One folder of 1.json … 114.json per line.
FOLDERS=$( { for id in $IDS; do echo "translations/$id"; done; for code in $GLOSSES; do echo "words/gloss/$code"; done; } )

# One line per missing file: "translations/<id>/<surah>.json".
missing_files() {
  for folder in $FOLDERS; do
    for surah in $(seq 1 114); do
      [ -s "$TARGET/$folder/$surah.json" ] || echo "$folder/$surah.json"
    done
  done
}

download_one() {
  local file="$1"
  local dest="$TARGET/$file" tmp="$TARGET/$file.part"
  mkdir -p "$(dirname "$dest")"
  # --fail: an HTTP error is a failure, never saved as if it were data.
  if curl --fail --silent --show-error --location --retry 3 --retry-delay 2 \
       --max-time 60 -o "$tmp" "$QURAN_DATA_SOURCE/$file"; then
    mv "$tmp" "$dest"
  else
    rm -f "$tmp"
    echo "FAILED $file" >&2
  fi
}
export -f download_one
export QURAN_DATA_SOURCE TARGET

total=$(( $(echo "$FOLDERS" | wc -l) * 114 ))
echo "==> $(missing_files | wc -l) of $total files to download into $TARGET"

missing_files | xargs -P "$PARALLEL" -I {} bash -c 'download_one "$1"' _ {}

left=$(missing_files | wc -l)
echo "==> Done. $((total - left)) of $total present, $left missing."
du -sh "$TARGET"
[ "$left" -eq 0 ] || { echo "Re-run to retry. If words/gloss files keep failing, upload them first with 'pnpm data:sync'." >&2; exit 1; }

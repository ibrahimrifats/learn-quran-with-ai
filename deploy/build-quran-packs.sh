#!/bin/bash
# Builds the language packs the phone apps download and publishes them where
# nginx serves them (deploy/nginx/quran-packs-location.conf):
#
#   /srv/learn-quran/static/quran/packs/     one zip per language pack + index.v1.json
#   /srv/learn-quran/static/quran/tafseer/   one JSON per surah, for reading before a download
#
# Run it after a deploy that changed Quran data. The app and the database are
# not involved when a phone downloads a pack: nginx sends a file.
#
# Safe to re-run: unchanged packs keep their file name, and the index is
# replaced last, so a phone never sees a pack that is not there yet.
#
# Usage on the server:  ~/download-quran-data.sh && ~/build-quran-packs.sh
set -euo pipefail

export NVM_DIR="$HOME/.nvm"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

APP=~/current/apps/web
SHARED=~/shared/quran
STATIC=/srv/learn-quran/static/quran
KEEP_DAYS=30

cd "$APP"

echo "==> Exporting tafseer from the database..."
node --env-file=.env.production.local scripts/export-tafseer-packs.ts --local-only --out "$SHARED/tafseer"

echo "==> Building the packs..."
mkdir -p "$STATIC"
node scripts/build-packs.ts --strict --root "$SHARED" --root public/quran --out "$STATIC"

echo "==> Publishing per-surah tafseer..."
rsync -a --delay-updates "$SHARED/tafseer/" "$STATIC/tafseer/"

# A phone may still be downloading the previous version, so it stays a while.
echo "==> Removing packs that left the index more than $KEEP_DAYS days ago..."
find "$STATIC/packs" -name '*.zip' -mtime +"$KEEP_DAYS" | while read -r zip; do
  grep -qF "$(basename "$zip")" "$STATIC/packs/index.v1.json" || rm -f -- "$zip"
done

du -sh "$STATIC"

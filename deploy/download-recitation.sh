#!/bin/bash
# Downloads every ayah MP3 (6,236 files) from EveryAyah straight onto the
# server, as the backup copy the app falls back to when EveryAyah fails.
# nginx serves them at /recitation/<reciter>/SSSAAA.mp3.
#
# Safe to re-run (idempotent): files already present are skipped, so an
# interrupted run just continues. Each file is written to a temp name and
# renamed when complete, so nginx never serves a half-downloaded MP3.
#
# Usage on the server:  ~/download-recitation.sh [Reciter_Folder]
set -euo pipefail

RECITER="${1:-Alafasy_128kbps}"
SOURCE="https://everyayah.com/data/$RECITER"
TARGET="/srv/learn-quran/recitation/$RECITER"
PARALLEL=4   # polite to EveryAyah: a few files at a time, not hundreds

# Ayah count of each surah, 1..114 (Hafs, 6,236 in total).
AYAH_COUNTS=(7 286 200 176 120 165 206 75 129 109 123 111 43 52 99 128 111 110 98 135
  112 78 118 64 77 227 93 88 69 60 34 30 73 54 45 83 182 88 75 85 54 53 89 59 37 35 38
  29 18 45 60 49 62 55 78 96 29 22 24 13 14 11 11 18 12 12 30 52 52 44 28 28 20 56 40
  31 50 40 46 42 29 19 36 25 22 17 19 26 30 20 15 21 11 8 8 19 5 8 8 11 11 8 3 9 5 4 7
  3 6 3 5 4 5 6)

total=0
for count in "${AYAH_COUNTS[@]}"; do total=$((total + count)); done
if [ "${#AYAH_COUNTS[@]}" -ne 114 ] || [ "$total" -ne 6236 ]; then
  echo "Ayah table is wrong: ${#AYAH_COUNTS[@]} surahs, $total ayat" >&2
  exit 1
fi

mkdir -p "$TARGET"

# One line per missing file: "SSSAAA.mp3".
missing_files() {
  for surah in $(seq 1 114); do
    for ayah in $(seq 1 "${AYAH_COUNTS[$((surah - 1))]}"); do
      name=$(printf "%03d%03d.mp3" "$surah" "$ayah")
      [ -s "$TARGET/$name" ] || echo "$name"
    done
  done
}

download_one() {
  local name="$1" tmp="$TARGET/.$1.part"
  # --fail: an HTTP error is a failure, never saved as if it were audio.
  if curl --fail --silent --show-error --location --retry 3 --retry-delay 2 \
       --max-time 120 -o "$tmp" "$SOURCE/$name"; then
    mv "$tmp" "$TARGET/$name"
  else
    rm -f "$tmp"
    echo "FAILED $name" >&2
  fi
}
export -f download_one
export SOURCE TARGET

todo=$(missing_files | wc -l)
echo "==> $RECITER: $todo of $total files to download into $TARGET"

missing_files | xargs -P "$PARALLEL" -I {} bash -c 'download_one "$1"' _ {}

left=$(missing_files | wc -l)
echo "==> Done. $((total - left)) of $total present, $left missing."
du -sh "$TARGET"
[ "$left" -eq 0 ] || { echo "Re-run the script to retry the missing files." >&2; exit 1; }

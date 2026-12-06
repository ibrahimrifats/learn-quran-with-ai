#!/bin/bash
# Zero-downtime deploy for the Oracle server (ubuntu@129.213.53.33).
#
# Each deploy builds in a fresh timestamped folder under ~/releases. Only
# after `pnpm build` succeeds does the ~/current symlink move to it, so a
# failed build never touches the live site. PM2 serves ~/current/apps/web.
#
# Usage on the server:  ~/production_deploy.sh
set -e

# Load nvm so node/pnpm/pm2 exist in non-interactive SSH sessions too.
export NVM_DIR="$HOME/.nvm"
# shellcheck disable=SC1091
[ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

REPO_DIR=~/learn-quran-with-ai
BRANCH=ai-generated-code
APP_SUBDIR=apps/web
RELEASES_DIR=~/releases
CURRENT_LINK=~/current
ECOSYSTEM=~/ecosystem.config.cjs
# Real keys live outside the repo so `git pull` never conflicts with them.
SHARED_ENV=~/shared/.env.development
KEEP_RELEASES=3
TIMESTAMP=$(date +%Y%m%d%H%M%S)
NEW_RELEASE="$RELEASES_DIR/$TIMESTAMP"

echo "==> Pulling latest code ($BRANCH)..."
cd "$REPO_DIR"
git fetch origin "$BRANCH"
git checkout "$BRANCH"
git pull --ff-only origin "$BRANCH"

echo "==> Creating isolated release: $NEW_RELEASE"
mkdir -p "$RELEASES_DIR"
git clone --branch "$BRANCH" "$REPO_DIR" "$NEW_RELEASE"

# Any failure before the symlink switch (install, build) removes the half-made
# release, so ~/releases only ever holds complete builds.
SWITCHED=0
cleanup_failed_release() {
  if [ "$SWITCHED" -eq 0 ]; then
    echo "==> DEPLOY FAILED. Site remains on previous release. Removing $NEW_RELEASE"
    rm -rf "$NEW_RELEASE"
  fi
}
trap cleanup_failed_release EXIT

cd "$NEW_RELEASE/$APP_SUBDIR"

# Next.js reads .env.development only in `next dev`. Production build/start
# read .env.production.local, so the shared file is copied in under that name.
# NEXT_PUBLIC_* values are baked in at build time: change keys -> redeploy.
if [ -f "$SHARED_ENV" ]; then
  cp "$SHARED_ENV" .env.production.local
  echo "==> Using env from $SHARED_ENV"
else
  echo "==> WARNING: $SHARED_ENV not found. Building without real keys."
fi

# A new id per deploy: installed apps (service worker) see the new release and
# drop their cached pages (see next.config.ts). Written into the release's env
# file, not exported, so `next start` under PM2 reads the same id as the build.
BUILD_ID="$TIMESTAMP-$(git -C "$NEW_RELEASE" rev-parse --short HEAD)"
printf '\nNEXT_PUBLIC_BUILD_ID=%s\n' "$BUILD_ID" >> .env.production.local
echo "==> Build id: $BUILD_ID"

echo "==> Installing dependencies (pnpm store cache makes this fast)..."
# A dependency build script not listed in pnpm-workspace.yaml `allowBuilds`
# should warn, not block an unattended deploy.
INSTALL_FLAGS="--config.strict-dep-builds=false"
if [ -f pnpm-lock.yaml ]; then
  pnpm install --frozen-lockfile $INSTALL_FLAGS
else
  # Lockfile is not committed yet, so versions resolve fresh from package.json.
  pnpm install --no-frozen-lockfile $INSTALL_FLAGS
fi

# Empty files are placeholders for unfinished features (e.g. an empty
# page.tsx). Next.js fails the build on them ("is not a module"), so they are
# dropped from this throwaway release copy only. The repo keeps them, and a
# placeholder ships automatically once it has real code.
EMPTY_FILES=$(find src -type f -empty)
if [ -n "$EMPTY_FILES" ]; then
  echo "==> Skipping empty placeholder files:"
  echo "$EMPTY_FILES" | sed 's/^/    /'
  echo "$EMPTY_FILES" | xargs -d '\n' rm -f --
fi

# Git keeps only the English translation; the other ~8,800 files live in
# ~/shared/quran (filled by ~/download-quran-data.sh). Hard links: no copy
# time or disk space, and the build's prerendering reads them like any file.
SHARED_TRANSLATIONS=~/shared/quran/translations
RELEASE_TRANSLATIONS=public/quran/translations
if [ -d "$SHARED_TRANSLATIONS" ]; then
  for dir in "$SHARED_TRANSLATIONS"/*/; do
    id=$(basename "$dir")
    [ -e "$RELEASE_TRANSLATIONS/$id" ] || cp -al "$dir" "$RELEASE_TRANSLATIONS/$id"
  done
fi

# Mushaf fonts are git-ignored too (~98 MB); link them in the same way.
SHARED_MUSHAF=~/shared/quran/mushaf
for mushaf in madani indopak; do
  if [ -d "$SHARED_MUSHAF/$mushaf/fonts" ] && [ ! -e "public/quran/mushaf/$mushaf/fonts" ]; then
    cp -al "$SHARED_MUSHAF/$mushaf/fonts" "public/quran/mushaf/$mushaf/fonts"
  fi
done
if [ ! -s public/quran/mushaf/madani/fonts/p604.woff2 ] || [ ! -s public/quran/mushaf/indopak/fonts/indopak-nastaleeq.woff2 ]; then
  echo "==> Mushaf fonts missing. Run ~/download-quran-data.sh, then deploy again." >&2
  exit 1
fi

# Every translation the manifest lists must be complete, or that language
# would quietly show English. Stop here, while the live site is untouched.
MISSING=""
for id in $(grep -o '"id":"[a-z0-9_]*"' public/quran/manifest.json | cut -d'"' -f4); do
  [ -s "$RELEASE_TRANSLATIONS/$id/114.json" ] || MISSING="$MISSING $id"
done
if [ -n "$MISSING" ]; then
  echo "==> Translations missing:$MISSING" >&2
  echo "==> Run ~/download-quran-data.sh, then deploy again." >&2
  exit 1
fi

echo "==> Building in isolated folder (live site untouched)..."
pnpm build

# Tabs and installed apps still running the previous deploy load its JS
# chunks lazily (a dialog, the mic dock). Copy them in, never overwriting the
# new build's files, so those tabs keep working until they update themselves.
# -p keeps each file's age, so chunks older than 14 days stop being carried
# forward and the folder never grows deploy after deploy.
PREVIOUS_STATIC="$CURRENT_LINK/$APP_SUBDIR/.next/static"
NEW_STATIC="$NEW_RELEASE/$APP_SUBDIR/.next/static"
if [ -d "$PREVIOUS_STATIC" ]; then
  echo "==> Keeping recent JS/CSS chunks of the previous release for open tabs..."
  (cd "$PREVIOUS_STATIC" && find . -type f -mtime -14 -exec cp -np --parents {} "$NEW_STATIC/" \;)
fi

echo "==> Build succeeded. Switching 'current' to new release..."
ln -sfn "$NEW_RELEASE" "$CURRENT_LINK"
SWITCHED=1

echo "==> Starting or reloading app via ecosystem file..."
pm2 startOrReload "$ECOSYSTEM" --update-env
# Persist the process list so the systemd pm2 service restores it on reboot.
pm2 save

echo "==> Cleaning old releases (keeping last $KEEP_RELEASES)..."
cd "$RELEASES_DIR"
ls -1dt */ | tail -n +$((KEEP_RELEASES+1)) | xargs -r rm -rf --

echo "==> Deploy successful!"
pm2 status

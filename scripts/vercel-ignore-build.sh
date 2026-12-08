#!/usr/bin/env bash
# Vercel Ignored Build Step: exit 1 = build, exit 0 = skip.
# Production builds only for the owner's staging -> main merge commit.
[ "$VERCEL_ENV" = "production" ] || exit 1

subject=${VERCEL_GIT_COMMIT_MESSAGE%%$'\n'*}
if [[ "$subject" =~ ^Merge\ pull\ request\ \#[0-9]+\ from\ madhuka-m-gamage/staging$ ]]; then
  echo "Release merge from staging: building."
  exit 1
fi
echo "Not a staging release merge: skipping production build."
exit 0

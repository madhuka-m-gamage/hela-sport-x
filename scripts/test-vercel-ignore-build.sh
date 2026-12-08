#!/usr/bin/env bash
# Vercel's Ignored Build Step: exit 1 = build, exit 0 = skip.
script="$(dirname "$0")/vercel-ignore-build.sh"
failed=0

check() {
  VERCEL_ENV="$2" VERCEL_GIT_COMMIT_MESSAGE="$3" bash "$script" >/dev/null
  got=$?
  [ "$got" = "$1" ] || { echo "FAIL: env=$2 message=$3 expected=$1 got=$got"; failed=1; }
}

owner=madhuka-m-gamage
check 1 production "Merge pull request #2 from $owner/staging"
check 1 production "Merge pull request #12 from $owner/staging"$'\n\nRelease'
check 0 production "Merge pull request #3 from $owner/staging-claude"
check 0 production "Merge pull request #4 from someone-else/staging"
check 0 production "docs: update readme"
check 0 production "docs: x"$'\n\n'"Merge pull request #2 from $owner/staging"
check 0 production ""
check 1 preview "docs: update readme"

[ "$failed" = 0 ] && echo "vercel-ignore-build: all checks passed"
exit "$failed"

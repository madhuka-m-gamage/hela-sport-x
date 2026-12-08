#!/usr/bin/env bash
# The checks CI runs before anything is merged. Run it before opening a PR.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

for script in *.sh scripts/*.sh; do bash -n "$script"; done
bash scripts/test-vercel-ignore-build.sh

npm ci --no-audit --no-fund
npm run lint
npm run typecheck
npm test
npm run build

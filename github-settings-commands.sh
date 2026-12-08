#!/usr/bin/env bash
# Owner only. Needs `gh auth login` with admin rights. Safe to run again.
set -euo pipefail
repo=madhuka-m-gamage/hela-sport-x
actions_app_id=15368

gh api -X PATCH "repos/$repo" \
  -f default_branch=main \
  -F allow_auto_merge=true \
  -F allow_merge_commit=true \
  -F delete_branch_on_merge=false \
  -f merge_commit_title=MERGE_MESSAGE \
  -f merge_commit_message=PR_TITLE >/dev/null

apply_ruleset() {
  local name=$1 branch=$2 checks="" context id method=POST
  shift 2
  for context in "$@"; do
    checks+="${checks:+,}{\"context\":\"$context\",\"integration_id\":$actions_app_id}"
  done

  id=$(gh api "repos/$repo/rulesets" --jq ".[] | select(.name==\"$name\") | .id")
  if [ -n "$id" ]; then method=PUT; fi
  gh api -X "$method" "repos/$repo/rulesets${id:+/$id}" --input - >/dev/null <<JSON
{
  "name": "$name",
  "target": "branch",
  "enforcement": "active",
  "bypass_actors": [],
  "conditions": { "ref_name": { "include": ["refs/heads/$branch"], "exclude": [] } },
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "pull_request", "parameters": {
      "required_approving_review_count": 0,
      "dismiss_stale_reviews_on_push": false,
      "require_code_owner_review": false,
      "require_last_push_approval": false,
      "required_review_thread_resolution": false,
      "allowed_merge_methods": ["merge"] } },
    { "type": "required_status_checks", "parameters": {
      "strict_required_status_checks_policy": false,
      "required_status_checks": [$checks] } }
  ]
}
JSON
  echo "Ruleset $name applied to $branch."
}

apply_ruleset protect-main main ci check-source-branch
apply_ruleset protect-staging staging ci

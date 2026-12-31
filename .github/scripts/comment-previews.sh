#!/usr/bin/env bash
# Keeps one comment with the preview address on each pull request in previews.tsv.
set -euo pipefail
marker='<!-- pr-preview -->'

while IFS=$'\t' read -r number sha; do
  body="$marker
**Preview:** ${PAGE_URL%/}/pr-$number/

Built from $sha. Updated on every push and taken down when the pull request is closed."
  comment=$(gh api --paginate "repos/$GITHUB_REPOSITORY/issues/$number/comments?per_page=100" \
    --jq ".[] | select(.user.login == \"github-actions[bot]\" and (.body | startswith(\"$marker\"))) | .id" | head -n 1)
  if [ -n "$comment" ]; then
    gh api -X PATCH "repos/$GITHUB_REPOSITORY/issues/comments/$comment" -f body="$body" --silent
  else
    gh api "repos/$GITHUB_REPOSITORY/issues/$number/comments" -f body="$body" --silent
  fi
done < previews.tsv

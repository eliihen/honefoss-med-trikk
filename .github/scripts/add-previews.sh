#!/usr/bin/env bash
# Puts the latest build of each open pull request in <site>/pr-<number>/ and
# lists them in previews.tsv (number, commit). Pull requests from forks are left
# out: they would let strangers publish anything on the site's own domain.
set -euo pipefail
site=$1
: > previews.tsv

prs=$(gh api --paginate "repos/$GITHUB_REPOSITORY/pulls?state=open&per_page=100" \
  --jq '.[] | select(.head.repo.id == .base.repo.id) | [.number, .head.repo.id] | @tsv')

while IFS=$'\t' read -r number repo; do
  [ -n "$number" ] || continue
  # The repository id keeps out builds from forks, which can choose any artifact name.
  build=$(gh api "repos/$GITHUB_REPOSITORY/actions/artifacts?name=preview-$number&per_page=100" \
    --jq "[.artifacts[] | select(.expired == false and .workflow_run.head_repository_id == $repo)]
          | sort_by(.created_at) | last // empty | [.id, .workflow_run.head_sha] | @tsv")
  if [ -z "$build" ]; then
    echo "PR $number has no build yet"
    continue
  fi
  IFS=$'\t' read -r artifact sha <<< "$build"
  zip=$(mktemp)
  gh api "repos/$GITHUB_REPOSITORY/actions/artifacts/$artifact/zip" > "$zip"
  mkdir -p "$site/pr-$number"
  unzip -q "$zip" -d "$site/pr-$number"
  rm "$zip"
  printf '%s\t%s\n' "$number" "$sha" >> previews.tsv
  echo "PR $number: $sha"
done <<< "$prs"

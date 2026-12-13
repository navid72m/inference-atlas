#!/usr/bin/env bash
# First publication only. Refuse any remote with existing history.
set -euo pipefail
cd "$(dirname "$0")"
repo=navid72m/inference-atlas
site=https://navid72m.github.io/inference-atlas/
description="An interactive visual guide to LLM inference engineering — from tokens to silicon. Explore transformer execution, quantization, KV caching, memory management, hardware architecture, and inference optimization."
if [[ "$(gh api user --jq .login)" != navid72m ]]; then
  echo "Unable to verify navid72m via GitHub CLI" >&2
  exit 1
fi
if [[ -d .git ]]; then
  gitdir=.git
elif [[ -f .release/snapshot.git/HEAD ]]; then
  gitdir=.release/snapshot.git
else
  echo "Missing local main branch" >&2
  exit 1
fi
sha=$(git --git-dir="$gitdir" rev-parse refs/heads/main)
if ! gh repo view "$repo" --json visibility >/dev/null; then
  gh repo create "$repo" --public --description "$description" --homepage "$site"
fi
[[ "$(gh repo view "$repo" --json visibility --jq .visibility)" == PUBLIC ]]
refs=$(git ls-remote "https://github.com/$repo.git")
if [[ -n "$refs" ]]; then
  echo "Repository already contains refs. Review history before publishing." >&2
  exit 1
fi
gh repo edit "$repo" --description "$description" --homepage "$site" --add-topic llm,inference,inference-engineering,machine-learning,transformers,quantization,kv-cache,computer-architecture,apple-silicon,gpu,visualization,interactive-learning,educational,typescript
git --git-dir="$gitdir" push "https://github.com/$repo.git" refs/heads/main:refs/heads/main
if gh api "repos/$repo/pages" >/dev/null 2>&1; then
  gh api --method PUT "repos/$repo/pages" -f build_type=workflow
else
  gh api --method POST "repos/$repo/pages" -f build_type=workflow
fi
# Dispatch after Pages is enabled, even if the push workflow started earlier.
gh workflow run pages.yml --repo "$repo" --ref main
for i in {1..30}; do
  run=$(gh run list --repo "$repo" --workflow pages.yml --event workflow_dispatch --commit "$sha" --json databaseId --jq '.[0].databaseId // empty')
  if [[ -n "$run" ]]; then
    gh run watch "$run" --repo "$repo" --exit-status
    curl --fail --silent --show-error "$site" | grep 'Inference Atlas'
    gh run download "$run" --repo "$repo" --name live-pages-browser-checks --dir .release/live
    exit 0
  fi
  sleep 4
done
exit 1

#!/usr/bin/env bash
# Open a PR, enforcing title format, template, linked issue, assignee, reviewer, and labels.
# Usage: create-pr.sh <type> "<title>" <body-file> [extra-labels...]
#   e.g. create-pr.sh feat "로그인 기능 구현" /tmp/pr.md
# - base: main for hotfix/* branches, develop otherwise
# - reviewers: every collaborator except you (override with REVIEWERS, comma-separated)
set -euo pipefail

TYPES="feat fix design refactor test docs chore hotfix"
type="${1:-}"; title="${2:-}"; body_file="${3:-}"
shift 3 2>/dev/null || { echo "Usage: $0 <type> \"<title>\" <body-file> [extra-labels...]" >&2; exit 2; }

[[ " $TYPES " == *" $type "* ]] || { echo "✖ type must be one of: $TYPES" >&2; exit 2; }
[[ -n "$title" ]] || { echo "✖ title is empty" >&2; exit 2; }
[[ -s "$body_file" ]] || { echo "✖ body file missing or empty: $body_file" >&2; exit 2; }

for section in '## ❓ 개요' '## #️⃣ 연관된 이슈' '## 📝 작업 내용' '## 📄 리뷰 요청사항'; do
  grep -qF "$section" "$body_file" || { echo "✖ PR template section missing: $section" >&2; exit 2; }
done
grep -Eiq '(close[sd]?|fix(e[sd])?|resolve[sd]?) #[0-9]+' "$body_file" \
  || { echo "✖ add 'closes #<issue>' under '연관된 이슈'" >&2; exit 2; }
if grep -qF '개요를 작성해 주세요' "$body_file" || grep -qF '작업 내용을 작성해 주세요' "$body_file"; then
  echo "✖ template placeholder text is still there; replace it with real content" >&2; exit 2
fi

branch="$(git branch --show-current)"
[[ "$branch" != "main" && "$branch" != "develop" ]] || { echo "✖ cannot open a PR from main/develop; switch to a work branch" >&2; exit 2; }
base="develop"; [[ "$branch" == hotfix/* ]] && base="main"

# Re-check commit message format for commits since base
git fetch -q origin "$base"
bad="$(git log --format=%s "origin/$base..HEAD" | grep -Ev '^(feat|fix|design|refactor|test|docs|chore): .+|^(Merge|Revert) ' || true)"
[[ -z "$bad" ]] || { echo "✖ commits with invalid message format:" >&2; echo "$bad" >&2; exit 2; }

# Reviewers
me="$(gh api user --jq .login)"
if [[ -n "${REVIEWERS:-}" ]]; then
  reviewers="$REVIEWERS"
else
  repo="$(gh repo view --json nameWithOwner --jq .nameWithOwner)"
  reviewers="$(gh api "repos/$repo/collaborators" --jq ".[].login | select(. != \"$me\")" | paste -sd, -)"
fi
[[ -n "$reviewers" ]] || { echo "✖ no reviewer available; set REVIEWERS=<login>" >&2; exit 2; }

label="$type"; [[ "$type" == "hotfix" ]] && label="fix"
title="$(echo "$title" | sed -E 's/^\[[a-z]+\] *//')"

git push -u origin "$branch"

args=(--base "$base" --head "$branch" --title "[$type] $title" --body-file "$body_file"
      --assignee @me --reviewer "$reviewers" --label "$label")
for extra in "$@"; do args+=(--label "$extra"); done

gh pr create "${args[@]}"

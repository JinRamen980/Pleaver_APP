#!/usr/bin/env bash
# Create an issue, enforcing title format, assignee, and label.
# Usage: create-issue.sh <type> "<title>" <body-file> [extra-labels...]
#   e.g. create-issue.sh feat "axios 설정" /tmp/issue.md
set -euo pipefail

TYPES="feat fix design refactor test docs chore"
type="${1:-}"; title="${2:-}"; body_file="${3:-}"
shift 3 2>/dev/null || { echo "Usage: $0 <type> \"<title>\" <body-file> [extra-labels...]" >&2; exit 2; }

[[ " $TYPES " == *" $type "* ]] || { echo "✖ type must be one of: $TYPES" >&2; exit 2; }
[[ -n "$title" ]] || { echo "✖ title is empty" >&2; exit 2; }
[[ -s "$body_file" ]] || { echo "✖ body file missing or empty: $body_file" >&2; exit 2; }
grep -q '## 📌 개요' "$body_file" || { echo "✖ body does not follow the issue template (no '## 📌 개요' section)" >&2; exit 2; }

# Strip an existing [type] prefix before adding ours
title="$(echo "$title" | sed -E 's/^\[[a-z]+\] *//')"

args=(--title "[$type] $title" --body-file "$body_file" --assignee @me --label "$type")
for extra in "$@"; do args+=(--label "$extra"); done

gh issue create "${args[@]}"

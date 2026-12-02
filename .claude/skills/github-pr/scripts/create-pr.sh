#!/usr/bin/env bash
# PR 생성: 제목 형식·템플릿·이슈 연결·담당자·리뷰어·라벨을 강제한다.
# 사용법: create-pr.sh <type> "<제목>" <본문파일> [추가라벨...]
#   예: create-pr.sh feat "로그인 기능 구현" /tmp/pr.md
# - base: hotfix/* 브랜치면 main, 그 외 develop
# - 리뷰어: 저장소 협업자 중 본인을 뺀 전원 (REVIEWERS 환경 변수로 덮어쓰기 가능, 쉼표 구분)
set -euo pipefail

TYPES="feat fix design refactor test docs chore hotfix"
type="${1:-}"; title="${2:-}"; body_file="${3:-}"
shift 3 2>/dev/null || { echo "사용법: $0 <type> \"<제목>\" <본문파일> [추가라벨...]" >&2; exit 2; }

[[ " $TYPES " == *" $type "* ]] || { echo "✖ 타입은 다음 중 하나: $TYPES" >&2; exit 2; }
[[ -n "$title" ]] || { echo "✖ 제목이 비어 있습니다" >&2; exit 2; }
[[ -s "$body_file" ]] || { echo "✖ 본문 파일이 없거나 비어 있습니다: $body_file" >&2; exit 2; }

for section in '## ❓ 개요' '## #️⃣ 연관된 이슈' '## 📝 작업 내용' '## 📄 리뷰 요청사항'; do
  grep -qF "$section" "$body_file" || { echo "✖ PR 템플릿 섹션이 빠졌습니다: $section" >&2; exit 2; }
done
grep -Eiq '(close[sd]?|fix(e[sd])?|resolve[sd]?) #[0-9]+' "$body_file" \
  || { echo "✖ '연관된 이슈'에 'closes #이슈번호'를 적어주세요" >&2; exit 2; }
if grep -qF '개요를 작성해 주세요' "$body_file" || grep -qF '작업 내용을 작성해 주세요' "$body_file"; then
  echo "✖ 템플릿 안내 문구가 그대로 남아 있습니다. 실제 내용으로 바꿔주세요" >&2; exit 2
fi

branch="$(git branch --show-current)"
[[ "$branch" != "main" && "$branch" != "develop" ]] || { echo "✖ main/develop에서는 PR을 만들 수 없습니다. 작업 브랜치로 이동하세요" >&2; exit 2; }
base="develop"; [[ "$branch" == hotfix/* ]] && base="main"

# 커밋 메시지 형식 재확인 (base 이후 커밋)
git fetch -q origin "$base"
bad="$(git log --format=%s "origin/$base..HEAD" | grep -Ev '^(feat|fix|design|refactor|test|docs|chore): .+|^(Merge|Revert) ' || true)"
[[ -z "$bad" ]] || { echo "✖ 형식에 맞지 않는 커밋이 있습니다:" >&2; echo "$bad" >&2; exit 2; }

# 리뷰어
me="$(gh api user --jq .login)"
if [[ -n "${REVIEWERS:-}" ]]; then
  reviewers="$REVIEWERS"
else
  repo="$(gh repo view --json nameWithOwner --jq .nameWithOwner)"
  reviewers="$(gh api "repos/$repo/collaborators" --jq ".[].login | select(. != \"$me\")" | paste -sd, -)"
fi
[[ -n "$reviewers" ]] || { echo "✖ 지정할 리뷰어가 없습니다. REVIEWERS=아이디 로 지정하세요" >&2; exit 2; }

label="$type"; [[ "$type" == "hotfix" ]] && label="fix"
title="$(echo "$title" | sed -E 's/^\[[a-z]+\] *//')"

git push -u origin "$branch"

args=(--base "$base" --head "$branch" --title "[$type] $title" --body-file "$body_file"
      --assignee @me --reviewer "$reviewers" --label "$label")
for extra in "$@"; do args+=(--label "$extra"); done

gh pr create "${args[@]}"

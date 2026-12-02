---
name: github-issue
description: Create GitHub issues from the issue templates (feat / fix / task) with a "[type] title" format and mandatory assignee and label. Work (feature, bug fix, refactor, config change) must start from an issue, so whenever you get a code-change request without a linked issue, ALWAYS create one with this skill first. Also use for "create an issue", "file a bug", "register a task" (Korean: "이슈 만들어줘", "이슈 등록", "버그 제보"), and for editing or closing issues.
---

# Creating issues

## Language

Issue titles and bodies are written in **Korean**, using the Korean templates below as-is.

## Why the issue comes first

The issue is the unit and record of work. Branch names (`feature/12-...`), the PR's `closes #12`, and review discussion all link through the issue number — starting without one breaks traceability. So create the issue before touching code.

## Before creating

1. Check for an existing issue: `gh issue list --state open --search "<keyword>"`. If one exists, use that number instead of creating a new one.
2. If the work is too large (PR expected over 400 lines), split it into several issues.

## Templates

Follow `.github/ISSUE_TEMPLATE/`. The body format depends on the type.

**feat / design / refactor / test / docs / chore**

```markdown
## 📌 개요

> 무엇을 왜 하는지 한두 줄

## ✅ 작업 내용

- [ ] 구체적인 할 일 (커밋 단위와 비슷한 크기로)
- [ ] ...

## 🔗 참고

> 기능명세서 ID(FN-00), API명세서 ID(API-00), Figma 링크 등. 없으면 "없음"
```

**fix** — use these sections instead: `## 📌 개요`, `## 🔁 재현 방법`, `## 🎯 기대 결과`, `## 💥 실제 결과`, `## 📱 환경`, `## 📸 스크린샷/영상(선택)`. Don't delete unknown sections; write "확인 필요".

Replace placeholder text (e.g. `> 개요를 작성해 주세요.`) with real content.

## Create

Write the body to a temp file and create via the script. It adds the `[type] title` prefix, assignee `@me`, and the type label, and validates the format.

```bash
bash .claude/skills/github-issue/scripts/create-issue.sh feat "axios 인스턴스 설정" <body-file>
# extra labels go after the body file: ... <body-file> design
```

- Titles describe what will be done: `[feat] 정기 후원 신청 기능 구현`, `[fix] 채팅 스크롤 위치 오류`
- Tell the user the issue URL and number (in Korean), and use the number in the branch name (see `git-commit`).

## While working

- The checklist closes with the issue when the PR merges (`closes #number`). If scope changes, update it with `gh issue edit <number> --body-file <file>`.
- Issue comments must say what changed, not just one context-free line.

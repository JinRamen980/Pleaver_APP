---
name: github-pr
description: Open PRs into develop following the PR template, with a "[type] title" format (e.g. "[feat] 로그인 기능 구현") and assignee, reviewer, labels, and linked issue always set. ALWAYS use this skill for "open a PR", "create a pull request", "request review" after finishing work (Korean: "PR 올려줘", "PR 만들어줘", "풀리퀘"). Also use for editing PR title/body/labels and creating draft PRs.
---

# Opening PRs

## Language

PR titles and bodies are written in **Korean**, using the Korean template below as-is.

## Before creating

1. Confirm the linked issue number. If none exists, create it first with the `github-issue` skill.
2. Check commits follow the `git-commit` skill (small units, `type: 내용`) with `git log --oneline origin/develop..HEAD`. If a commit is too large, discuss with the user before opening the PR.
3. Checks must pass — CI runs the same ones:
   ```bash
   npm run lint && npm run lint:fsd && npm run typecheck && npx prettier --check .
   ```
4. If the change exceeds ~400 lines, suggest splitting the PR to the user (`git diff --stat origin/develop...HEAD`).

## Title

`[type] 무엇을 했는지` — same types as commits (`feat` `fix` `design` `refactor` `test` `docs` `chore`; urgent fixes use `hotfix`).

- `[feat] 로그인 기능 구현`
- `[fix] 채팅방 스크롤 위치 오류 수정`
- `[chore] Claude 하네스 및 협업 규칙 설정`

## Body template

Follow `.github/pull_request_template.md` exactly and replace the placeholder lines (`> ~작성해 주세요.`) with real content.

```markdown
## ❓ 개요

> 이 PR이 왜 필요한지 한두 줄

## #️⃣ 연관된 이슈

> closes #12

## 📝 작업 내용

- 커밋 흐름에 맞춰 무엇을 했는지 (사용자 관점 → 구현 순)

## 📄 리뷰 요청사항

> 리뷰어가 특히 봐줬으면 하는 부분, 고민했던 선택지. 없으면 "없음"

## 📸 스크린샷/영상(선택)

> UI 변경이 있으면 첨부. 없으면 "없음"
```

`closes #number` is required to pass the PR rule check (`pr-rules.yml`) and to close the issue on merge. GitHub's built-in auto-close only works when merging into the default branch (main), so for `develop` merges the `close-linked-issues.yml` workflow closes it instead. That is also why the issue doesn't appear under "Development" on the PR page — this is expected.

## Create

Write the body to a temp file and run the script. It:

- validates template sections, the linked issue, leftover placeholders, and commit message format
- picks the base branch (`hotfix/*` → `main`, otherwise `develop`)
- pushes the branch, sets assignee `@me`, reviewers (all collaborators except you), and the type label

```bash
bash .claude/skills/github-pr/scripts/create-pr.sh feat "로그인 기능 구현" <body-file>
# add labels if it also includes UI work: ... <body-file> design
# set reviewers explicitly: REVIEWERS=ma94275 bash .claude/skills/github-pr/scripts/create-pr.sh ...
```

If the script rejects, fix per the message and re-run. To share work in progress, convert to draft after creation: `gh pr ready --undo <number>`.

## After creating

- Give the user the PR URL (in Korean).
- Check CI with `gh pr checks <number> --watch`; if it fails, fix and commit.
- Humans merge — after at least one reviewer approval + CI pass, Squash merge and delete the branch. Claude never merges.

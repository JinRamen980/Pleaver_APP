---
name: pr-review
description: Perform a PR code review and post it to GitHub in the team format — inline comments prefixed [필수]/[제안]/[질문]/[칭찬], summary in fixed sections. ALWAYS use this skill for "review this PR", "code review", "look at #12", "leave review comments", or leaving a general PR comment (Korean: "PR 리뷰해줘", "코드리뷰", "리뷰 코멘트 달아줘"). Also use for re-reviews and checking applied feedback. Responding to or applying received reviews is the review-response skill.
---

# Code review

## Language

All review comments, summaries, and PR comments are written in **Korean**, using the Korean templates below. The prefixes `[필수]` `[제안]` `[질문]` `[칭찬]` are fixed.

## What to look for (in priority order)

1. **Bugs** — logic errors, missing error handling, race conditions, leaks (unsubscribed listeners/sockets)
2. **Security/data** — tokens stored outside SecureStore, secret keys in the app, raw server `message` shown to users
3. **Conventions** — per the `code-convention` skill: FSD layers and public APIs, naming, state rules (server data copied into Zustand, etc.), hard-coded strings instead of i18n, arbitrary values instead of design tokens
4. **Boundary consistency** — API response types vs. the fields hooks/components actually use; correct query keys invalidated
5. **Readability** — components over ~200 lines, names that don't explain intent

Don't comment on what ESLint/Prettier catch (import order, formatting) — CI handles it.

## Procedure

1. Read the PR and diff:
   ```bash
   gh pr view <number> --json title,body,author,headRefName,files,commits
   gh pr diff <number>
   ```
2. Check the change matches the linked issue's (`closes #n`) task list.
3. Read the branch code when the diff lacks context: `gh pr checkout <number>`, read files, then return to your original branch.
4. Collect comments into a temp `review.json` and post them in one go with the script.

## Inline comment template

Start with a prefix so the author can decide immediately whether to apply it.

| Prefix   | Meaning                   |
| -------- | ------------------------- |
| `[필수]` | must fix before merge     |
| `[제안]` | better approach, optional |
| `[질문]` | asking to understand      |
| `[칭찬]` | something done well       |

````markdown
[필수] 한 줄 요약

**이유**: 왜 문제인지 / 어떤 상황에서 깨지는지

**제안**:

```suggestion
바꿀 코드 (해당 줄을 대체할 코드. 코드 제안이 없으면 이 블록 생략)
```
````

- One point per comment. If the same issue repeats, comment at the first spot and list the rest ("같은 패턴: a.ts:10, b.ts:22").
- `line` is the line number in the **new file** of the PR diff and must be part of the diff. For multiple lines, also set `start_line`.

## Review summary template (review body)

```markdown
## 📝 리뷰 요약

> 전체 평가 한두 줄

## 🔧 필수 반영

- (없으면 "없음") 파일:줄 — 요약

## 💡 제안

- (없으면 "없음")

## ❓ 질문

- (없으면 "없음")

## 👍 좋았던 점

- 구체적으로 한 가지 이상
```

## Posting

```json
{
  "event": "REQUEST_CHANGES",
  "body": "## 📝 리뷰 요약\n...",
  "comments": [{ "path": "src/shared/api/client.ts", "line": 12, "body": "[필수] ..." }]
}
```

```bash
node .claude/skills/pr-review/scripts/post-review.mjs <pr-number> <review.json>
```

- event: `REQUEST_CHANGES` if there is any `[필수]`, otherwise `APPROVE` or `COMMENT`. Approve/request-changes is an official decision under the user's account, so if the user only asked you to "take a look", use `COMMENT`.
- GitHub blocks approving/requesting changes on your own PR; the script downgrades to `COMMENT` in that case.
- The script validates prefixes and summary sections and prints the review URL.

## General PR comments (conversation, not a review)

Use the same prefixes for PR-wide questions or notes:

```bash
gh pr comment <number> --body "[질문] 이 화면은 비로그인 상태에서도 접근 가능한가요?"
```

## Re-review

When fix commits arrive, open the hash in each reply (`git show <hash>`) and confirm the fix. If correct and no `[필수]` remain, approve. If you disagree with a decline reason, continue the discussion in that thread.

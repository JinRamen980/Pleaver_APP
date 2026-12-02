---
name: review-response
description: Handle received PR review comments — for items you apply, fix, commit, push, then reply with the commit hash and resolve the thread; for items you decline, reply with the reason. ALWAYS use this skill for "apply the review", "address the comments", "reply to the review", "handle the feedback", "check reviews on #12", "finish remaining review items" (Korean: "리뷰 반영해줘", "코멘트 반영", "리뷰 답글 달아줘"). Writing a review yourself is the pr-review skill.
---

# Review response

## Language

All replies and PR comments are written in **Korean**. The scripts add the fixed Korean headers (`✅ 반영했습니다.`, `💬 반영하지 않았습니다.`, `💡 답변드립니다.`); the summary/reason/answer files you pass in must also be Korean. Commit messages follow the `git-commit` skill (Korean).

## Principles

- **Applied → reply with the hash and resolve**, so the reviewer only needs to open that commit to verify.
- **Declined → reply with the reason and do NOT resolve**; the reviewer decides whether to accept. Never skip silently or resolve on your own.
- One comment = one commit by default. If one fix addresses several comments, use one commit and reply with the same hash on each thread.

## Procedure

1. Collect unresolved threads:
   ```bash
   gh pr checkout <pr-number>
   node .claude/skills/review-response/scripts/threads.mjs list <pr-number>
   ```
   Also check general PR comments (not threads): `gh pr view <number> --comments`
2. Classify each thread. The prefix is the default; content wins.
   | Prefix   | Default response                                                                       |
   | -------- | -------------------------------------------------------------------------------------- |
   | `[필수]` | Apply. If it can't be applied, confirm with the user first, then reply with the reason |
   | `[제안]` | Apply if sound; otherwise decline with a reason                                        |
   | `[질문]` | Answer. If the question reveals a defect, apply a fix too                              |
   | `[칭찬]` | No reply needed                                                                        |
3. If a classification is unclear or changes the design direction, show the user the classification and confirm before proceeding.
4. Fix applied items one at a time and commit per the `git-commit` skill. The message describes the fix (`fix: 토큰 저장 위치 SecureStore로 변경`) — never generic messages like "리뷰 반영".
5. Run checks, then push: `npm run lint && npm run lint:fsd && npm run typecheck && git push`
6. Reply per thread using the templates below. Write the content to a temp file and pass it to the script.
7. Report to the user in Korean: a table of each thread's result (applied/declined/answered) with commit hashes. Then re-request review: `gh pr edit <number> --add-reviewer <reviewer>`

## Reply templates and commands

**Applied** — the script verifies the commit is pushed to the PR branch, posts the reply, and resolves the thread.

```markdown
✅ 반영했습니다. → a1b2c3d ← added by the script

- 무엇을 어떻게 바꿨는지 한두 줄 ← contents of your summary file
```

```bash
node .claude/skills/review-response/scripts/threads.mjs applied <pr-number> <threadId> <commit-hash> <summary-file>
```

**Declined** — not resolved.

```markdown
💬 반영하지 않았습니다.

**이유**: 구체적인 근거 (컨벤션 문서, 트레이드오프, 범위 밖이면 후속 이슈 번호)
```

```bash
node .claude/skills/review-response/scripts/threads.mjs declined <pr-number> <threadId> <reason-file>
```

If it's out of scope and should be done later, create an issue with the `github-issue` skill and include `#number` in the reason.

**Answer to a question** — not resolved (the asker closes it after confirming).

```bash
node .claude/skills/review-response/scripts/threads.mjs answer <pr-number> <threadId> <answer-file>
```

**Replying to a general PR comment** — quote it, then use the same format:

```bash
gh pr comment <number> --body "> 원래 코멘트 요약

✅ 반영했습니다. → a1b2c3d
- 변경 내용"
```

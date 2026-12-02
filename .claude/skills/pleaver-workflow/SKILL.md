---
name: pleaver-workflow
description: Orchestrator for all development work on the Bogeulbogeul (Pleaver) app — issue → branch from develop → implement by convention in small commits → checks → PR (template, assignee, reviewer, labels) → code review → review response (reply with commit hash, resolve). ALWAYS start here when asked to change code in this repo: implement a feature, build a screen, integrate an API, fix a bug, refactor, change config. Also covers follow-ups such as "continue the work", "run again", "apply the review", "open the PR", "finish the rest", "revise/improve the previous work" (Korean: "구현해줘", "만들어줘", "고쳐줘", "이어서", "리뷰 반영", "PR 올려줘"). Answer simple questions unrelated to code changes directly.
---

# Bogeulbogeul development workflow

## Language

- Talk to the user in **Korean**.
- Everything that goes to GitHub or git is **Korean**: issue and PR titles/bodies, review comments, replies, PR comments, commit messages. The Korean templates in the skills below are the required output formats.
- Instructions to sub-agents may be in English, but restate this language rule in every agent prompt.

## Execution mode

**Sub-agent pipeline (generate → verify).** Different agents implement and review so the review stays independent. State is shared through GitHub (issues, PRs, review threads) and the git branch, so no intermediate files are needed.

| Agent                       | Definition                        | Phases                         |
| --------------------------- | --------------------------------- | ------------------------------ |
| fe-developer                | `.claude/agents/fe-developer.md`  | 3 implement, 7 review response |
| code-reviewer               | `.claude/agents/code-reviewer.md` | 6 code review                  |
| Orchestrator (main session) | this skill                        | 0–2, 4–5, user confirmations   |

Always call agents with the `Agent` tool using `subagent_type: "general-purpose"` and `model: "opus"`, and start the prompt with "Read `.claude/agents/<name>.md` and work in that role." For small changes (1–2 files, 1–3 commits) the main session may do the work itself, following the same skills.

## Phase 0: Context check

```bash
git status --short && git branch --show-current
gh pr status
```

Pick the starting point from the request and current state:

| Situation                                            | Start at                 |
| ---------------------------------------------------- | ------------------------ |
| New work request                                     | Phase 1                  |
| Work branch has commits, no PR ("continue")          | Phase 3 (re-invoke) or 4 |
| PR exists, "review it"                               | Phase 6                  |
| PR has unresolved review threads, "apply the review" | Phase 7                  |
| Partial change to previous result                    | Re-run only that phase   |

If the working tree has uncommitted changes, ask the user what they are before doing anything — so you never overwrite someone else's work.

## Phase 1: Issue (required before any work)

Use the `github-issue` skill. Reuse a related open issue if one exists; otherwise create one from the template. Never change code without an issue.

## Phase 2: Branch

Follow the branch rules in the `git-commit` skill. Update `develop`, then branch:

```bash
git checkout develop && git pull origin develop
git checkout -b feature/<issue-number or FN-ID>-<english-description>
```

## Phase 3: Implement (fe-developer)

Input: issue number and body, branch name, related spec info. The agent returns small commits and a result report.

If the report lists "implementation options", ask the user and re-invoke. Pass "follow-up issue suggestions" to the user in the Phase 5 report.

## Phase 4: Checks

The orchestrator verifies directly (do not trust the agent's report alone):

```bash
npm run lint && npm run lint:fsd && npm run typecheck && npx prettier --check .
git log --oneline origin/develop..HEAD
```

If a commit is too big (several concerns in one commit) or badly formatted, re-invoke fe-developer to clean it up.

## Phase 5: PR

Use the `github-pr` skill. Pushing and opening a PR is visible to teammates, so show the user the commit list and PR title before creating it (proceed directly if the user already said "open the PR too"). After creation, check CI with `gh pr checks <number> --watch`.

## Phase 6: Code review (code-reviewer, on request)

Run when the user wants a review or asks to review a teammate's PR. Input: PR number. Report the returned `[필수]` list to the user.

## Phase 7: Review response (fe-developer, response mode)

1. The orchestrator collects unresolved threads with `threads.mjs list` and drafts a classification: apply / decline / answer.
2. If a `[필수]` item would be declined or a design direction changes, confirm the classification with the user.
3. Pass the PR number and confirmed classification to fe-developer. The agent commits → pushes → replies with hash + resolves (applied) / replies with reason (declined).
4. Report the result table to the user and re-request review from the reviewer.

## Error handling

| Situation                 | Response                                                                            |
| ------------------------- | ----------------------------------------------------------------------------------- |
| Agent fails               | Re-invoke once. If it fails again, stop that phase and report the cause to the user |
| Checks fail               | Re-invoke fe-developer to fix. After 2 failures, report to the user                 |
| Script rejects for format | Fix per the message and re-run (never `--no-verify` or bypass checks)               |
| CI fails                  | Read logs (`gh run view --log-failed`) and commit a fix                             |
| gh auth error             | Ask the user to run `! gh auth login`                                               |

Never merge — a human merges (Squash merge) after review approval.

## Test scenarios

**Happy path** — "axios 토큰 재발급 인터셉터 구현해줘"

1. Phase 0: on develop, clean → new work
2. Phase 1: create issue #N `[feat] 토큰 재발급 인터셉터 구현` (label feat, assignee self)
3. Phase 2: `feature/N-token-refresh`
4. Phase 3: commits e.g. `feat: 토큰 재발급 API 추가` → `feat: 401 응답 시 재발급 인터셉터 추가` → `feat: 재발급 실패 시 로그아웃 처리`
5. Phase 4: checks pass / Phase 5: PR `[feat] 토큰 재발급 인터셉터 구현`, closes #N, reviewer and label set automatically

**Error path** — while responding to a review, one `[필수]` conflicts with the API spec

1. In Phase 7 classification, mark it "decline candidate" and confirm with the user
2. User agrees → `declined` reply with the reason (spec link), not resolved
3. Apply the rest → hash replies + resolve → report result table

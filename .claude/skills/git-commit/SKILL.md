---
name: git-commit
description: Commit rules for this repo — split changes into small logical units and commit as "type: what was done" in Korean (e.g. "feat: axios 설정"), and name branches by convention. ALWAYS use this skill for any git commit or branch work: "commit this", "split the commits", "create a branch", "save the work", push (Korean: "커밋해줘", "브랜치 만들어줘"). Also use for review-response commits and rewording commit messages.
---

# Commit rules

## Language

Commit messages are written in **Korean**. Branch names are English kebab-case.

## Why small commits

Reviewers can follow intent commit by commit, review replies can point to the exact commit by hash, and a single commit can be reverted if something breaks. So: **one commit = one change**.

## Message format

```txt
type: 무엇을 했는지 (Korean, about 20 characters)

(optional) why, notes — in Korean
```

| Type       | Meaning                                  |
| ---------- | ---------------------------------------- |
| `feat`     | new feature                              |
| `fix`      | bug fix                                  |
| `design`   | UI/style change                          |
| `refactor` | code improvement without behavior change |
| `test`     | add/update tests                         |
| `docs`     | documentation                            |
| `chore`    | config, packages, build                  |

The `.husky/commit-msg` hook checks the first line. If it rejects the commit, fix the message and commit again (never bypass with `--no-verify`).

Good: `feat: axios 인스턴스 설정`, `feat: 토큰 재발급 인터셉터 추가`, `design: 공고 카드 여백 수정`, `fix: 채팅 스크롤 위치 오류 수정`
Bad: `feat: 로그인 기능` (too big — split screen, API, store), `수정`, `fix: 여러가지 수정`, English messages

## How to split

A feature is usually split into these units. Build from the lower layers up so typecheck passes at every commit.

1. `chore:` package install/config (e.g. `chore: react-native-iap 설치`)
2. `feat:` shared code (e.g. `feat: 날짜 포맷 유틸 추가`)
3. `feat:` entity — types, API, query keys (e.g. `feat: 보호소 조회 API 추가`)
4. `feat:` feature — mutations/actions (e.g. `feat: 정기 후원 신청 기능 추가`)
5. `feat:`/`design:` widget/page UI (e.g. `feat: 보호소 상세 화면 추가`)
6. `feat:` route wiring, i18n strings (e.g. `feat: 보호소 상세 라우트 연결`)

When unsure, ask: "Does this one-line message describe the whole change?" If it reads "did X and Y", split it in two.

## Procedure

1. Review everything with `git status` and `git diff`.
2. Stage per logical unit by path: `git add <files...>`. Don't use `git add -A` / `git add .` (it blurs units). Interactive `git add -p` does not work in this environment.
3. If one file would mix different changes, work so that you commit after finishing each change — easier than splitting afterwards.
4. Verify with `git log --oneline`.
5. lint-staged runs ESLint and Prettier before each commit. If it fails, fix the cause and commit again.
6. For commits made by Claude, append the session's `Co-Authored-By:` line to the body.

## Branches

Branch from `develop` and include the issue number (prefer the feature-spec ID if there is one).

| Branch                | Purpose                                      | Example                                                |
| --------------------- | -------------------------------------------- | ------------------------------------------------------ |
| `feature/{ID}-{desc}` | feature                                      | `feature/FN-14-message-send`, `feature/12-axios-setup` |
| `fix/{ID}-{desc}`     | bug                                          | `fix/23-chat-scroll`                                   |
| `refactor/{desc}`     | refactor                                     | `refactor/api-client`                                  |
| `chore/{desc}`        | config/deps                                  | `chore/harness-setup`                                  |
| `hotfix/{desc}`       | urgent post-release fix (branch from `main`) | `hotfix/login-crash`                                   |

```bash
git checkout develop && git pull origin develop
git checkout -b feature/12-axios-setup
```

An issue must exist before starting — if there isn't one, create it first with the `github-issue` skill.

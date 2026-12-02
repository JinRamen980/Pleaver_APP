---
name: review-response
description: 받은 PR 리뷰 코멘트를 처리한다 — 반영할 것은 고쳐서 커밋·push 후 커밋 해시를 적은 답글을 달고 resolve, 반영하지 않을 것은 이유를 답글로 남긴다. "리뷰 반영해줘", "코멘트 반영", "리뷰 답글 달아줘", "피드백 처리", "#12 리뷰 확인해줘", "리뷰 남은 거 처리" 등 받은 리뷰에 대응할 때 반드시 이 스킬을 사용할 것. 리뷰를 직접 작성하는 일은 pr-review 스킬.
---

# 리뷰 반영

## 원칙

- **반영했으면 해시를 남기고 resolve** — 리뷰어가 답글의 커밋만 열어 보면 확인이 끝나도록.
- **반영하지 않으면 이유를 남기고 resolve하지 않는다** — 받아들일지는 리뷰어가 판단한다. 말없이 넘어가거나 혼자 resolve하지 않는다.
- 코멘트 하나 = 커밋 하나가 기본이다. 같은 수정으로 여러 코멘트가 해결되면 한 커밋에 묶고 각 스레드에 같은 해시를 단다.

## 절차

1. 미해결 스레드를 모은다:
   ```bash
   gh pr checkout <PR번호>
   node .claude/skills/review-response/scripts/threads.mjs list <PR번호>
   ```
   PR 일반 코멘트(스레드가 아닌 것)도 확인한다: `gh pr view <번호> --comments`
2. 스레드마다 분류한다. 머리말이 기준이지만 내용이 우선이다.
   | 머리말   | 기본 대응                                                                  |
   | -------- | -------------------------------------------------------------------------- |
   | `[필수]` | 반영. 반영할 수 없는 사정이 있으면 사용자에게 먼저 확인한 뒤 이유를 답한다 |
   | `[제안]` | 타당하면 반영, 아니면 이유와 함께 미반영                                   |
   | `[질문]` | 답변. 질문이 결함을 드러내면 반영까지                                      |
   | `[칭찬]` | 답할 필요 없음                                                             |
3. 반영·미반영 판단이 애매하거나 설계 방향이 바뀌는 코멘트는 진행 전에 사용자에게 분류 결과를 보여주고 확인받는다.
4. 반영할 것을 하나씩 고치고 `git-commit` 스킬 규칙대로 커밋한다. 메시지는 수정 내용을 쓴다 (`fix: 토큰 저장 위치 SecureStore로 변경` — "리뷰 반영" 같은 메시지는 쓰지 않는다).
5. 검사 후 push 한다: `npm run lint && npm run lint:fsd && npm run typecheck && git push`
6. 스레드별로 답글을 단다 (아래 템플릿). 내용은 임시 파일에 쓰고 스크립트에 넘긴다.
7. 끝나면 사용자에게 스레드별 결과(반영/미반영/답변)와 커밋 해시를 표로 보고하고, 리뷰어에게 재리뷰를 요청한다: `gh pr edit <번호> --add-reviewer <리뷰어>`

## 답글 템플릿과 명령

**반영** — 스크립트가 커밋이 PR 브랜치에 push됐는지 확인하고, 답글을 달고, resolve 한다.

```markdown
✅ 반영했습니다. → a1b2c3d ← 스크립트가 자동으로 붙임

- 무엇을 어떻게 바꿨는지 한두 줄 ← 요약 파일 내용
```

```bash
node .claude/skills/review-response/scripts/threads.mjs applied <PR번호> <threadId> <커밋해시> <요약파일>
```

**미반영** — resolve 하지 않는다.

```markdown
💬 반영하지 않았습니다.

**이유**: 구체적인 근거 (컨벤션 문서, 트레이드오프, 범위 밖이면 후속 이슈 번호)
```

```bash
node .claude/skills/review-response/scripts/threads.mjs declined <PR번호> <threadId> <이유파일>
```

범위 밖이라 나중에 할 일이면 `github-issue` 스킬로 이슈를 만들고 이유에 `#번호`를 적는다.

**질문 답변** — resolve 하지 않는다 (질문자가 확인 후 닫음).

```bash
node .claude/skills/review-response/scripts/threads.mjs answer <PR번호> <threadId> <답변파일>
```

**PR 일반 코멘트에 답할 때**는 인용 후 같은 형식으로:

```bash
gh pr comment <번호> --body "> 원래 코멘트 요약

✅ 반영했습니다. → a1b2c3d
- 변경 내용"
```

---
name: github-pr
description: PR을 PR 템플릿에 맞춰 "[타입] 제목"(예: [feat] 로그인 기능 구현) 형식으로, 담당자·리뷰어·라벨·이슈 연결을 빠짐없이 붙여 develop으로 생성한다. "PR 올려줘", "PR 만들어줘", "풀리퀘", "머지 요청", 작업 마무리 후 리뷰 요청할 때 반드시 이 스킬을 사용할 것. PR 제목·본문·라벨 수정, Draft PR 생성에도 사용.
---

# PR 생성

## 생성 전 체크

1. 연결할 이슈 번호가 있는지 확인한다. 없으면 `github-issue` 스킬로 먼저 만든다.
2. 커밋이 `git-commit` 스킬 규칙(작은 단위, `타입: 내용`)대로인지 `git log --oneline origin/develop..HEAD`로 본다. 큰 커밋이 있으면 PR 전에 사용자와 상의한다.
3. 검사를 통과해야 한다 — CI에서도 같은 검사를 돌린다:
   ```bash
   npm run lint && npm run lint:fsd && npm run typecheck && npx prettier --check .
   ```
4. 변경이 400줄을 넘으면 PR을 나누는 것을 사용자에게 제안한다 (`git diff --stat origin/develop...HEAD`).

## 제목

`[타입] 무엇을 했는지` — 타입은 커밋 타입과 같다 (`feat` `fix` `design` `refactor` `test` `docs` `chore`, 긴급 수정은 `hotfix`).

- `[feat] 로그인 기능 구현`
- `[fix] 채팅방 스크롤 위치 오류 수정`
- `[chore] Claude 하네스 및 협업 규칙 설정`

## 본문 템플릿

`.github/pull_request_template.md`를 그대로 따르고, 안내 문구(`> ~작성해 주세요.`)는 실제 내용으로 바꾼다.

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

`closes #번호`가 있어야 PR 규칙 검사(`pr-rules.yml`)를 통과하고 머지 시 이슈가 닫힌다. GitHub 기본 기능은 기본 브랜치(main)로 머지될 때만 이슈를 닫으므로, `develop` 머지는 `close-linked-issues.yml` 워크플로우가 대신 닫는다. 그래서 PR 화면 오른쪽 "Development"에 이슈가 표시되지 않아도 정상이다.

## 생성

본문을 임시 파일에 쓰고 스크립트로 만든다. 스크립트가 다음을 처리한다:

- 템플릿 섹션·이슈 연결·남은 안내 문구·커밋 메시지 형식 검사
- base 브랜치 결정 (`hotfix/*` → `main`, 나머지 → `develop`)
- 브랜치 push, 담당자 `@me`, 리뷰어(협업자 중 본인 제외 전원), 타입 라벨

```bash
bash .claude/skills/github-pr/scripts/create-pr.sh feat "로그인 기능 구현" <본문파일>
# UI 변경도 포함되면 라벨 추가: ... <본문파일> design
# 리뷰어를 직접 지정: REVIEWERS=ma94275 bash .claude/skills/github-pr/scripts/create-pr.sh ...
```

스크립트가 거부하면 메시지대로 고친 뒤 다시 실행한다. 작업 중 미리 공유하려면 생성 후 `gh pr ready --undo <번호>`로 Draft로 바꾼다.

## 생성 후

- PR URL을 사용자에게 알린다.
- `gh pr checks <번호> --watch`로 CI를 확인하고, 실패하면 원인을 고쳐 커밋한다.
- 머지는 사람이 한다 — 리뷰어 1명 이상 승인 + CI 통과 후 Squash merge, 머지 후 브랜치 삭제. Claude는 머지하지 않는다.

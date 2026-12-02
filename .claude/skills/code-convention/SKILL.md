---
name: code-convention
description: 보글보글(Pleaver) 앱의 코드 컨벤션 — FSD 폴더 구조·레이어 규칙, 네이밍, TypeScript, 컴포넌트, NativeWind 스타일, 상태 관리(TanStack Query·Zustand), API 호출, import 순서, i18n, 환경 변수 규칙. 이 저장소에서 화면·컴포넌트·훅·API·스토어를 만들거나 고치거나 리뷰할 때, "어디에 둬야 해?", "이름 어떻게 지어?" 같은 구조 질문을 받을 때 반드시 이 스킬을 먼저 읽을 것. 코드 수정·리팩터링·기능 추가·리뷰 재작업 때도 사용.
---

# 보글보글 코드 컨벤션

원본은 Notion「컨벤션 > Front-end」. 아래는 이 저장소에 실제로 적용된 형태로 정리한 것이다. 규칙 대부분은 ESLint·Steiger·Prettier가 검사하므로, 코드를 쓴 뒤 반드시 아래 검사를 돌린다. 검사가 잡지 못하는 규칙(레이어 배치, 네이밍, 상태 관리 원칙)은 직접 지킨다.

```bash
npm run lint && npm run lint:fsd && npm run typecheck
```

## 1. 폴더 구조 (FSD)

```txt
app/                 # Expo Router 라우트 — page를 내보내기만 한다
src/
  core/              # 전역 Provider, 초기화, 전역 스타일 (FSD의 app 레이어)
  pages/             # 화면 하나 (ChatPage, HomePage)
  widgets/           # 화면의 큰 덩어리 (ChatRoom, PostFeed)
  features/          # 사용자 동작 하나, 동사-명사 (send-reply, subscribe-shelter)
  entities/          # 비즈니스 데이터, 명사 (user, shelter, animal, message)
  shared/            # 도메인을 모르는 공통 코드 (api, ui, lib, config, i18n)
```

FSD의 `app` 레이어 이름이 Expo Router의 `app/`과 겹쳐서 `src/core`로 바꿨다.

**레이어 규칙** — 의존 방향이 한쪽이어야 수정 영향 범위가 예측 가능해진다.

- import는 위에서 아래로만: `core → pages → widgets → features → entities → shared`
- 같은 레이어의 다른 슬라이스는 import 금지 (`features/send-reply` → `features/like-post` ✕). 둘이 필요하면 위 레이어에서 조합한다.
- 슬라이스 밖에서는 Public API(`index.ts`)로만 import: `@/entities/message` ○, `@/entities/message/ui/MessageBubble` ✕
- 슬라이스 안 세그먼트는 `ui` / `model` / `api` / `lib` / `config`만 쓴다.
- 라우트 파일은 page를 내보내기만 한다: `export { ChatPage as default } from '@/pages/chat';`

**어디에 둘지 판단 순서**: 도메인 지식이 없으면 `shared` → 데이터 하나와 그 표시면 `entities` → 사용자가 하는 동작이면 `features` → 여러 개를 묶은 UI 블록이면 `widgets` → 화면 하나면 `pages`.

슬라이스 예시:

```txt
entities/message/
  api/       # getMessages(), messageKeys (쿼리 키 팩토리)
  model/     # 타입, 훅, 스토어
  ui/        # MessageBubble.tsx
  index.ts   # Public API — 외부에 공개할 것만 export
```

## 2. 네이밍

| 대상               | 규칙                                  | 예시                             |
| ------------------ | ------------------------------------- | -------------------------------- |
| 컴포넌트 파일·이름 | PascalCase                            | `MessageBubble.tsx`              |
| 훅                 | `use` + camelCase                     | `useChatMessages.ts`             |
| 유틸·API 함수      | camelCase                             | `formatDate.ts`, `getMessages()` |
| 상수               | UPPER_SNAKE_CASE                      | `MAX_REPLY_LENGTH`               |
| 타입               | PascalCase, Props는 `컴포넌트명Props` | `MessageBubbleProps`             |
| boolean            | `is`/`has`/`can` 접두사               | `isLive`, `hasUnread`            |
| 이벤트             | 함수는 `handle`, props는 `on`         | `handlePress` / `onPress`        |
| Zustand 스토어     | `use` + 이름 + `Store`                | `useAuthStore`                   |
| FSD 슬라이스 폴더  | kebab-case, features는 동사-명사      | `send-reply`                     |

## 3. TypeScript

- `strict: true`, `any` 금지 — 불가피하면 `unknown`으로 받고 좁힌다.
- 객체 타입은 `type`으로 통일 (`interface` 쓰지 않음).
- `enum` 대신 문자열 유니온: `type LiveStatus = 'READY' | 'LIVE' | 'ENDED'`
- API 요청·응답 타입은 API명세서 필드명 그대로(camelCase).

## 4. 컴포넌트

```tsx
type MessageBubbleProps = {
  message: Message;
  onLongPress?: () => void;
};

export function MessageBubble({ message, onLongPress }: MessageBubbleProps) {
  return (
    <Pressable onLongPress={onLongPress} className="rounded-2xl bg-neutral-100 px-4 py-3">
      <Text className="text-base text-neutral-900">{message.text}</Text>
    </Pressable>
  );
}
```

- 함수 선언문 + named export. `export default`는 Expo Router 라우트 파일만.
- 한 파일에 컴포넌트 하나, 200줄이 넘으면 하위 컴포넌트나 훅으로 분리.

## 5. 스타일 (NativeWind)

- `className`으로만 작성. `StyleSheet`은 NativeWind로 안 되는 경우만.
- 색상·간격은 `tailwind.config.js`의 디자인 토큰 사용. 임의값(`bg-[#123456]`, `p-[13px]`) 지양 — 토큰이 없으면 임의값을 쓰지 말고 토큰 추가를 제안한다.
- 조건부 클래스는 `cn()` (`@/shared/lib`): `className={cn('px-3', isLive && 'bg-red-500')}`
- 애니메이션은 Tailwind가 아니라 Reanimated.

## 6. 상태 관리

| 종류         | 도구           | 예시                   |
| ------------ | -------------- | ---------------------- |
| 서버 데이터  | TanStack Query | 공고 목록, 후원 상태   |
| 앱 전역 상태 | Zustand        | 로그인 사용자, 앱 언어 |
| 화면 안 상태 | `useState`     | 입력값, 모달 열림      |

- 서버에서 받은 데이터를 Zustand에 복사하지 않는다 — 캐시가 두 군데가 되면 동기화 버그가 생긴다.
- Zustand 스토어는 관련 슬라이스의 `model/`에 둔다 (로그인 사용자 → `entities/user/model`).
- Query Key는 엔티티별 팩토리로 `entities/*/api/`에서 관리:

```ts
export const messageKeys = {
  all: ['message'] as const,
  list: (roomId: string) => [...messageKeys.all, 'list', roomId] as const,
};
```

## 7. API 호출

- 공통 axios 인스턴스 `apiClient`(`@/shared/api`) 하나만 쓴다. 토큰 첨부·재발급은 인터셉터에서.
- 조회는 `entities/*/api/`, 사용자 동작(mutation)은 `features/*/api/`. UI에서는 훅으로만 호출.
- 에러는 응답의 `code`로 분기한다. 서버 `message`를 그대로 화면에 띄우지 않는다.
- 소켓은 `getSocket()`(`@/shared/api`) — 로그인 후 명시적으로 `connect()`.

## 8. import 순서

React/React Native → 외부 라이브러리 → `@/` 절대 경로 → 상대 경로. ESLint `import/order`가 자동 정렬한다. `@/` = `src/`, `../../..` 같은 깊은 상대 경로 금지.

## 9. 저장소·환경 변수·기타

- 토큰 등 민감 정보는 `tokenStorage`(SecureStore), 설정·캐시는 `storage`(MMKV, Expo Go에서는 SQLite로 자동 대체) — 둘 다 `@/shared/lib`.
- 앱에서 쓰는 환경 변수는 `EXPO_PUBLIC_` 접두사, `.env`는 커밋하지 않고 `.env.example`에 키만. 비밀 키는 앱에 넣지 않는다.
- 사용자에게 보이는 문자열은 전부 i18n 키 (`t('chat.replyLimit')`) — `src/shared/i18n/locales/{ko,en}.json`에 둘 다 추가.
- 주석은 "무엇"이 아니라 "왜". `console.log` 커밋 금지(ESLint가 막음).
- Expo Go에 없는 네이티브 모듈을 추가해야 하면 작업 전에 사용자에게 알린다 (Dev Client 전환 필요).
- 패키지는 `npx expo install <pkg>`로 설치한다 — SDK 호환 버전을 맞춰준다.

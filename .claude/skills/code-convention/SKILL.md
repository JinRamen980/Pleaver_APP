---
name: code-convention
description: Code conventions for the Bogeulbogeul (Pleaver) app — FSD folder structure and layer rules, naming, TypeScript, components, NativeWind styling, state management (TanStack Query, Zustand), API calls, import order, i18n, env vars. ALWAYS read this skill before creating, changing, or reviewing screens, components, hooks, APIs, or stores in this repo, and when asked structural questions like "where should this go?" or "how should I name this?". Also use for refactors, feature additions, and review rework.
---

# Bogeulbogeul code conventions

Source: Notion "컨벤션 > Front-end", adapted to how this repo is actually set up. ESLint, Steiger, and Prettier check most of these rules, so always run the checks after writing code. Follow the rules the tools cannot check (layer placement, naming, state-management principles) yourself.

```bash
npm run lint && npm run lint:fsd && npm run typecheck
```

Code comments may be written in Korean (team language). Comments explain **why**, not what.

## 1. Folder structure (FSD)

```txt
app/                 # Expo Router routes — only re-export pages
src/
  core/              # global providers, init, global styles (FSD "app" layer)
  pages/             # one screen (ChatPage, HomePage)
  widgets/           # large screen blocks (ChatRoom, PostFeed)
  features/          # one user action, verb-noun (send-reply, subscribe-shelter)
  entities/          # business data, nouns (user, shelter, animal, message)
  shared/            # domain-agnostic code (api, ui, lib, config, i18n)
```

The FSD `app` layer is renamed to `src/core` because it collides with Expo Router's `app/`.

**Layer rules** — one-way dependencies keep the blast radius of a change predictable.

- Import only downward: `core → pages → widgets → features → entities → shared`
- No imports between slices of the same layer (`features/send-reply` → `features/like-post` ✕). Compose them in a higher layer instead.
- Outside a slice, import only through its public API (`index.ts`): `@/entities/message` ○, `@/entities/message/ui/MessageBubble` ✕
- Segments inside a slice: only `ui` / `model` / `api` / `lib` / `config`.
- Route files only re-export a page: `export { ChatPage as default } from '@/pages/chat';`

**Where does it go?** No domain knowledge → `shared`; one piece of data and its display → `entities`; something the user does → `features`; a UI block combining several → `widgets`; a whole screen → `pages`.

Slice example:

```txt
entities/message/
  api/       # getMessages(), messageKeys (query key factory)
  model/     # types, hooks, stores
  ui/        # MessageBubble.tsx
  index.ts   # public API — export only what others may use
```

## 2. Naming

| Target              | Rule                                     | Example                          |
| ------------------- | ---------------------------------------- | -------------------------------- |
| Component file/name | PascalCase                               | `MessageBubble.tsx`              |
| Hook                | `use` + camelCase                        | `useChatMessages.ts`             |
| Util / API function | camelCase                                | `formatDate.ts`, `getMessages()` |
| Constant            | UPPER_SNAKE_CASE                         | `MAX_REPLY_LENGTH`               |
| Type                | PascalCase, props are `<Component>Props` | `MessageBubbleProps`             |
| boolean             | `is`/`has`/`can` prefix                  | `isLive`, `hasUnread`            |
| Events              | handlers `handle*`, props `on*`          | `handlePress` / `onPress`        |
| Zustand store       | `use` + name + `Store`                   | `useAuthStore`                   |
| FSD slice folder    | kebab-case, features are verb-noun       | `send-reply`                     |

## 3. TypeScript

- `strict: true`, no `any` — if unavoidable, take `unknown` and narrow.
- Use `type` for object types (no `interface`).
- String unions instead of `enum`: `type LiveStatus = 'READY' | 'LIVE' | 'ENDED'`
- API request/response types use the API spec field names as-is (camelCase).

## 4. Components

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

- Function declarations + named exports. `export default` only in Expo Router route files.
- One component per file; split into subcomponents or hooks past ~200 lines.

## 5. Styling (NativeWind)

- Style with `className` only. Use `StyleSheet` only where NativeWind can't.
- Use design tokens from `tailwind.config.js` for colors and spacing. Avoid arbitrary values (`bg-[#123456]`, `p-[13px]`) — if a token is missing, propose adding one instead.
- Conditional classes with `cn()` (`@/shared/lib`): `className={cn('px-3', isLive && 'bg-red-500')}`
- Animations use Reanimated, not Tailwind.

## 6. State management

| Kind               | Tool           | Example                            |
| ------------------ | -------------- | ---------------------------------- |
| Server data        | TanStack Query | adoption posts, sponsorship status |
| App-global state   | Zustand        | logged-in user, app language       |
| Screen-local state | `useState`     | input values, modal open           |

- Don't copy server data into Zustand — two caches cause sync bugs.
- Put Zustand stores in the related slice's `model/` (logged-in user → `entities/user/model`).
- Manage query keys with per-entity factories in `entities/*/api/`:

```ts
export const messageKeys = {
  all: ['message'] as const,
  list: (roomId: string) => [...messageKeys.all, 'list', roomId] as const,
};
```

## 7. API calls

- Use only the shared axios instance `apiClient` (`@/shared/api`). Token attach/refresh lives in interceptors.
- Queries go in `entities/*/api/`, user actions (mutations) in `features/*/api/`. UI calls them only through hooks.
- Branch on the response `code`. Never show the server `message` to users directly.
- Sockets via `getSocket()` (`@/shared/api`) — call `connect()` explicitly after login.

## 8. Import order

React/React Native → external libraries → `@/` absolute → relative. ESLint `import/order` sorts automatically. `@/` = `src/`; no deep relative paths like `../../..`.

## 9. Storage, env vars, misc

- Sensitive values (tokens) go in `tokenStorage` (SecureStore); settings/cache in `storage` (MMKV, auto-replaced by SQLite in Expo Go) — both from `@/shared/lib`.
- App env vars use the `EXPO_PUBLIC_` prefix. Never commit `.env`; list keys only in `.env.example`. No secret keys in the app.
- All user-visible strings are i18n keys (`t('chat.replyLimit')`) — add to both `src/shared/i18n/locales/{ko,en}.json`.
- No `console.log` in commits (ESLint blocks it).
- If a native module not bundled in Expo Go is needed, tell the user before starting (requires switching to Dev Client).
- Install packages with `npx expo install <pkg>` — it picks SDK-compatible versions.

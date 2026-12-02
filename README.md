# 🫧 보글보글 (Pleaver App)

보호소의 동물들이 후원자에게 직접 근황을 보내는 유기동물 보호소 후원 플랫폼 — 모바일 앱

## 기술 스택

| 분류              | 기술                                         |
| ----------------- | -------------------------------------------- |
| 프레임워크        | React Native + Expo (Dev Client), TypeScript |
| 라우팅            | Expo Router                                  |
| 폴더 구조         | FSD (Feature-Sliced Design)                  |
| 스타일            | Tailwind CSS (NativeWind v4)                 |
| 서버 상태         | TanStack Query                               |
| 클라이언트 상태   | Zustand                                      |
| 실시간            | socket.io-client                             |
| 리스트·애니메이션 | FlashList, Reanimated                        |
| 저장소            | expo-secure-store(토큰), MMKV(설정·캐시)     |
| 다국어            | i18next                                      |
| 결제              | react-native-iap 또는 RevenueCat (미정)      |

## 시작하기

```bash
npm install
cp .env.example .env
npm start   # Expo Go로 실행 (QR 코드 스캔)
```

> 실제 기기에서 로컬 서버에 붙으려면 `.env`의 `EXPO_PUBLIC_API_URL`을 PC의 IP로 바꿔주세요.

### Expo Go vs Dev Client

- 지금은 **Expo Go**로 개발합니다. Expo Go에 없는 MMKV는 Expo Go에서만 `expo-sqlite/kv-store`로 자동 대체됩니다 (`src/shared/lib/storage.ts`).
- 인앱결제·라이브 송출처럼 Expo Go에 없는 네이티브 모듈을 추가하면 **Dev Client**로 전환합니다: `npm run build:android` 로 한 번 빌드한 뒤 `npm run start:dev-client`.

## 스크립트

| 명령                      | 설명                    |
| ------------------------- | ----------------------- |
| `npm start`               | Dev Client용 개발 서버  |
| `npm run android` / `ios` | 네이티브 빌드 후 실행   |
| `npm run lint`            | ESLint                  |
| `npm run lint:fsd`        | Steiger로 FSD 규칙 검사 |
| `npm run typecheck`       | 타입 검사               |
| `npm run format`          | Prettier 포맷           |

커밋 시 husky + lint-staged가 변경 파일을 자동 린트·포맷합니다.

## 폴더 구조 (FSD)

```txt
app/            # Expo Router 라우트 (pages를 내보내기만)
src/
  core/         # 전역 Provider, 초기화, 전역 스타일 (FSD app 레이어)
  pages/        # 화면 단위 조립
  widgets/      # 여러 features·entities를 묶은 큰 UI 블록
  features/     # 사용자 행동 단위 (동사-명사)
  entities/     # 비즈니스 데이터 단위 (명사)
  shared/       # 도메인과 무관한 공통 코드 (api, ui, lib, config, i18n)
```

- import는 위 → 아래 레이어로만: `core → pages → widgets → features → entities → shared`
- 같은 레이어의 다른 슬라이스 import 금지
- 슬라이스 밖에서는 `index.ts`(Public API)로만 import
- 경로 별칭 `@/` = `src/`

## Git 컨벤션

- 브랜치: `main`(배포), `develop`(개발 통합), `feature/{ID}-{설명}`, `fix/{ID}-{설명}`, `refactor/{설명}`, `chore/{설명}`, `hotfix/{설명}`
- `develop`에서 분기 → `develop`으로 PR (Squash merge)
- 커밋: `타입: 무엇을 했는지` (feat, fix, design, refactor, test, docs, chore)

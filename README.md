# 지금여기

안내 없이, 스스로 머무는 시간을 위한 조용한 명상 타이머입니다. 시간을 고르고, 앉아 있고, 끝난 뒤 한 줄을 남깁니다.

## 로컬 실행

```bash
npm install
cp .env.example .env.local
npm run dev
```

`NEXT_PUBLIC_SUPABASE_URL`과 `NEXT_PUBLIC_SUPABASE_ANON_KEY`가 비어 있으면 **데모 모드**로 켜집니다. Google 로그인 없이 화면을 볼 수 있고, 기록은 이 브라우저에만 저장됩니다.

## 환경 변수

| 이름 | 설명 |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase 프로젝트 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon public 키 |

anon 키는 브라우저에 공개되는 키입니다. 다른 사람의 기록은 Row Level Security가 막습니다. `service_role` 키는 앱에 넣지 않습니다.

## Supabase

1. [Supabase](https://supabase.com)에서 프로젝트를 만듭니다.
2. SQL Editor에 `supabase/migrations/20251213000000_sessions.sql` 전체를 붙여 넣고 실행합니다.
3. Authentication → Providers → Google을 켭니다.

## Google 로그인

앱은 Google 소셜 로그인만 사용합니다. 이메일/비밀번호, 매직 링크, 익명 로그인은 없습니다.

1. [Google Cloud Console](https://console.cloud.google.com/)에서 OAuth 동의 화면을 만듭니다. 테스트 모드라면 본인 Google 계정을 테스트 사용자로 추가합니다.
2. 사용자 인증 정보 → OAuth 클라이언트 ID → **웹 애플리케이션**을 만듭니다.
3. 승인된 자바스크립트 원본
   - `http://localhost:3000`
   - `https://<배포 도메인>`
4. 승인된 리디렉션 URI (Supabase 콜백입니다. 앱 주소가 아닙니다.)
   - `https://<project-ref>.supabase.co/auth/v1/callback`
5. 클라이언트 ID와 보안 비밀을 Supabase Google 제공자에 붙여 넣습니다.
6. Supabase Authentication → URL Configuration
   - Site URL: `https://<배포 도메인>` (로컬만 쓸 때는 `http://localhost:3000`)
   - Redirect URLs:
     - `http://localhost:3000/auth/callback`
     - `https://<배포 도메인>/auth/callback`

로그인이 끝나면 앱의 `/auth/callback`에서 세션을 교환하고 홈으로 돌아옵니다.

## Vercel

1. 이 저장소를 Vercel에 연결합니다. Framework는 Next.js로 인식됩니다.
2. Production 환경 변수에 위의 두 값을 넣습니다.
3. 배포 후 나온 도메인을 Google 자바스크립트 원본과 Supabase Redirect URLs에 추가합니다.

## 쓰는 법

1. Google로 로그인합니다. 키가 없으면 데모로 둘러봅니다.
2. 5·10·15·20분, 또는 1–180분 직접 입력을 고르고 시작합니다.
3. 지원되는 브라우저에서는 화면이 꺼지지 않도록 Wake Lock을 요청합니다. 남은 시간은 시작 시각과 지금 시각으로 계산해서, 화면이 잠겨도 타이머가 멈추지 않습니다.
4. 잠시 멈추기와 종료가 있습니다. 10초 미만으로 나가면 기록에 남지 않습니다.
5. 시간이 다 되면 싱잉볼 소리가 납니다. 소리 아이콘으로 끌 수 있고, 선택은 이 기기에 기억됩니다.
6. 오늘 감사한 것, 또는 나를 칭찬할 것 한 줄을 남기면 날짜, 시간, 한 줄이 기록됩니다.

홈 화면 추가는 모바일 브라우저의 설치/공유 메뉴에서 합니다. iPhone은 공유 → 홈 화면에 추가입니다.

## 스크립트

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript |
| `npm test` | 타이머·연속 기록 계산 |
| `npm run build` | 프로덕션 빌드 |

# 로지스 멤버십

추천 파트너 회원·매출·추천 수수료 관리 시스템입니다.

- **화면**: GitHub Pages (이 저장소의 `main` 브랜치에 올리면 자동 배포)
- **서버·데이터**: Supabase (프로젝트 `logis-membership`, 도쿄)
  - 서버 API: Edge Function `api` (`supabase/functions/api`)
  - 데이터베이스 구조: `supabase/migrations`
- **로그인**: 회원·관리자 모두 아이디/비밀번호 (이메일 인증 없음)

## 처음 한 번: 관리자 계정 만들기

1. Supabase 대시보드 → 프로젝트 `logis-membership` → **Edge Functions → Secrets**
2. `SETUP_CODE` 이름으로 아무도 모르는 긴 문구를 저장
3. 배포된 사이트의 `#/setup` 화면에서 그 문구 + 관리자 아이디/비밀번호 입력
4. 관리자 계정이 생기면 `#/setup` 화면은 더 이상 쓸 수 없습니다

## 주소

- 회원가입: `https://<계정>.github.io/<저장소>/#/register`
- 추천 링크: `https://<계정>.github.io/<저장소>/#/register?ref=추천코드`
- 로그인(회원·관리자 공통): `.../#/login`

## 개발

```bash
npm install
npm run dev     # .env.production 의 VITE_API_URL 로 Supabase API를 부릅니다
npm run build
```

서버 API 테스트(로컬 Postgres 필요):

```bash
cd supabase/functions/api
TEST_DB_URL=postgres://... SETUP_CODE=test deno test -A --node-modules-dir=none test/e2e.test.js
```

## 설정 값

| 위치 | 이름 | 설명 |
|---|---|---|
| `.env.production` | `VITE_API_URL` | Supabase Edge Function 주소 (공개 값) |
| Supabase Secrets | `SETUP_CODE` | 첫 관리자 계정 생성용 코드 |
| Supabase Secrets | `ALLOWED_ORIGINS` | (선택) API를 부를 수 있는 사이트 주소, 쉼표로 구분 |

# 로지스 멤버십

APR GLOBAL 회원·매출·추천 수당·배당금·출금 관리 시스템입니다.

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
- 추천 링크: `https://<계정>.github.io/<저장소>/#/register?ref=추천인아이디` (추천인은 회원 아이디로만 받습니다)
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
TEST_DB_URL=postgres://... SETUP_CODE=test deno test -A --node-modules-dir=none test/
```

## 설정 값

| 위치 | 이름 | 설명 |
|---|---|---|
| `.env.production` | `VITE_API_URL` | Supabase Edge Function 주소 (공개 값) |
| Supabase Secrets | `SETUP_CODE` | 첫 관리자 계정 생성용 코드 |
| Supabase Secrets | `ALLOWED_ORIGINS` | (선택) API를 부를 수 있는 사이트 주소, 쉼표로 구분 |

## v2 (Base44 버전 기능 반영)

- 추천 수당: 매출 0.8% 기준액 × 대수별 요율, 1~20대. 승인 대기·이용 정지 회원은 건너뛰고 위의 활동 회원이 그 대수를 받음(압축). 발생한 날 밤 12시에 지급 완료. 지급 대기는 관리자만 봄
- 배당금: 매출 금액 × 일 배당률(기본 0.8%)을 매출 당일부터 매일 밤 12시 지급, 매출 금액의 300%에서 멈춤. 배당률은 설정에서 바꾸면 그날부터 모든 매출에 적용
- 출금: 출금 가능 = 지급 완료 수당 + 지급된 배당금 − (출금 대기 + 완료). 관리자는 대기 건만 완료·거절·취소
- 관리자 수동 수당 지급·취소, 패키지 주문 취소, 입금처 안내, 엑셀 다운로드(회원·주문·출금·수당)
- 계보도: 회원은 본인 아래 전체, 관리자는 전체 + 아이디 검색, 확대·축소
- 부관리자 `apradm`: 관리자 화면 전체 사용, 관리자 비밀번호·부관리자 계정 관리는 불가. 비밀번호는 최고관리자가 **설정 → 부관리자 계정**에서 설정(그 전에는 로그인 불가)

배포 순서: ① `supabase/migrations/20261229000000_v2_dividend_withdraw_staff.sql` 적용 → ② Edge Function `api` 배포 → ③ `main`에 병합(GitHub Pages 자동 배포)

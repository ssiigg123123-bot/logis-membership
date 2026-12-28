-- v2: 출금, 자정 정산·수동 지급, 주문 취소, 부관리자(staff), 배당 설정
-- (배당금은 매출 기록으로 계산하므로 따로 저장하지 않습니다.)

-- 출금 신청
create table if not exists public.withdrawals (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  partner_id text not null,
  partner_name text not null default '',
  login_id text not null default '',
  amount double precision not null,
  bank_account text not null default '',
  status text not null default 'pending' check (status in ('pending','completed','rejected','cancelled')),
  processed_date text not null default '',
  processed_by text not null default '',
  memo text not null default ''
);
create index if not exists withdrawals_partner_idx on public.withdrawals (partner_id);
create index if not exists withdrawals_status_idx on public.withdrawals (status);
alter table public.withdrawals enable row level security;
revoke all on public.withdrawals from anon, authenticated;

-- 수당: 수동 지급(kind=manual)과 취소(status=cancelled)
alter table public.referral_fees add column if not exists kind text not null default 'referral';
alter table public.referral_fees add column if not exists memo text not null default '';
alter table public.referral_fees add column if not exists granted_by text not null default '';
alter table public.referral_fees alter column revenue_id set default '';
alter table public.referral_fees drop constraint if exists referral_fees_status_check;
alter table public.referral_fees add constraint referral_fees_status_check check (status in ('pending','paid','cancelled'));

-- 패키지 주문 취소
alter table public.package_orders drop constraint if exists package_orders_status_check;
alter table public.package_orders add constraint package_orders_status_check check (status in ('pending','confirmed','cancelled'));

-- 부관리자 계정(staff)
alter table public.member_accounts drop constraint if exists member_accounts_role_check;
alter table public.member_accounts add constraint member_accounts_role_check check (role in ('member','admin','staff'));

-- 부관리자 apradm: 비밀번호는 최고관리자가 설정 화면에서 직접 넣습니다 (그 전에는 로그인 불가).
insert into public.member_accounts (login_id, password_hash, role, partner_id)
values ('apradm', 'unset', 'staff', '')
on conflict (login_id) do nothing;

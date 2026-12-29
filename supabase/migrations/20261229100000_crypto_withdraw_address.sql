-- 출금 계좌 → 출금 주소. bank_account 열은 USDT(TRC-20) 주소로 그대로 쓰고, BNB(BEP-20) 주소를 따로 둡니다.
alter table public.partners add column if not exists bnb_address text not null default '';
alter table public.partners add column if not exists bnb_address_pending text not null default '';
alter table public.partners add column if not exists bnb_address_requested_at text not null default '';

-- 출금 신청: 어떤 코인으로 받을지 (예전 신청은 USDT로 봅니다)
alter table public.withdrawals add column if not exists coin text not null default 'USDT';
alter table public.withdrawals drop constraint if exists withdrawals_coin_check;
alter table public.withdrawals add constraint withdrawals_coin_check check (coin in ('USDT','BNB'));

-- 주소 변경 기록: 어떤 코인 주소인지
alter table public.bank_account_logs add column if not exists coin text not null default 'USDT';

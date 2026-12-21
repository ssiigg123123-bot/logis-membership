-- 로지스 멤버십: 모든 데이터는 서버 API(Edge Function, service role)로만 읽고 씁니다.
-- 브라우저에서 직접 접근하지 못하도록 RLS를 켜고 정책은 두지 않습니다.

create table public.partners (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  user_id text not null default '',
  user_email text not null default '',
  login_id text not null default '',
  name text not null,
  phone text not null default '',
  telegram_id text not null default '',
  bank_account text not null default '',
  bank_account_pending text not null default '',
  bank_account_requested_at text not null default '',
  referral_code text not null default '',
  referrer_id text not null default '',
  referrer_name text not null default '',
  referrer_code text not null default '',
  created_by_admin boolean not null default false,
  status text not null default 'pending' check (status in ('pending','active','suspended')),
  memo text not null default ''
);
create index partners_referral_code_idx on public.partners (referral_code);
create index partners_referrer_id_idx on public.partners (referrer_id);
create index partners_status_idx on public.partners (status);
create index partners_login_id_idx on public.partners (login_id);

create table public.revenues (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  partner_id text not null,
  partner_user_id text not null default '',
  partner_name text not null default '',
  revenue_date text not null,
  amount double precision not null,
  description text not null default ''
);
create index revenues_partner_idx on public.revenues (partner_id);
create index revenues_date_idx on public.revenues (revenue_date);

create table public.referral_fees (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  beneficiary_partner_id text not null,
  beneficiary_user_id text not null default '',
  beneficiary_name text not null default '',
  source_partner_id text not null default '',
  source_name text not null default '',
  revenue_id text not null,
  revenue_date text not null default '',
  revenue_amount double precision not null default 0,
  level integer not null default 1,
  rate double precision not null default 0,
  amount double precision not null,
  status text not null default 'pending' check (status in ('pending','paid')),
  paid_date text not null default ''
);
create index referral_fees_beneficiary_idx on public.referral_fees (beneficiary_partner_id);
create index referral_fees_revenue_idx on public.referral_fees (revenue_id);
create index referral_fees_status_idx on public.referral_fees (status);

create table public.notices (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  title text not null,
  content text not null
);

create table public.app_settings (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  key text not null,
  value text not null
);
create unique index app_settings_key_idx on public.app_settings (key);

create table public.member_accounts (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  login_id text not null,
  password_hash text not null,
  role text not null default 'member' check (role in ('member','admin')),
  partner_id text not null default '',
  failed_count integer not null default 0,
  locked_until text not null default '',
  last_login_at text not null default ''
);
create unique index member_accounts_login_id_idx on public.member_accounts (login_id);
create index member_accounts_partner_idx on public.member_accounts (partner_id);

create table public.member_sessions (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  token_hash text not null,
  account_id text not null,
  partner_id text not null default '',
  expires_at text not null
);
create unique index member_sessions_token_idx on public.member_sessions (token_hash);
create index member_sessions_account_idx on public.member_sessions (account_id);

create table public.bank_account_logs (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  partner_id text not null,
  partner_name text not null default '',
  old_value text not null default '',
  new_value text not null default '',
  action text not null check (action in ('set_by_member','requested','approved','rejected','admin_changed')),
  actor text not null default ''
);
create index bank_account_logs_partner_idx on public.bank_account_logs (partner_id);

do $$
declare t text;
begin
  foreach t in array array['partners','revenues','referral_fees','notices','app_settings','member_accounts','member_sessions','bank_account_logs']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

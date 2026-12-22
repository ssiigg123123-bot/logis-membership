-- 패키지(관리자 등록)와 회원의 패키지 구매 신청
create table public.packages (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  name text not null,
  price double precision not null,
  description text not null default ''
);
create index packages_price_idx on public.packages (price);

create table public.package_orders (
  id text primary key default gen_random_uuid()::text,
  created_date timestamptz not null default now(),
  updated_date timestamptz not null default now(),
  package_id text not null,
  package_name text not null default '',
  price double precision not null default 0,
  partner_id text not null,
  partner_user_id text not null default '',
  partner_name text not null default '',
  login_id text not null default '',
  status text not null default 'pending' check (status in ('pending','confirmed'))
);
create index package_orders_partner_idx on public.package_orders (partner_id);

alter table public.packages enable row level security;
alter table public.package_orders enable row level security;
revoke all on public.packages from anon, authenticated;
revoke all on public.package_orders from anon, authenticated;

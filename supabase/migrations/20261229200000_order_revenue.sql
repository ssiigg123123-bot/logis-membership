-- 패키지 주문을 처리 완료하면 매출을 자동 등록합니다. 어떤 매출로 등록됐는지 남깁니다.
alter table public.package_orders add column if not exists revenue_id text not null default '';

import { Link } from "@tanstack/react-router";
import {
  BadgeCheck,
  Banknote,
  Clock,
  CreditCard,
  Landmark,
  Package,
  Receipt,
  ShoppingCart,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
  Network,
} from "lucide-react";
import { formatDate, formatWon } from "@/lib/format";
import { cn } from "@/lib/utils";

const TONES = {
  green: "bg-lime-400/10 text-lime-300",
  amber: "bg-amber-400/10 text-amber-300",
  blue: "bg-cyan-400/10 text-cyan-300",
  violet: "bg-violet-400/10 text-violet-300",
  rose: "bg-rose-400/10 text-rose-300",
};

function SectionTitle({ children }) {
  return (
    <div className="flex items-center gap-3">
      <span className="h-px flex-1 bg-border" />
      <h2 className="text-sm font-semibold text-muted-foreground">{children}</h2>
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

function StatTile({ icon: Icon, label, value, note, tone = "green", alert = false }) {
  return (
    <div className={cn("rounded-xl border bg-card px-4 py-3 shadow-sm", alert ? "border-amber-400/50" : "border-border")}>
      <div className="flex items-center gap-2">
        <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-md", TONES[tone])}>
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <p className="truncate text-sm font-medium text-foreground">{label}</p>
      </div>
      <p className="mt-2 font-mono text-base font-semibold tabular-nums text-foreground">{value}</p>
      {note ? <p className="mt-0.5 truncate text-xs text-muted-foreground">{note}</p> : null}
    </div>
  );
}

const SHORTCUTS = [
  { to: "/admin/partners", label: "회원 관리", icon: Users },
  { to: "/admin/revenue", label: "매출 관리", icon: TrendingUp },
  { to: "/admin/fees", label: "수당 관리", icon: Wallet },
  { to: "/admin/withdrawals", label: "출금 관리", icon: Banknote },
  { to: "/admin/genealogy", label: "계보도", icon: Network },
  { to: "/admin/packages", label: "패키지 · 구매 관리", icon: ShoppingCart },
];

export default function AdminDashboard({ data }) {
  const { total, day, depthCounts, today } = data;
  const num = (n) => `${(Number(n) || 0).toLocaleString("ko-KR")}`;

  const totalTiles = [
    { icon: Users, label: "총 회원", value: `${num(total.partners)}명`, note: `활동 ${num(total.active)} · 대기 ${num(total.pending)} · 정지 ${num(total.suspended)}`, tone: "green" },
    { icon: Clock, label: "승인 대기", value: `${num(total.pending)}명`, note: total.pending > 0 ? "승인 처리가 필요합니다" : "대기 중인 신청 없음", tone: "amber", alert: total.pending > 0 },
    { icon: TrendingUp, label: "누적 매출", value: formatWon(total.revenueTotal), note: `${num(total.revenueCount)}건`, tone: "blue" },
    { icon: Receipt, label: "총 추천수당", value: formatWon(total.feeTotal), note: "매출 0.8% 기준액에서 발생", tone: "violet" },
    { icon: BadgeCheck, label: "추천수당 지급 완료", value: formatWon(total.feePaid), tone: "green" },
    { icon: Banknote, label: "추천수당 지급 대기", value: formatWon(total.feePending), tone: "amber", alert: total.feePending > 0 },
    { icon: ShoppingCart, label: "총 구매 신청 금액", value: formatWon(total.orderTotal), note: `접수 ${num(total.orderPending)} · 처리 완료 ${num(total.orderConfirmed)}`, tone: "blue" },
    { icon: CreditCard, label: "구매 신청 처리 대기", value: `${num(total.orderPending)}건`, tone: "rose", alert: total.orderPending > 0 },
    { icon: Landmark, label: "출금 주소 변경 승인 대기", value: `${num(total.bankPending)}건`, tone: "rose", alert: total.bankPending > 0 },
    { icon: Package, label: "등록 패키지", value: `${num(total.packageCount)}개`, tone: "violet" },
    { icon: Wallet, label: "배당금 지급 완료", value: formatWon(total.dividendPaid), note: "매출 × 일 배당률, 300% 한도", tone: "green" },
    { icon: Clock, label: "오늘 밤 지급 예정 배당금", value: formatWon(total.dividendPending), tone: "blue" },
    { icon: Banknote, label: "출금 신청 대기", value: `${num(total.withdrawalPending)}건`, note: formatWon(total.withdrawalPendingAmount), tone: "rose", alert: total.withdrawalPending > 0 },
    { icon: BadgeCheck, label: "출금 완료 합계", value: formatWon(total.withdrawalDone), tone: "green" },
  ];

  const dayTiles = [
    { icon: UserPlus, label: "당일 신규 가입", value: `${num(day.newPartners)}명`, tone: "green" },
    { icon: TrendingUp, label: "당일 매출", value: formatWon(day.revenue), note: `${num(day.revenueCount)}건`, tone: "blue" },
    { icon: Receipt, label: "당일 추천수당 발생", value: formatWon(day.fee), tone: "violet" },
    { icon: Wallet, label: "당일 배당금 지급", value: formatWon(day.dividendPaid), note: "오늘 0시 지급분", tone: "green" },
    { icon: BadgeCheck, label: "당일 추천수당 지급", value: formatWon(day.feePaid), tone: "green" },
    { icon: ShoppingCart, label: "당일 구매 신청", value: formatWon(day.orderTotal), note: `${num(day.orderCount)}건`, tone: "amber" },
  ];

  return (
    <div className="space-y-5">
      <SectionTitle>총합 현황</SectionTitle>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {totalTiles.map((tile) => (
          <StatTile key={tile.label} {...tile} />
        ))}
      </div>

      <SectionTitle>당일 현황 · {formatDate(today)}</SectionTitle>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {dayTiles.map((tile) => (
          <StatTile key={tile.label} {...tile} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Network className="h-4 w-4 text-amber-500" aria-hidden="true" />
            추천 단계별 인원
          </h3>
          <ul className="mt-3 space-y-1.5">
            {depthCounts.map((row) => (
              <li key={row.label} className="flex items-center justify-between rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm">
                <span className="text-foreground">{row.label}</span>
                <span className="font-mono font-semibold tabular-nums text-lime">{num(row.count)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid grid-cols-2 gap-3 self-start">
          {SHORTCUTS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="flex min-h-28 flex-col items-center justify-center gap-2 rounded-xl border border-border bg-card p-4 text-sm font-semibold text-foreground shadow-sm transition-colors hover:border-primary/40 hover:bg-accent"
              >
                <Icon className="h-5 w-5 text-lime" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </section>
      </div>
    </div>
  );
}

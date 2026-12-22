import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, BellOff, ChevronDown, LayoutDashboard, LogOut, Megaphone, ShoppingCart, Users, Wallet } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { formatWon } from "@/lib/format";
import { cn } from "@/lib/utils";

const MENU = [
  { key: "dashboard", label: "대시보드", icon: LayoutDashboard, to: "/admin", exact: true },
  {
    key: "members",
    label: "회원관리",
    icon: Users,
    children: [{ label: "파트너 목록 · 승인", to: "/admin/partners" }],
  },
  {
    key: "sales",
    label: "매출·구매관리",
    icon: ShoppingCart,
    children: [
      { label: "매출 관리", to: "/admin/revenue" },
      { label: "패키지 · 구매 신청", to: "/admin/packages", badge: "orders" },
    ],
  },
  {
    key: "fees",
    label: "수당관리",
    icon: Wallet,
    children: [{ label: "추천 수수료 지급 · 요율", to: "/admin/fees" }],
  },
  { key: "notices", label: "공지사항", icon: Megaphone, to: "/admin/notices" },
];

function isActive(pathname, to, exact) {
  return exact ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);
}

export default function AdminSidebar({ stats, alerts }) {
  const orderPending = alerts?.pendingCount ?? 0;
  const { logout } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname }).replace(/\/+$/, "") || "/";
  // 넓은 화면에서는 하위 메뉴를 펼쳐 두고, 휴대폰에서는 현재 보고 있는 메뉴만 펼칩니다.
  const [open, setOpen] = useState(() => {
    const wide = typeof window !== "undefined" && window.matchMedia?.("(min-width: 1024px)").matches;
    return Object.fromEntries(
      MENU.filter((m) => m.children).map((m) => [m.key, Boolean(wide) || m.children.some((c) => isActive(pathname, c.to))]),
    );
  });

  const summary = [
    { label: "총회원", value: `${(stats?.totalPartners ?? 0).toLocaleString("ko-KR")} (${(stats?.pending ?? 0).toLocaleString("ko-KR")})` },
    { label: "활동 중", value: (stats?.active ?? 0).toLocaleString("ko-KR") },
    { label: "승인 대기", value: (stats?.pending ?? 0).toLocaleString("ko-KR"), alert: (stats?.pending ?? 0) > 0 },
    { label: "이용 정지", value: (stats?.suspended ?? 0).toLocaleString("ko-KR") },
    { label: "구매 신청 대기", value: `${orderPending.toLocaleString("ko-KR")}건`, alert: orderPending > 0 },
    { label: "지급 대기 수당", value: formatWon(stats?.feePending ?? 0), alert: (stats?.feePending ?? 0) > 0 },
  ];

  const itemClass = (active) =>
    cn(
      "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors",
      active ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
    );

  return (
    <aside className="w-full shrink-0 lg:sticky lg:top-20 lg:w-56">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 shadow-sm">
        <dl className="space-y-1 rounded-lg border border-emerald-100 bg-emerald-50/60 px-3 py-2.5 text-xs">
          {summary.map((row) => (
            <div key={row.label} className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd className={cn("font-mono font-semibold tabular-nums", row.alert ? "text-amber-700" : "text-foreground")}>{row.value}</dd>
            </div>
          ))}
        </dl>

        <nav className="space-y-0.5" aria-label="관리자 메뉴">
          {MENU.map((item) => {
            const Icon = item.icon;
            if (!item.children) {
              return (
                <Link key={item.key} to={item.to} className={itemClass(isActive(pathname, item.to, item.exact))}>
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            }
            const groupActive = item.children.some((child) => isActive(pathname, child.to));
            const expanded = open[item.key];
            return (
              <div key={item.key}>
                <button
                  type="button"
                  onClick={() => setOpen((prev) => ({ ...prev, [item.key]: !prev[item.key] }))}
                  className={itemClass(groupActive && !expanded)}
                  aria-expanded={expanded}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{item.label}</span>
                  {!expanded && item.children.some((c) => c.badge === "orders") && orderPending > 0 ? (
                    <span className="min-w-5 rounded-full bg-rose-500 px-1.5 text-center text-[11px] font-bold leading-5 text-white">{orderPending}</span>
                  ) : null}
                  <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform", expanded ? "" : "-rotate-90")} aria-hidden="true" />
                </button>
                {expanded ? (
                  <div className="mt-0.5 space-y-0.5 pl-6">
                    {item.children.map((child) => (
                      <Link key={child.to} to={child.to} className={cn(itemClass(isActive(pathname, child.to)), "py-1.5 text-[13px]")}>
                        <span className="flex-1">{child.label}</span>
                        {child.badge === "orders" && orderPending > 0 ? (
                          <span className="min-w-5 rounded-full bg-rose-500 px-1.5 text-center text-[11px] font-bold leading-5 text-white">
                            {orderPending}
                          </span>
                        ) : null}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
          {alerts ? (
            <button type="button" onClick={alerts.toggleSound} className={itemClass(false)} aria-pressed={alerts.soundOn}>
              {alerts.soundOn ? <Bell className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" /> : <BellOff className="h-4 w-4 shrink-0" aria-hidden="true" />}
              <span className="flex-1">구매 신청 알림 소리</span>
              <span className={cn("text-xs font-semibold", alerts.soundOn ? "text-emerald-600" : "text-muted-foreground")}>{alerts.soundOn ? "켜짐" : "꺼짐"}</span>
            </button>
          ) : null}
          <button type="button" onClick={() => logout()} className={itemClass(false)}>
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            로그아웃
          </button>
        </nav>
      </div>
    </aside>
  );
}

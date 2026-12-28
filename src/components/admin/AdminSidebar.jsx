import { Link, useRouterState } from "@tanstack/react-router";
import { Bell, BellOff, LogOut } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";
import { ADMIN_MENU, isMenuActive } from "./adminMenu";

function Count({ n }) {
  if (!n) return null;
  return <span className="min-w-5 rounded-full bg-rose-500 px-1.5 text-center text-[11px] font-bold leading-5 text-white">{n}</span>;
}

// 넓은 화면의 왼쪽 메뉴. 휴대폰에서는 AppShell 아래 메뉴를 씁니다.
export default function AdminSidebar({ stats, alerts }) {
  const { logout } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname }).replace(/\/+$/, "") || "/";
  const counts = { orders: alerts?.pendingCount ?? 0, withdrawals: stats?.withdrawalPending ?? 0 };

  const itemClass = (active) =>
    cn(
      "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors",
      active ? "bg-accent text-lime" : "text-muted-foreground hover:bg-white/5 hover:text-foreground",
    );

  return (
    <aside className="hidden w-52 shrink-0 lg:sticky lg:top-20 lg:block">
      <nav className="space-y-0.5 rounded-2xl border border-border bg-card p-2.5" aria-label="관리자 메뉴">
        {ADMIN_MENU.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.key} to={item.to} className={itemClass(isMenuActive(pathname, item.to, item.exact))}>
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="flex-1">{item.label}</span>
              <Count n={item.badge ? counts[item.badge] : 0} />
            </Link>
          );
        })}
        {alerts ? (
          <button type="button" onClick={alerts.toggleSound} className={itemClass(false)} aria-pressed={alerts.soundOn}>
            {alerts.soundOn ? <Bell className="h-4 w-4 shrink-0 text-lime" aria-hidden="true" /> : <BellOff className="h-4 w-4 shrink-0" aria-hidden="true" />}
            <span className="flex-1">구매 알림 소리</span>
            <span className={cn("text-xs font-semibold", alerts.soundOn ? "text-lime" : "text-muted-foreground")}>{alerts.soundOn ? "켜짐" : "꺼짐"}</span>
          </button>
        ) : null}
        <button type="button" onClick={() => logout()} className={itemClass(false)}>
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          로그아웃
        </button>
      </nav>
    </aside>
  );
}

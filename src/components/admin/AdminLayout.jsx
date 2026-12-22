import { Link, useRouterState } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import AdminStatCards from "./AdminStatCards";
import PasswordChangeDialog from "./PasswordChangeDialog";

const TABS = [
  { to: "/admin", label: "대시보드", exact: true },
  { to: "/admin/partners", label: "파트너 관리" },
  { to: "/admin/revenue", label: "매출" },
  { to: "/admin/fees", label: "추천 수수료" },
  { to: "/admin/packages", label: "패키지" },
  { to: "/admin/notices", label: "공지사항" },
];

export default function AdminLayout({ stats, user, children }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname }).replace(/\/+$/, "") || "/";
  const onDashboard = pathname === "/admin";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">관리자 페이지</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">파트너·매출 관리</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">파트너 승인, 매출 기록, 1~20대 추천 수수료 정산을 관리합니다.</p>
        </div>
        <PasswordChangeDialog user={user} />
      </div>

      {onDashboard ? null : <AdminStatCards stats={stats} />}

      <nav className="flex flex-wrap gap-1 rounded-xl bg-muted p-1" aria-label="관리자 메뉴">
        {TABS.map((tab) => {
          const active = tab.exact ? pathname === tab.to : pathname.startsWith(tab.to);
          return (
            <Link
              key={tab.to}
              to={tab.to}
              className={cn(
                "rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors",
                active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {children}
    </div>
  );
}
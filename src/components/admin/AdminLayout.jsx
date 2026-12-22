import { useRouterState } from "@tanstack/react-router";
import AdminSidebar from "./AdminSidebar";
import AdminStatCards from "./AdminStatCards";
import { useOrderAlerts } from "./useOrderAlerts";
import PasswordChangeDialog from "./PasswordChangeDialog";

export default function AdminLayout({ stats, user, children }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname }).replace(/\/+$/, "") || "/";
  const onDashboard = pathname === "/admin";
  const alerts = useOrderAlerts();

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <AdminSidebar stats={stats} alerts={alerts} />

      <div className="min-w-0 flex-1 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-muted-foreground">관리자 페이지</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">파트너·매출 관리</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">파트너 승인, 매출 기록, 1~20대 추천 수수료 정산을 관리합니다.</p>
          </div>
          <PasswordChangeDialog user={user} />
        </div>

        {onDashboard ? null : <AdminStatCards stats={stats} />}

        {children}
      </div>
    </div>
  );
}

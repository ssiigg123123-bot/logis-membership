import { useRouterState } from "@tanstack/react-router";
import AdminSidebar from "./AdminSidebar";
import { useOrderAlerts } from "./useOrderAlerts";
import PasswordChangeDialog from "./PasswordChangeDialog";
import { Card } from "@/components/ui/card";
import { formatWon } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function AdminLayout({ stats, user, children }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname }).replace(/\/+$/, "") || "/";
  const onDashboard = pathname === "/admin";
  const alerts = useOrderAlerts();
  const orderPending = alerts?.pendingCount ?? 0;
  const isStaff = user?.kind === "staff";

  const summary = [
    { label: "총회원", value: `${(stats?.totalPartners ?? 0).toLocaleString("ko-KR")}` },
    { label: "활동 중", value: (stats?.active ?? 0).toLocaleString("ko-KR") },
    { label: "승인 대기", value: (stats?.pending ?? 0).toLocaleString("ko-KR"), alert: (stats?.pending ?? 0) > 0 },
    { label: "이용 정지", value: (stats?.suspended ?? 0).toLocaleString("ko-KR") },
    { label: "구매 신청 대기", value: `${orderPending.toLocaleString("ko-KR")}건`, alert: orderPending > 0 },
    { label: "출금 신청 대기", value: `${(stats?.withdrawalPending ?? 0).toLocaleString("ko-KR")}건`, alert: (stats?.withdrawalPending ?? 0) > 0 },
    { label: "지급 대기 수당", value: formatWon(stats?.feePending ?? 0), alert: (stats?.feePending ?? 0) > 0 },
  ];

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <AdminSidebar stats={stats} alerts={alerts} />

      <div className="min-w-0 flex-1 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="label-xs">ADMIN CONTROL</p>
            <h1 className="mt-2 text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-foreground">회원·매출 관리</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">회원 승인, 매출 기록, 1~20대 추천 수당 정산을 관리합니다.</p>
          </div>
          {isStaff ? null : <PasswordChangeDialog user={user} />}
        </div>

        {/* 운영 현황은 대시보드에서만 보여줍니다. */}
        {onDashboard ? (
          <Card className="p-6">
            <p className="label-xs">SYSTEM STATUS</p>
            <p className="mt-1.5 text-base font-bold tracking-tight text-foreground">운영 현황</p>
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm sm:grid-cols-4">
              {summary.map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-2 border-b border-white/5 pb-2">
                  <dt className="text-muted-foreground">{row.label}</dt>
                  <dd className={cn("num font-bold", row.alert ? "text-amber-300" : "text-foreground")}>{row.value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        ) : null}

        {children}
      </div>
    </div>
  );
}

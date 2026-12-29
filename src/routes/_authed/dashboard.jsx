import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { getMyGenealogy, getPartnerDashboard } from "@/lib/server-fns";
import PartnerPending from "@/components/partner/PartnerPending";
import PartnerDashboard from "@/components/partner/PartnerDashboard";

export const Route = createFileRoute("/_authed/dashboard")({
  loader: async ({ context }) => {
    if (context.user?.role === "admin") return null;
    const dash = await getPartnerDashboard();
    // 계보 막대·하위 인원용. 실패해도 대시보드는 보여줍니다.
    const tree = dash?.partner?.status === "active" ? await getMyGenealogy().catch(() => null) : null;
    return { dash, tree };
  },
  head: () => ({ meta: [{ title: "내 회원 페이지 | APR GLOBAL" }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const loaded = Route.useLoaderData();
  const data = loaded?.dash;
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (isAdmin) navigate({ to: "/admin", replace: true });
  }, [isAdmin, navigate]);

  if (isAdmin) return null;
  if (!data?.partner) return null;
  if (data.partner.status !== "active") return <PartnerPending data={data} />;
  return <PartnerDashboard data={data} tree={loaded?.tree} />;
}

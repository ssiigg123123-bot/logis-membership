import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { getPartnerDashboard } from "@/lib/server-fns";
import PartnerPending from "@/components/partner/PartnerPending";
import PartnerDashboard from "@/components/partner/PartnerDashboard";

export const Route = createFileRoute("/_authed/dashboard")({
  loader: () => getPartnerDashboard(),
  head: () => ({ meta: [{ title: "내 파트너 페이지 | APR GLOBAL" }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const data = Route.useLoaderData();
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    if (isAdmin) navigate({ to: "/admin", replace: true });
  }, [isAdmin, navigate]);

  if (isAdmin) return null;
  if (!data?.partner) return null;
  if (data.partner.status !== "active") return <PartnerPending data={data} />;
  return <PartnerDashboard data={data} />;
}

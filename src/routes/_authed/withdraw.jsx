import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { getPartnerDashboard } from "@/lib/server-fns";
import PartnerPending from "@/components/partner/PartnerPending";
import PartnerWithdrawPage from "@/components/partner/PartnerWithdrawPage";

export const Route = createFileRoute("/_authed/withdraw")({
  loader: () => getPartnerDashboard(),
  head: () => ({ meta: [{ title: "출금 | APR GLOBAL" }] }),
  component: WithdrawRoute,
});

function WithdrawRoute() {
  const data = Route.useLoaderData();
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";
  useEffect(() => {
    if (isAdmin) navigate({ to: "/admin", replace: true });
  }, [isAdmin, navigate]);
  if (isAdmin || !data?.partner) return null;
  if (data.partner.status !== "active") return <PartnerPending data={data} />;
  return <PartnerWithdrawPage data={data} />;
}

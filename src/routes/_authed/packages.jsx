import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { getPartnerDashboard } from "@/lib/server-fns";
import PartnerPending from "@/components/partner/PartnerPending";
import PartnerPackagesPage from "@/components/partner/PartnerPackagesPage";

export const Route = createFileRoute("/_authed/packages")({
  loader: () => getPartnerDashboard(),
  head: () => ({ meta: [{ title: "패키지 구매 | APR GLOBAL" }] }),
  component: PackagesPage,
});

function PackagesPage() {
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
  return <PartnerPackagesPage data={data} />;
}
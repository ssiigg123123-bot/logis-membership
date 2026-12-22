import { createFileRoute } from "@tanstack/react-router";
import { listAdminRevenues } from "@/lib/server-fns";
import RevenueTab from "@/components/admin/RevenueTab";

export const Route = createFileRoute("/_authed/admin/revenue")({
  loader: () => listAdminRevenues(),
  head: () => ({ meta: [{ title: "물류 매출 관리 | APR GLOBAL" }] }),
  component: AdminRevenueRoute,
});

function AdminRevenueRoute() {
  const revenues = Route.useLoaderData();
  return <RevenueTab revenues={revenues} />;
}

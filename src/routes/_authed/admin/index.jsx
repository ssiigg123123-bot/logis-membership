import { createFileRoute } from "@tanstack/react-router";
import { getAdminDashboard } from "@/lib/server-fns";
import AdminDashboard from "@/components/admin/AdminDashboard";

export const Route = createFileRoute("/_authed/admin/")({
  loader: () => getAdminDashboard(),
  head: () => ({ meta: [{ title: "관리자 대시보드 | APR GLOBAL" }] }),
  component: AdminDashboardRoute,
});

function AdminDashboardRoute() {
  const data = Route.useLoaderData();
  return <AdminDashboard data={data} />;
}

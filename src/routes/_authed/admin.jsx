import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getAdminStats } from "@/lib/server-fns";
import AdminLayout from "@/components/admin/AdminLayout";

export const Route = createFileRoute("/_authed/admin")({
  beforeLoad: ({ context }) => {
    if (context.user?.role !== "admin") throw redirect({ to: "/dashboard" });
  },
  loader: () => getAdminStats(),
  component: AdminLayoutRoute,
});

function AdminLayoutRoute() {
  const stats = Route.useLoaderData();
  return (
    <AdminLayout stats={stats}>
      <Outlet />
    </AdminLayout>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { listAdminPackages } from "@/lib/server-fns";
import PackagesTab from "@/components/admin/PackagesTab";

export const Route = createFileRoute("/_authed/admin/packages")({
  loader: () => listAdminPackages(),
  head: () => ({ meta: [{ title: "패키지 관리 | APR GLOBAL" }] }),
  component: AdminPackagesRoute,
});

function AdminPackagesRoute() {
  const data = Route.useLoaderData();
  return <PackagesTab data={data} />;
}
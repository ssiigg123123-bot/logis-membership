import { createFileRoute } from "@tanstack/react-router";
import { listAdminFees } from "@/lib/server-fns";
import FeesTab from "@/components/admin/FeesTab";

export const Route = createFileRoute("/_authed/admin/fees")({
  loader: () => listAdminFees(),
  head: () => ({ meta: [{ title: "수당 관리 | APR GLOBAL" }] }),
  component: AdminFeesRoute,
});

function AdminFeesRoute() {
  const { fees } = Route.useLoaderData();
  return <FeesTab fees={fees} />;
}

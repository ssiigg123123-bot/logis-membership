import { createFileRoute } from "@tanstack/react-router";
import { listAdminFees } from "@/lib/server-fns";
import FeesTab from "@/components/admin/FeesTab";

export const Route = createFileRoute("/_authed/admin/fees")({
  loader: () => listAdminFees(),
  head: () => ({ meta: [{ title: "추천 수수료 관리 | APR GLOBAL" }] }),
  component: AdminFeesRoute,
});

function AdminFeesRoute() {
  const { fees, referralRates } = Route.useLoaderData();
  return <FeesTab fees={fees} referralRates={referralRates} />;
}

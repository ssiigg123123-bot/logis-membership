import { createFileRoute } from "@tanstack/react-router";
import { listAdminWithdrawals } from "@/lib/server-fns";
import WithdrawalsTab from "@/components/admin/WithdrawalsTab";

export const Route = createFileRoute("/_authed/admin/withdrawals")({
  loader: () => listAdminWithdrawals(),
  head: () => ({ meta: [{ title: "출금 관리 | APR GLOBAL" }] }),
  component: AdminWithdrawalsRoute,
});

function AdminWithdrawalsRoute() {
  const withdrawals = Route.useLoaderData() || [];
  return <WithdrawalsTab withdrawals={withdrawals} />;
}

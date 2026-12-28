import { createFileRoute } from "@tanstack/react-router";
import { getAdminSettings, getStaffAccounts } from "@/lib/server-fns";
import SettingsTab from "@/components/admin/SettingsTab";

export const Route = createFileRoute("/_authed/admin/settings")({
  loader: async () => {
    const [settings, staffAccounts] = await Promise.all([getAdminSettings(), getStaffAccounts()]);
    return { settings, staffAccounts };
  },
  head: () => ({ meta: [{ title: "설정 | APR GLOBAL" }] }),
  component: AdminSettingsRoute,
});

function AdminSettingsRoute() {
  const data = Route.useLoaderData();
  const { user } = Route.useRouteContext();
  return <SettingsTab data={data.settings} staffAccounts={data.staffAccounts} user={user} />;
}

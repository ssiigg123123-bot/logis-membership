import { createFileRoute } from "@tanstack/react-router";
import { listAdminNotices } from "@/lib/server-fns";
import NoticesTab from "@/components/admin/NoticesTab";

export const Route = createFileRoute("/_authed/admin/notices")({
  loader: () => listAdminNotices(),
  head: () => ({ meta: [{ title: "공지사항 관리 | APR GLOBAL" }] }),
  component: AdminNoticesRoute,
});

function AdminNoticesRoute() {
  const notices = Route.useLoaderData();
  return <NoticesTab notices={notices} />;
}

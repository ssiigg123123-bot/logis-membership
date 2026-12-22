import { createFileRoute } from "@tanstack/react-router";
import PartnersTab from "@/components/admin/PartnersTab";

export const Route = createFileRoute("/_authed/admin/partners")({
  head: () => ({ meta: [{ title: "파트너 관리 | APR GLOBAL" }] }),
  component: PartnersTab,
});

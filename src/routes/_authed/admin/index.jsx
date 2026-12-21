import { createFileRoute } from "@tanstack/react-router";
import PartnersTab from "@/components/admin/PartnersTab";

export const Route = createFileRoute("/_authed/admin/")({
  head: () => ({ meta: [{ title: "파트너 관리 | 로지스 멤버십" }] }),
  component: PartnersTab,
});

import { createFileRoute } from "@tanstack/react-router";
import { SetupPage } from "@/components/auth/SetupPage";

export const Route = createFileRoute("/setup")({
  head: () => ({ meta: [{ title: "관리자 설정 | 로지스 멤버십" }] }),
  component: SetupPage,
});

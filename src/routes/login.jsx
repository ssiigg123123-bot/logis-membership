import { createFileRoute } from "@tanstack/react-router";
import { LoginPage } from "@/components/auth/LoginPage";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "로그인 | 로지스 멤버십" }] }),
  component: LoginPage,
});

import { createFileRoute } from "@tanstack/react-router";
import { RegisterPage } from "@/components/auth/RegisterPage";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "회원가입 | APR GLOBAL" }] }),
  component: RegisterPage,
});

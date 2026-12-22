import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "APR GLOBAL | 회원 포털" }] }),
  component: HomePage,
});

// 첫 화면: 로그인했으면 내 화면으로, 아니면 로그인 화면으로 바로 보냅니다.
function HomePage() {
  const { user, isLoadingAuth } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isLoadingAuth) return;
    if (user) navigate({ to: user.role === "admin" ? "/admin" : "/dashboard", replace: true });
    else navigate({ to: "/login", replace: true });
  }, [user, isLoadingAuth, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#eef4f2]">
      <Loader2 className="h-6 w-6 animate-spin text-[#5d6965]" aria-label="불러오는 중" />
    </div>
  );
}

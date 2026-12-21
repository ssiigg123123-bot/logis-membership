import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Loader2, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "로지스 멤버십 | 물류 영업 파트너 관리" },
      { name: "description", content: "물류 영업·추천 파트너를 위한 회원 및 관리자 관리 시스템" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { user, isLoadingAuth } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoadingAuth && user) {
      navigate({ to: user.role === "admin" ? "/admin" : "/dashboard", replace: true });
    }
  }, [user, isLoadingAuth, navigate]);

  if (isLoadingAuth || user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-label="불러오는 중" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-48 left-1/2 h-[28rem] w-[46rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl"
      />
      <header className="relative mx-auto flex h-16 max-w-6xl items-center px-4 sm:px-6">
        <span className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Truck className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-sm font-bold tracking-tight text-foreground">로지스 멤버십</span>
        </span>
      </header>

      <main className="relative mx-auto flex max-w-3xl flex-col items-center px-4 pb-24 pt-14 text-center sm:pt-24">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-semibold text-muted-foreground">
          <Truck className="h-3.5 w-3.5" aria-hidden="true" />
          물류 영업·추천 파트너 프로그램
        </span>
        <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-foreground sm:text-5xl">
          물류 파트너를 위한
          <br />
          멤버십 관리
        </h1>
        <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
          파트너 승인부터 물류 매출 기록, 1~20대 추천 수수료 정산까지 한 곳에서 관리합니다.
        </p>
        <div className="mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
          <Button asChild size="lg" className="h-12 px-8 text-base font-semibold">
            <Link to="/login">로그인</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="h-12 px-8 text-base font-semibold">
            <Link to="/register">파트너 가입</Link>
          </Button>
        </div>
        <p className="mt-10 text-xs leading-relaxed text-muted-foreground">
          회원은 아이디와 비밀번호로 로그인합니다. 관리자는 로그인 화면 아래의 관리자 로그인을 이용해 주세요.
          <br />
          추천 수수료는 1~20대 추천 조직의 물류 매출에 대해 발생하며, 1대는 최대 20%, 2~20대 합계는 매출의 10%를 넘지 않습니다.
        </p>
      </main>
    </div>
  );
}

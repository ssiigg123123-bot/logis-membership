import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { LogOut, User } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";
import { BRAND_NAME, LOGO_URL } from "@/lib/brand";
import { ADMIN_MENU, isMenuActive } from "@/components/admin/adminMenu";
import { MEMBER_MENU, memberMenuActive } from "@/components/partner/memberMenu";

const PAGE_NAMES = {
  "/admin": "대시보드",
  "/admin/partners": "회원관리",
  "/admin/genealogy": "계보도",
  "/admin/revenue": "매출 관리",
  "/admin/packages": "패키지 관리",
  "/admin/withdrawals": "출금 관리",
  "/admin/fees": "수당 관리",
  "/admin/notices": "공지사항",
  "/admin/settings": "설정",
  "/dashboard": "대시보드",
  "/packages": "패키지",
  "/withdraw": "출금",
  "/genealogy": "계보도",
};

export default function AppShell({ user, children }) {
  const { logout } = useAuth();
  const location = useRouterState({ select: (state) => state.location });
  const pathname = location.pathname.replace(/\/+$/, "") || "/";
  const hash = (location.hash || "").replace(/^#/, "");
  const isAdmin = user?.role === "admin";
  const pageName = PAGE_NAMES[pathname] || "";

  // 회원 화면만 네온 테마를 씁니다. 팝업 창도 같은 색이 되도록 html에 붙입니다.
  useEffect(() => {
    if (isAdmin) return undefined;
    document.documentElement.classList.add("theme-neon");
    return () => document.documentElement.classList.remove("theme-neon");
  }, [isAdmin]);

  return (
    <div className="min-h-screen bg-background pb-24 lg:pb-0">
      <header className="sticky top-0 z-30 border-b border-white/5 bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to={isAdmin ? "/admin" : "/dashboard"} className="flex min-w-0 items-center gap-2.5">
            <img src={LOGO_URL} alt="" width="36" height="36" className="h-9 w-9 shrink-0 rounded-full object-contain" />
            <span className="truncate text-[15px] font-extrabold tracking-tight text-foreground">{BRAND_NAME}</span>
            {pageName ? <span className="hidden truncate text-sm text-muted-foreground sm:inline">/ {pageName}</span> : null}
          </Link>

          <div className="flex items-center gap-2">
            {/* 로그인한 사람의 이름은 보여주지 않습니다. */}
            <span
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-primary/30 bg-accent text-lime"
              title={isAdmin ? (user?.kind === "staff" ? "부관리자" : "관리자") : "회원"}
            >
              <User className="h-4 w-4" aria-hidden="true" />
            </span>
            <button
              type="button"
              onClick={() => logout()}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border text-muted-foreground hover:text-foreground"
              aria-label="로그아웃"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>

      {/* 휴대폰 아래 메뉴 */}
      <nav
        className={cn(
          "fixed z-30 backdrop-blur lg:hidden",
          isAdmin
            ? "inset-x-0 bottom-0 border-t border-white/5 bg-background/95"
            : "inset-x-3 bottom-3 rounded-2xl border border-white/10 bg-card/90 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.7)]",
        )}
        aria-label="메뉴"
      >
        <div className={cn("flex gap-1 overflow-x-auto py-2", isAdmin ? "px-2" : "px-1.5")}>
          {(isAdmin ? ADMIN_MENU : MEMBER_MENU).map((item) => {
            const Icon = item.icon;
            const active = isAdmin ? isMenuActive(pathname, item.to, item.exact) : memberMenuActive(item, pathname, hash);
            return (
              <Link
                key={item.key}
                to={item.to}
                hash={item.hash}
                className={cn(
                  "flex min-w-[64px] flex-1 flex-col items-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-medium",
                  active
                    ? isAdmin
                      ? "bg-accent text-lime"
                      : "bg-primary font-bold text-primary-foreground"
                    : "text-muted-foreground",
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

import { Link, useRouterState } from "@tanstack/react-router";
import { LogOut, ShieldCheck, Truck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/AuthContext";
import { cn } from "@/lib/utils";

export default function AppShell({ user, children }) {
  const { logout } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isAdmin = user?.role === "admin";
  const navItems = isAdmin
    ? [{ to: "/admin", label: "관리자 페이지", icon: ShieldCheck }]
    : [{ to: "/dashboard", label: "내 파트너 페이지", icon: UserRound }];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to={isAdmin ? "/admin" : "/dashboard"} className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Truck className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-bold tracking-tight text-foreground">로지스 멤버십</span>
              <span className="block text-[11px] text-muted-foreground">{isAdmin ? "관리자 센터" : "파트너 센터"}</span>
            </span>
          </Link>

          <nav className="flex items-center gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = item.to === "/admin" ? pathname.startsWith("/admin") : pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    active ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            <div className="hidden text-right sm:block">
              <p className="max-w-[180px] truncate text-sm font-semibold leading-tight text-foreground">
                {user?.full_name || user?.login_id || user?.email}
              </p>
              <p className="text-xs text-muted-foreground">{isAdmin ? "관리자" : "파트너"}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => logout()}
              className="text-muted-foreground hover:text-foreground"
            >
              <LogOut className="h-4 w-4 sm:mr-1.5" aria-hidden="true" />
              <span className="hidden sm:inline">로그아웃</span>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
    </div>
  );
}

import { BRAND_NAME, LOGO_URL } from "@/lib/brand";
import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, LogOut, Megaphone, Package, Settings, TrendingUp, Users, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/AuthContext";
import { PARTNER_STATUS_CLASSES, PARTNER_STATUS_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";

const MENU = [
  { id: "top", label: "대시보드", icon: LayoutDashboard, to: "/dashboard" },
  { id: "packages", label: "패키지 구매", icon: Package, to: "/packages" },
  { id: "fees", label: "추천 수수료", icon: Wallet, to: "/dashboard", hash: "fees" },
  { id: "revenue", label: "매출 내역", icon: TrendingUp, to: "/dashboard", hash: "revenue" },
  { id: "referrals", label: "내 추천 조직", icon: Users, to: "/dashboard", hash: "referrals" },
  { id: "notices", label: "공지사항", icon: Megaphone, to: "/dashboard", hash: "notices" },
];

export default function PartnerSidebar({ partner, onEdit }) {
  const { logout } = useAuth();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [active, setActive] = useState(pathname === "/packages" ? "packages" : "top");

  function handleClick(item) {
    setActive(item.id);
    if (item.hash) document.getElementById(item.hash)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <aside className="w-full shrink-0 lg:sticky lg:top-20 lg:w-60">
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-foreground">
            {(partner.name || "?").slice(0, 1)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-foreground">{partner.name}</p>
            <p className="truncate text-xs text-muted-foreground">{partner.login_id}</p>
            <Badge variant="outline" className={cn("mt-1", PARTNER_STATUS_CLASSES[partner.status])}>
              {PARTNER_STATUS_LABELS[partner.status]}
            </Badge>
          </div>
        </div>

        <nav className="flex flex-row flex-wrap gap-1 lg:flex-col" aria-label="회원 메뉴">
          {MENU.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                to={item.to}
                hash={item.hash}
                onClick={() => handleClick(item)}
                className={cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors",
                  active === item.id ? "bg-accent text-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={onEdit}
            className="flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-muted-foreground transition-colors hover:bg-accent/60 hover:text-foreground"
          >
            <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
            정보 수정
          </button>
        </nav>

        <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
          <span className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <img src={LOGO_URL} alt="" width="24" height="24" className="h-6 w-6 rounded-md object-cover" />
            {BRAND_NAME}
          </span>
          <button
            type="button"
            onClick={() => logout()}
            className="flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            로그아웃
          </button>
        </div>
      </div>
    </aside>
  );
}
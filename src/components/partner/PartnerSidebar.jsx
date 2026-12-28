import { Link, useRouterState } from "@tanstack/react-router";
import { LogOut, Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/AuthContext";
import { PARTNER_STATUS_CLASSES, PARTNER_STATUS_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";
import { MEMBER_MENU, memberMenuActive } from "./memberMenu";

// 넓은 화면의 회원 왼쪽 메뉴. 휴대폰에서는 AppShell 아래 메뉴를 씁니다.
export default function PartnerSidebar({ partner, onEdit }) {
  const { logout } = useAuth();
  const location = useRouterState({ select: (state) => state.location });
  const pathname = location.pathname.replace(/\/+$/, "") || "/";
  const hash = (location.hash || "").replace(/^#/, "");
  const itemClass = (active) =>
    cn(
      "flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors",
      active ? "bg-accent text-lime" : "text-muted-foreground hover:bg-white/5 hover:text-foreground",
    );

  return (
    <aside className="hidden w-56 shrink-0 lg:sticky lg:top-20 lg:block">
      <div className="space-y-3 rounded-2xl border border-border bg-card p-3">
        <div className="px-2 pt-1">
          <p className="truncate text-sm font-bold text-foreground">{partner.login_id}</p>
          <Badge variant="outline" className={cn("mt-1.5", PARTNER_STATUS_CLASSES[partner.status])}>
            {PARTNER_STATUS_LABELS[partner.status]}
          </Badge>
        </div>
        <nav className="space-y-0.5" aria-label="회원 메뉴">
          {MEMBER_MENU.map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.key} to={item.to} hash={item.hash} className={itemClass(memberMenuActive(item, pathname, hash))}>
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
          {onEdit ? (
            <button type="button" onClick={onEdit} className={itemClass(false)}>
              <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
              정보 수정
            </button>
          ) : null}
          <button type="button" onClick={() => logout()} className={itemClass(false)}>
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            로그아웃
          </button>
        </nav>
      </div>
    </aside>
  );
}

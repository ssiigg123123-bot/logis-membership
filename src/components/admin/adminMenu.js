import { Banknote, Coins, GitBranch, LayoutDashboard, Megaphone, Settings, ShoppingCart, TrendingUp, Users } from "lucide-react";

// 관리자 메뉴 (왼쪽 메뉴와 휴대폰 아래 메뉴가 같이 씁니다)
export const ADMIN_MENU = [
  { key: "dashboard", label: "대시보드", icon: LayoutDashboard, to: "/admin", exact: true },
  { key: "partners", label: "회원관리", icon: Users, to: "/admin/partners" },
  { key: "genealogy", label: "계보도", icon: GitBranch, to: "/admin/genealogy" },
  { key: "revenue", label: "매출", icon: TrendingUp, to: "/admin/revenue" },
  { key: "packages", label: "패키지", icon: ShoppingCart, to: "/admin/packages", badge: "orders" },
  { key: "withdrawals", label: "출금", icon: Banknote, to: "/admin/withdrawals", badge: "withdrawals" },
  { key: "fees", label: "수당", icon: Coins, to: "/admin/fees" },
  { key: "notices", label: "공지", icon: Megaphone, to: "/admin/notices" },
  { key: "settings", label: "설정", icon: Settings, to: "/admin/settings" },
];

export function isMenuActive(pathname, to, exact) {
  return exact ? pathname === to : pathname === to || pathname.startsWith(`${to}/`);
}

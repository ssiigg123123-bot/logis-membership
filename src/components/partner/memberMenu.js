import { Banknote, Coins, GitBranch, LayoutDashboard, Megaphone, Package, TrendingUp } from "lucide-react";

// 회원 메뉴 (왼쪽 메뉴와 휴대폰 아래 메뉴가 같이 씁니다). hash 메뉴는 대시보드 안의 한 영역만 보여줍니다.
export const MEMBER_MENU = [
  { key: "top", label: "대시보드", icon: LayoutDashboard, to: "/dashboard" },
  { key: "packages", label: "패키지", icon: Package, to: "/packages" },
  { key: "fees", label: "수당", icon: Coins, to: "/dashboard", hash: "fees" },
  { key: "revenue", label: "매출·배당", icon: TrendingUp, to: "/dashboard", hash: "revenue" },
  { key: "withdraw", label: "출금", icon: Banknote, to: "/withdraw" },
  { key: "genealogy", label: "계보도", icon: GitBranch, to: "/genealogy" },
  { key: "notices", label: "공지", icon: Megaphone, to: "/dashboard", hash: "notices" },
];

export function memberMenuActive(item, pathname, hash) {
  if (item.hash) return pathname === item.to && hash === item.hash;
  if (item.to === "/dashboard") return pathname === "/dashboard" && !hash;
  return pathname === item.to;
}

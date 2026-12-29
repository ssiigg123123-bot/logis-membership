import { Banknote, CalendarDays, CircleDollarSign, Coins, Gift, TrendingUp, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatWon } from "@/lib/format";

export default function PartnerSummaryCards({ summary, monthLabel, hide = [] }) {
  const items = [
    { label: "출금 가능 금액", value: formatWon(summary.withdrawable), icon: Banknote, hint: "수당 + 배당금 − 출금", strong: true },
    { label: "일 배당금", value: formatWon(summary.dividendDaily), icon: Gift, hint: "오늘 밤 12시 지급 예정" },
    { label: "누적 배당금", value: formatWon(summary.dividendPaid), icon: Coins, hint: "지급 완료" },
    { label: "누적 수당", value: formatWon(summary.feePaid), icon: CircleDollarSign, hint: "지급 완료 (추천·관리자 지급)" },
    { label: `${monthLabel} 매출`, value: formatWon(summary.monthRevenue), icon: CalendarDays, hint: "이번 달 등록된 매출" },
    { label: "누적 매출", value: formatWon(summary.revenueTotal), icon: TrendingUp, hint: `총 ${summary.revenueCount}건` },
    { label: "직접 추천", value: `${(summary.referralCount ?? 0).toLocaleString("ko-KR")}명`, icon: Users, hint: "내가 추천한 회원" },
    { label: "누적 출금", value: formatWon(summary.withdrawn), icon: Banknote, hint: "출금 대기 + 완료" },
  ].filter((item) => !hide.includes(item.label));

  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label}>
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground sm:text-sm">{item.label}</p>
                <span className="icon-chip h-8 w-8">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className={`num mt-3 text-lg font-extrabold tracking-tight sm:text-2xl ${item.strong ? "text-lime" : "text-foreground"}`}>{item.value}</p>
              <p className="mt-1 text-[11px] text-weak sm:text-xs">{item.hint}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

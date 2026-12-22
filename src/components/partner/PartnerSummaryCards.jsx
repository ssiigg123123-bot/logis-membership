import { CalendarDays, CircleDollarSign, TrendingUp, Wallet } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatWon } from "@/lib/format";

export default function PartnerSummaryCards({ summary, monthLabel }) {
  const items = [
    { label: `${monthLabel} 매출`, value: formatWon(summary.monthRevenue), icon: CalendarDays, hint: "이번 달 등록된 매출", accent: "bg-emerald-50 text-emerald-600" },
    { label: "누적 매출", value: formatWon(summary.revenueTotal), icon: TrendingUp, hint: `총 ${summary.revenueCount}건`, accent: "bg-sky-50 text-sky-600" },
    { label: "지급 대기 추천 수수료", value: formatWon(summary.feePending), icon: Wallet, hint: "정산 대기 중", accent: "bg-indigo-50 text-indigo-600" },
    { label: "누적 지급 수수료", value: formatWon(summary.feePaid), icon: CircleDollarSign, hint: "지급 완료", accent: "bg-rose-50 text-rose-600" },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-muted-foreground">{item.label}</p>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.accent}`}>
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-foreground">{item.value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{item.hint}</p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
import { Clock, TrendingUp, Users, Wallet } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatWon } from "@/lib/format";

export default function AdminStatCards({ stats }) {
  const items = [
    {
      label: "전체 파트너",
      value: `${stats.totalPartners}명`,
      hint: `활동 중 ${stats.active}명 · 승인 대기 ${stats.pending}명`,
      icon: Users,
    },
    {
      label: "승인 대기",
      value: `${stats.pending}명`,
      hint: stats.pending > 0 ? "승인 처리가 필요합니다" : "대기 중인 신청이 없습니다",
      icon: Clock,
      highlight: stats.pending > 0,
    },
    {
      label: "누적 물류 매출",
      value: formatWon(stats.revenueTotal),
      hint: "등록된 전체 매출",
      icon: TrendingUp,
    },
    {
      label: "지급 대기 추천 수수료",
      value: formatWon(stats.feePending),
      hint: `지급 완료 ${formatWon(stats.feePaid)}`,
      icon: Wallet,
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.label} className={item.highlight ? "border-amber-300" : undefined}>
            <CardContent className="p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium text-muted-foreground">{item.label}</p>
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    item.highlight ? "bg-amber-100 text-amber-700" : "bg-primary/10 text-primary"
                  }`}
                >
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

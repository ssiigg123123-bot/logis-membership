import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { Coins, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { adminUpdateDividendRate, useServerFn } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate, formatWon } from "@/lib/format";

// 매일 배당률: 바꾼 날부터 모든 매출에 적용, 한도 300%는 고정
export default function DividendRateCard({ dividend }) {
  const router = useRouter();
  const save = useServerFn(adminUpdateDividendRate);
  const current = Number(dividend?.dailyRate) || 0;
  const [value, setValue] = useState(String(current));
  useEffect(() => setValue(String(current)), [current]);
  const rate = Number(value);
  const valid = value.trim() !== "" && Number.isFinite(rate) && rate >= 0 && rate <= (dividend?.maxRate ?? 10);
  const changed = valid && rate !== current;

  const mutation = useMutation({
    mutationFn: () => save({ data: { rate } }),
    onSuccess: (res) => {
      toast.success(`매일 배당률을 ${res.rate}%로 바꿨습니다. 오늘 밤 지급분부터 적용됩니다.`);
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "배당률을 저장하지 못했습니다."),
  });

  function submit(event) {
    event.preventDefault();
    if (!changed) return;
    if (window.confirm(`매일 배당률을 ${current}% → ${rate}%로 바꿀까요?\n오늘 밤 지급분부터 모든 매출에 적용되고, 이미 지급된 배당금은 바뀌지 않습니다.`)) mutation.mutate();
  }

  const history = [...(dividend?.history || [])].reverse();

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="label-xs">DAILY DIVIDEND</p>
          <p className="mt-1.5 text-base font-bold text-foreground">매일 배당률</p>
          <p className="mt-1 text-xs text-weak">
            매출 금액 × 배당률을 매출 당일부터 매일 밤 12시에 지급합니다. 누적 {dividend?.capRate ?? 300}%가 되면 멈춥니다.
          </p>
        </div>
        <span className="icon-chip">
          <Coins className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <form onSubmit={submit} className="mt-4 flex flex-wrap items-end gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="dividend-rate">배당률 (% / 일)</Label>
          <Input id="dividend-rate" type="number" step="0.01" min="0" max={dividend?.maxRate ?? 10} value={value} onChange={(e) => setValue(e.target.value)} className="w-32" />
        </div>
        <Button type="submit" disabled={!changed || mutation.isPending}>
          {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          저장
        </Button>
        {valid ? <p className="text-xs text-muted-foreground">예) 1,000,000P 매출 → 하루 {formatWon(Math.round((1_000_000 * rate) / 100))}</p> : null}
      </form>
      {history.length ? (
        <div className="mt-4 border-t border-white/5 pt-3">
          <p className="text-xs font-semibold text-muted-foreground">변경 이력</p>
          <ul className="mt-1.5 space-y-1 text-xs">
            {history.map((h) => (
              <li key={h.from} className="flex justify-between gap-3">
                <span className="text-weak">{h.from === "2000-01-01" ? "처음부터" : `${formatDate(h.from)}부터`}</span>
                <span className="num font-semibold text-foreground">{h.rate}%</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}

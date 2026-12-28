import { useEffect, useMemo, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@/lib/server-fns";
import { useMutation } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { adminUpdateReferralRates } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const MAX_FIRST_RATE = 20;
const MAX_UPPER_TOTAL_RATE = 10;

export default function ReferralRateCard({ referralRates }) {
  const router = useRouter();
  const updateRates = useServerFn(adminUpdateReferralRates);
  const [rates, setRates] = useState(() => (referralRates ?? []).map(String));

  useEffect(() => {
    setRates((referralRates ?? []).map(String));
  }, [referralRates]);

  const firstRate = Number(rates[0]) || 0;
  const upperTotal = useMemo(
    () => rates.slice(1).reduce((sum, value) => sum + (Number(value) || 0), 0),
    [rates],
  );
  const overLimit = firstRate > MAX_FIRST_RATE + 1e-9 || upperTotal > MAX_UPPER_TOTAL_RATE + 1e-9;

  const mutation = useMutation({
    mutationFn: (value) => updateRates({ data: { referral_rates: value } }),
    onSuccess: () => {
      toast.success("추천 수당율을 저장했습니다.");
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "저장에 실패했습니다."),
  });

  function setRate(index, value) {
    setRates((prev) => prev.map((item, i) => (i === index ? value : item)));
  }

  function submit(event) {
    event.preventDefault();
    const values = rates.map(Number);
    if (values.some((value) => !Number.isFinite(value) || value < 0)) {
      toast.error("0 이상의 값을 입력해 주세요.");
      return;
    }
    if (firstRate > MAX_FIRST_RATE) {
      toast.error(`1대 수당율은 ${MAX_FIRST_RATE}%를 넘을 수 없습니다.`);
      return;
    }
    if (upperTotal > MAX_UPPER_TOTAL_RATE + 1e-9) {
      toast.error(`2~20대 수당율 합계는 ${MAX_UPPER_TOTAL_RATE}%를 넘을 수 없습니다.`);
      return;
    }
    mutation.mutate(values);
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">대수별 추천 수당율</CardTitle>
        <CardDescription>
          추천 수당은 매출 금액의 0.8%를 기준액으로 하고, 이 기준액에 대수별 요율을 적용합니다. (예: 매출 1,000,000P → 기준액 8,000P → 1대 20% = 1,600P) 승인 대기·이용 정지 회원은 건너뛰고, 그 위의 활동 회원이 그 대수를 받습니다.
          <br />
          1대(직접 추천)는 최대 {MAX_FIRST_RATE}%, 2~20대는 합계 {MAX_UPPER_TOTAL_RATE}% 이내로 설정합니다. 이후 등록되는 매출부터 새 요율이 적용됩니다.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
            {rates.map((value, index) => (
              <div key={index} className="space-y-1.5">
                <Label htmlFor={`referral-rate-${index + 1}`} className="text-xs">
                  {index + 1}대
                </Label>
                <div className="flex items-center gap-1.5">
                  <Input
                    id={`referral-rate-${index + 1}`}
                    type="number"
                    min="0"
                    max={index === 0 ? MAX_FIRST_RATE : MAX_UPPER_TOTAL_RATE}
                    step="0.1"
                    inputMode="decimal"
                    value={value}
                    onChange={(e) => setRate(index, e.target.value)}
                    className="h-9"
                    required
                  />
                  <span className="text-sm font-medium text-muted-foreground">%</span>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 text-sm text-muted-foreground">
              <p className={firstRate > MAX_FIRST_RATE + 1e-9 ? "font-semibold text-destructive" : undefined}>
                1대 <span className="font-semibold">{Math.round(firstRate * 100) / 100}%</span> / 최대 {MAX_FIRST_RATE}%
              </p>
              <p className={upperTotal > MAX_UPPER_TOTAL_RATE + 1e-9 ? "font-semibold text-destructive" : undefined}>
                2~20대 합계 <span className="font-semibold">{Math.round(upperTotal * 100) / 100}%</span> / 최대 {MAX_UPPER_TOTAL_RATE}%
              </p>
            </div>
            <Button type="submit" disabled={mutation.isPending || overLimit}>
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              저장
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
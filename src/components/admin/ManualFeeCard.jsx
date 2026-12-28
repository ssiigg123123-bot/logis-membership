import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@/lib/server-fns";
import { HandCoins, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { adminGrantFee } from "@/lib/server-fns";
import { formatWon } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// 관리자가 회원에게 추천 수당을 직접 지급합니다. 지급 즉시 회원의 출금 가능 잔액에 더해집니다.
export default function ManualFeeCard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const grantFee = useServerFn(adminGrantFee);
  const [form, setForm] = useState({ login_id: "", amount: "", memo: "" });

  const mutation = useMutation({
    mutationFn: (payload) => grantFee({ data: payload }),
    onSuccess: (fee) => {
      toast.success(`${fee.beneficiary_name}님에게 추천 수당 ${formatWon(fee.amount)}을 지급했습니다.`);
      setForm({ login_id: "", amount: "", memo: "" });
      queryClient.invalidateQueries();
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "지급에 실패했습니다."),
  });

  function submit(event) {
    event.preventDefault();
    const loginId = form.login_id.trim().replace(/^@+/, "").toLowerCase();
    const amount = Math.round(Number(String(form.amount).replaceAll(",", "")));
    if (!loginId) {
      toast.error("회원 아이디를 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("지급할 금액을 0보다 크게 입력해 주세요.");
      return;
    }
    if (!window.confirm(`${loginId} 회원에게 추천 수당 ${formatWon(amount)}을 지급할까요?\n지급 즉시 출금 가능 잔액에 더해집니다. (출금 전이면 수당 목록에서 취소할 수 있습니다.)`)) return;
    mutation.mutate({ login_id: loginId, amount, memo: form.memo.trim() });
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="label-xs">MANUAL PAYMENT</p>
            <CardTitle className="mt-1.5 text-base">추천 수당 수동 지급</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">입력한 금액이 바로 지급 완료로 기록되고, 회원의 출금 가능 잔액에 더해집니다.</p>
          </div>
          <HandCoins className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" />
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_1fr_1.5fr_auto] sm:items-end">
          <div className="space-y-1.5">
            <Label htmlFor="manual-fee-login">회원 아이디</Label>
            <Input
              id="manual-fee-login"
              value={form.login_id}
              onChange={(e) => setForm({ ...form, login_id: e.target.value })}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={40}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="manual-fee-amount">금액 (P)</Label>
            <Input
              id="manual-fee-amount"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="manual-fee-memo">메모 (선택)</Label>
            <Input id="manual-fee-memo" value={form.memo} onChange={(e) => setForm({ ...form, memo: e.target.value })} maxLength={100} />
          </div>
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            지급
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

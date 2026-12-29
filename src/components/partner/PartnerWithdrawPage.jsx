import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { cancelMyWithdrawal, requestWithdrawal, useServerFn } from "@/lib/server-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatWon, WITHDRAWAL_STATUS_CLASSES, WITHDRAWAL_STATUS_LABELS } from "@/lib/format";
import { COINS, COIN_BY_KEY, coinTitle, validateAddress } from "@/lib/coins";
import { cn } from "@/lib/utils";
import MemberPage from "./MemberPage";

export default function PartnerWithdrawPage({ data }) {
  const { partner, summary, withdrawals = [] } = data;
  const router = useRouter();
  const queryClient = useQueryClient();
  const request = useServerFn(requestWithdrawal);
  const cancel = useServerFn(cancelMyWithdrawal);
  const [amount, setAmount] = useState("");
  const [coin, setCoin] = useState(() => (partner.bank_account || !partner.bnb_address ? "USDT" : "BNB"));
  const meta = COIN_BY_KEY[coin];
  const address = partner[meta.field] || "";
  const addressPending = Boolean(partner[meta.pending]);
  const addressBad = Boolean(address && validateAddress(coin, address));
  const refresh = () => {
    queryClient.invalidateQueries();
    router.invalidate();
  };

  const requestMutation = useMutation({
    mutationFn: (value) => request({ data: { amount: value, coin } }),
    onSuccess: () => {
      toast.success("출금을 신청했습니다. 관리자가 확인 후 송금합니다.");
      setAmount("");
      refresh();
    },
    onError: (err) => toast.error(err?.message || "출금 신청에 실패했습니다."),
  });
  const cancelMutation = useMutation({
    mutationFn: (id) => cancel({ data: { id } }),
    onSuccess: () => {
      toast.success("출금 신청을 취소했습니다.");
      refresh();
    },
    onError: (err) => toast.error(err?.message || "취소에 실패했습니다."),
  });

  function submit(event) {
    event.preventDefault();
    const value = Math.round(Number(String(amount).replaceAll(",", "")));
    if (!Number.isFinite(value) || value <= 0) return toast.error("출금할 금액을 입력해 주세요.");
    if (value > summary.withdrawable) return toast.error(`출금 가능 금액(${formatWon(summary.withdrawable)})을 넘을 수 없습니다.`);
    if (window.confirm(`${formatWon(value)}을 ${coinTitle(coin)}(으)로 출금 신청할까요?\n받을 주소: ${address}`)) requestMutation.mutate(value);
  }

  return (
    <MemberPage partner={partner}>
      {({ openEdit }) => (
        <>
          <Card>
            <CardHeader className="pb-3">
              <p className="label-xs">WITHDRAW</p>
              <CardTitle className="text-base">출금 신청</CardTitle>
              <p className="text-xs text-muted-foreground">지급 완료된 수당과 배당금을 출금할 수 있습니다. 밤 12시에 지급된 금액부터 출금 가능 금액에 들어갑니다.</p>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-xl border border-primary/25 bg-accent/40 p-4">
                <p className="text-xs text-muted-foreground">출금 가능 금액</p>
                <p className="num mt-1 text-3xl font-extrabold text-lime">{formatWon(summary.withdrawable)}</p>
                <p className="mt-1 text-xs text-weak">
                  수당 {formatWon(summary.feePaid)} + 배당금 {formatWon(summary.dividendPaid)} − 출금 {formatWon(summary.withdrawn)}
                </p>
              </div>
              <div>
                <p className="mb-2 text-sm font-semibold text-foreground">받을 코인</p>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="받을 코인">
                  {COINS.map((c) => (
                    <button
                      key={c.key}
                      type="button"
                      role="radio"
                      aria-checked={coin === c.key}
                      onClick={() => setCoin(c.key)}
                      className={cn(
                        "flex min-h-[52px] flex-col items-center justify-center rounded-xl border px-3 py-2 transition-colors",
                        coin === c.key ? "border-primary bg-primary/15 text-lime" : "border-border text-muted-foreground hover:bg-white/5",
                      )}
                    >
                      <span className="text-[15px] font-bold">{c.label}</span>
                      <span className="text-[11px]">{c.network}</span>
                    </button>
                  ))}
                </div>
              </div>
              {address && !addressBad ? (
                <form onSubmit={submit} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                  <div className="space-y-1.5">
                    <Label htmlFor="withdraw-amount">출금 금액 (P)</Label>
                    <Input id="withdraw-amount" type="number" min="1" step="1" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
                    <p className="break-all text-xs text-muted-foreground">
                      받을 주소 ({meta.network}): <span className="font-mono">{address}</span>
                    </p>
                  </div>
                  <Button type="submit" disabled={requestMutation.isPending || addressPending}>
                    {requestMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
                    출금 신청
                  </Button>
                  {addressPending ? (
                    <p className="text-xs text-amber-300 sm:col-span-2">{meta.label} 주소 변경 승인 대기 중에는 {meta.label}로 출금을 신청할 수 없습니다.</p>
                  ) : null}
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/30 bg-amber-400/5 p-4 text-sm">
                  <span>
                    {addressBad
                      ? `등록된 ${coinTitle(coin)} 주소가 올바르지 않습니다. 주소를 다시 등록해 주세요.`
                      : `${coinTitle(coin)} 출금 주소를 먼저 등록해 주세요.`}
                  </span>
                  <Button size="sm" variant="outline" onClick={openEdit}>
                    주소 등록
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">출금 내역</CardTitle>
            </CardHeader>
            <CardContent>
              {withdrawals.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">출금 내역이 없습니다.</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>신청일</TableHead>
                        <TableHead className="text-right">금액</TableHead>
                        <TableHead>코인</TableHead>
                        <TableHead>상태</TableHead>
                        <TableHead className="text-right"> </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {withdrawals.map((w) => (
                        <TableRow key={w.id}>
                          <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(w.created_date)}</TableCell>
                          <TableCell className="num whitespace-nowrap text-right font-semibold">{formatWon(w.amount)}</TableCell>
                          <TableCell className="whitespace-nowrap">{w.coin || "USDT"}</TableCell>
                          <TableCell>
                            <Badge variant="outline" className={cn("whitespace-nowrap", WITHDRAWAL_STATUS_CLASSES[w.status])}>
                              {WITHDRAWAL_STATUS_LABELS[w.status] || w.status}
                            </Badge>
                            {w.memo ? <p className="mt-1 text-xs text-muted-foreground">{w.memo}</p> : null}
                          </TableCell>
                          <TableCell className="text-right">
                            {w.status === "pending" ? (
                              <Button size="sm" variant="ghost" className="whitespace-nowrap text-muted-foreground" onClick={() => cancelMutation.mutate(w.id)} disabled={cancelMutation.isPending}>
                                신청 취소
                              </Button>
                            ) : null}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </MemberPage>
  );
}

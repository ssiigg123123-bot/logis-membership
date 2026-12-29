import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminCancelWithdrawal, adminCompleteWithdrawal, adminRejectWithdrawal, useServerFn } from "@/lib/server-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatWon, WITHDRAWAL_STATUS_CLASSES, WITHDRAWAL_STATUS_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";
import ExcelDownloadButton from "./ExcelDownloadButton";
import { COIN_BY_KEY, coinTitle } from "@/lib/coins";

const FILTERS = [
  { key: "pending", label: "대기" },
  { key: "all", label: "전체" },
];

// 출금 신청: 대기 중인 것만 완료·거절·취소할 수 있습니다.
export default function WithdrawalsTab({ withdrawals }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState("pending");
  const complete = useServerFn(adminCompleteWithdrawal);
  const reject = useServerFn(adminRejectWithdrawal);
  const cancel = useServerFn(adminCancelWithdrawal);

  const mutation = useMutation({
    mutationFn: ({ action, id, memo }) =>
      action === "complete" ? complete({ data: { id } }) : action === "reject" ? reject({ data: { id, memo } }) : cancel({ data: { id } }),
    onSuccess: (_, vars) => {
      toast.success(vars.action === "complete" ? "출금 완료로 처리했습니다." : vars.action === "reject" ? "출금 신청을 거절했습니다." : "출금 신청을 취소했습니다.");
      queryClient.invalidateQueries();
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "처리에 실패했습니다."),
  });

  function act(action, w) {
    const label = { complete: "출금 완료", reject: "거절", cancel: "취소" }[action];
    if (action === "reject") {
      const memo = window.prompt(`${w.partner_name}님 ${formatWon(w.amount)} 출금 신청을 거절합니다. 사유(선택):`, "");
      if (memo === null) return;
      mutation.mutate({ action, id: w.id, memo });
      return;
    }
    const extra = action === "complete" ? `\n코인: ${coinTitle(w.coin || "USDT")}\n주소: ${w.bank_account}\n실제로 송금한 뒤 눌러 주세요.` : "\n취소하면 금액이 회원의 출금 가능 금액으로 돌아갑니다.";
    if (window.confirm(`${w.partner_name}님 ${formatWon(w.amount)} 출금을 ${label} 처리할까요?${extra}`)) mutation.mutate({ action, id: w.id });
  }

  const rows = filter === "pending" ? withdrawals.filter((w) => w.status === "pending") : withdrawals;
  const pendingTotal = withdrawals.filter((w) => w.status === "pending").reduce((s, w) => s + (Number(w.amount) || 0), 0);

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 pb-4">
        <div>
          <p className="label-xs">WITHDRAWALS</p>
          <CardTitle className="mt-1.5 text-base">출금 신청</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">대기 합계 {formatWon(pendingTotal)}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-border p-0.5">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={cn("rounded-md px-3 py-1 text-xs font-semibold", filter === f.key ? "bg-accent text-lime" : "text-muted-foreground")}
              >
                {f.label}
              </button>
            ))}
          </div>
          <ExcelDownloadButton type="withdrawals" />
        </div>
      </CardHeader>
      <CardContent>
        {rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{filter === "pending" ? "대기 중인 출금 신청이 없습니다." : "출금 신청이 없습니다."}</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>신청일</TableHead>
                  <TableHead>회원</TableHead>
                  <TableHead className="text-right">금액</TableHead>
                  <TableHead>코인</TableHead>
                  <TableHead>출금 주소</TableHead>
                  <TableHead>상태</TableHead>
                  <TableHead className="text-right">관리</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(w.created_date)}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      <span className="font-semibold text-foreground">{w.partner_name}</span>
                      <span className="ml-1 text-xs text-muted-foreground">{w.login_id}</span>
                    </TableCell>
                    <TableCell className="num whitespace-nowrap text-right font-semibold">{formatWon(w.amount)}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      <span className="font-semibold text-foreground">{w.coin || "USDT"}</span>
                      <p className="text-[11px] text-muted-foreground">{COIN_BY_KEY[w.coin || "USDT"]?.network}</p>
                    </TableCell>
                    <TableCell className="max-w-[220px] break-all font-mono text-xs text-muted-foreground">{w.bank_account || "-"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={WITHDRAWAL_STATUS_CLASSES[w.status]}>
                        {WITHDRAWAL_STATUS_LABELS[w.status] || w.status}
                      </Badge>
                      {w.processed_date ? <p className="mt-1 text-xs text-muted-foreground">{formatDate(w.processed_date)}</p> : null}
                      {w.memo ? <p className="mt-0.5 text-xs text-muted-foreground">{w.memo}</p> : null}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      {w.status === "pending" ? (
                        <div className="flex justify-end gap-1">
                          <Button size="sm" onClick={() => act("complete", w)} disabled={mutation.isPending}>
                            출금 완료
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => act("reject", w)} disabled={mutation.isPending}>
                            거절
                          </Button>
                          <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={() => act("cancel", w)} disabled={mutation.isPending}>
                            취소
                          </Button>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">-</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

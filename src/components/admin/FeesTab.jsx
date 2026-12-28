import { useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { adminCancelManualFee, adminMarkFeePaid, useServerFn } from "@/lib/server-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FEE_STATUS_CLASSES, FEE_STATUS_LABELS, formatDate, formatWon } from "@/lib/format";
import ManualFeeCard from "./ManualFeeCard";
import ExcelDownloadButton from "./ExcelDownloadButton";

// 추천 수당은 발생한 날 밤 12시에 자동으로 지급 완료됩니다. 지급 대기 수당은 관리자만 봅니다.
export default function FeesTab({ fees }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const markFeePaid = useServerFn(adminMarkFeePaid);
  const cancelManual = useServerFn(adminCancelManualFee);
  const refresh = () => {
    queryClient.invalidateQueries();
    router.invalidate();
  };

  const payNow = useMutation({
    mutationFn: (id) => markFeePaid({ data: { id } }),
    onSuccess: () => {
      toast.success("수당을 지금 지급 완료로 처리했습니다.");
      refresh();
    },
    onError: (err) => toast.error(err?.message || "처리에 실패했습니다."),
  });
  const cancel = useMutation({
    mutationFn: (id) => cancelManual({ data: { id } }),
    onSuccess: () => {
      toast.success("관리자 지급 수당을 취소했습니다.");
      refresh();
    },
    onError: (err) => toast.error(err?.message || "취소에 실패했습니다."),
  });

  const pendingTotal = fees.filter((f) => f.status === "pending").reduce((s, f) => s + (Number(f.amount) || 0), 0);

  return (
    <div className="space-y-6">
      <ManualFeeCard />

      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 pb-4">
          <div>
            <p className="label-xs">COMMISSION</p>
            <CardTitle className="mt-1.5 text-base">수당 내역</CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              지급 대기 {formatWon(pendingTotal)} · 오늘 밤 12시에 자동 지급됩니다. 지급 대기 수당은 회원 화면에 보이지 않습니다.
            </p>
          </div>
          <ExcelDownloadButton type="fees" />
        </CardHeader>
        <CardContent>
          {fees.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">발생한 수당이 없습니다.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>발생일</TableHead>
                    <TableHead>구분</TableHead>
                    <TableHead>받는 회원</TableHead>
                    <TableHead>대수</TableHead>
                    <TableHead>매출 회원 / 메모</TableHead>
                    <TableHead className="text-right">매출 금액</TableHead>
                    <TableHead className="text-right">수당</TableHead>
                    <TableHead>상태</TableHead>
                    <TableHead className="text-right">관리</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fees.map((fee) => {
                    const manual = fee.kind === "manual";
                    return (
                      <TableRow key={fee.id}>
                        <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(fee.created_date)}</TableCell>
                        <TableCell className="whitespace-nowrap">{manual ? "관리자 지급" : "추천 수당"}</TableCell>
                        <TableCell className="whitespace-nowrap font-semibold text-foreground">{fee.beneficiary_name}</TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">{fee.level ? `${fee.level}대` : "-"}</TableCell>
                        <TableCell className="text-muted-foreground">{manual ? fee.memo || "-" : fee.source_name}</TableCell>
                        <TableCell className="num whitespace-nowrap text-right text-muted-foreground">{manual ? "-" : formatWon(fee.revenue_amount)}</TableCell>
                        <TableCell className="num whitespace-nowrap text-right">
                          <span className="font-semibold">{formatWon(fee.amount)}</span>
                          {manual ? null : <span className="ml-1 text-xs text-muted-foreground">({fee.rate}%)</span>}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={FEE_STATUS_CLASSES[fee.status]}>
                            {FEE_STATUS_LABELS[fee.status]}
                          </Badge>
                          {fee.status === "paid" && fee.paid_date ? <p className="mt-1 text-xs text-muted-foreground">{formatDate(fee.paid_date)} 지급</p> : null}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right">
                          {fee.status === "pending" ? (
                            <Button size="sm" variant="outline" onClick={() => payNow.mutate(fee.id)} disabled={payNow.isPending}>
                              지금 지급
                            </Button>
                          ) : manual && fee.status === "paid" ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-muted-foreground"
                              onClick={() => window.confirm(`${fee.beneficiary_name}님에게 지급한 ${formatWon(fee.amount)}을 취소할까요?`) && cancel.mutate(fee.id)}
                              disabled={cancel.isPending}
                            >
                              지급 취소
                            </Button>
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

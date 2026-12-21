import { useRouter } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@/lib/server-fns";
import { toast } from "sonner";
import { adminMarkFeePaid } from "@/lib/server-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FEE_STATUS_CLASSES, FEE_STATUS_LABELS, formatDate, formatWon } from "@/lib/format";
import ReferralRateCard from "./ReferralRateCard";

export default function FeesTab({ fees, referralRates }) {
  const router = useRouter();
  const markFeePaid = useServerFn(adminMarkFeePaid);

  const mutation = useMutation({
    mutationFn: (id) => markFeePaid({ data: { id } }),
    onSuccess: () => {
      toast.success("수수료를 지급 완료로 처리했습니다.");
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "처리에 실패했습니다."),
  });

  return (
    <div className="space-y-6">
      <ReferralRateCard referralRates={referralRates} />

      <Card>
        <CardHeader className="pb-4">
          <CardTitle className="text-base">추천 수수료 내역</CardTitle>
        </CardHeader>
        <CardContent>
          {fees.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">발생한 추천 수수료가 없습니다.</p>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>매출일</TableHead>
                    <TableHead>수혜 파트너 (추천인)</TableHead>
                    <TableHead>대수</TableHead>
                    <TableHead>매출 파트너</TableHead>
                    <TableHead className="text-right">매출 금액</TableHead>
                    <TableHead className="text-right">수수료</TableHead>
                    <TableHead>상태</TableHead>
                    <TableHead className="text-right">관리</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fees.map((fee) => (
                    <TableRow key={fee.id}>
                      <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(fee.revenue_date)}</TableCell>
                      <TableCell className="whitespace-nowrap font-semibold text-foreground">{fee.beneficiary_name}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">{fee.level ? `${fee.level}대` : "-"}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">{fee.source_name}</TableCell>
                      <TableCell className="whitespace-nowrap text-right text-muted-foreground">{formatWon(fee.revenue_amount)}</TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        <span className="font-semibold">{formatWon(fee.amount)}</span>
                        <span className="ml-1 text-xs text-muted-foreground">({fee.rate}%)</span>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={FEE_STATUS_CLASSES[fee.status]}>
                          {FEE_STATUS_LABELS[fee.status]}
                        </Badge>
                        {fee.status === "paid" && fee.paid_date && (
                          <p className="mt-1 text-xs text-muted-foreground">{formatDate(fee.paid_date)} 지급</p>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        {fee.status === "pending" ? (
                          <Button size="sm" variant="outline" onClick={() => mutation.mutate(fee.id)} disabled={mutation.isPending}>
                            지급 완료
                          </Button>
                        ) : (
                          <span className="text-xs text-muted-foreground">처리 완료</span>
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
    </div>
  );
}

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatWon } from "@/lib/format";

// 회원에게는 지급 완료된 수당만 옵니다 (지급 대기는 관리자만 봅니다).
export default function FeeTable({ fees }) {
  const total = fees.reduce((sum, f) => sum + (Number(f.amount) || 0), 0);
  return (
    <Card>
      <CardHeader className="pb-3">
        <p className="label-xs">COMMISSION</p>
        <CardTitle className="text-base">내 수당</CardTitle>
        <p className="text-xs text-muted-foreground">추천 수당은 발생한 날 밤 12시에 지급됩니다. 지급 완료 합계 {formatWon(total)}</p>
      </CardHeader>
      <CardContent>
        {fees.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">지급된 수당이 없습니다.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>지급일</TableHead>
                  <TableHead>구분</TableHead>
                  <TableHead>매출 회원</TableHead>
                  <TableHead>대수</TableHead>
                  <TableHead className="text-right">매출 금액</TableHead>
                  <TableHead className="text-right">수당</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fees.map((fee) => {
                  const manual = fee.kind === "manual";
                  return (
                    <TableRow key={fee.id}>
                      <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(fee.paid_date)}</TableCell>
                      <TableCell className="whitespace-nowrap">{manual ? "관리자 지급" : "추천 수당"}</TableCell>
                      <TableCell>{manual ? fee.memo || "-" : fee.source_name}</TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">{fee.level ? `${fee.level}대` : "-"}</TableCell>
                      <TableCell className="num whitespace-nowrap text-right text-muted-foreground">{manual ? "-" : formatWon(fee.revenue_amount)}</TableCell>
                      <TableCell className="num whitespace-nowrap text-right font-semibold text-lime">{formatWon(fee.amount)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

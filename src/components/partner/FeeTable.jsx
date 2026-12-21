import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FEE_STATUS_CLASSES, FEE_STATUS_LABELS, formatDate, formatWon } from "@/lib/format";

export default function FeeTable({ fees }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">내 추천 수수료</CardTitle>
      </CardHeader>
      <CardContent>
        {fees.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">발생한 추천 수수료가 없습니다.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>매출일</TableHead>
                  <TableHead>추천 파트너</TableHead>
                  <TableHead>대수</TableHead>
                  <TableHead className="text-right">매출 금액</TableHead>
                  <TableHead className="text-right">수수료</TableHead>
                  <TableHead>상태</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fees.map((fee) => (
                  <TableRow key={fee.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(fee.revenue_date)}</TableCell>
                    <TableCell>{fee.source_name}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{fee.level ? `${fee.level}대` : "-"}</TableCell>
                    <TableCell className="whitespace-nowrap text-right text-muted-foreground">{formatWon(fee.revenue_amount)}</TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      <span className="font-semibold">{formatWon(fee.amount)}</span>
                      <span className="ml-1 text-xs text-muted-foreground">({fee.rate}%)</span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={FEE_STATUS_CLASSES[fee.status]}>
                        {FEE_STATUS_LABELS[fee.status]}
                      </Badge>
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

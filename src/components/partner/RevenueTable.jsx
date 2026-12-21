import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatWon } from "@/lib/format";

export default function RevenueTable({ revenues }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">내 물류 매출 내역</CardTitle>
      </CardHeader>
      <CardContent>
        {revenues.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">등록된 물류 매출이 없습니다.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>매출일</TableHead>
                  <TableHead>내용</TableHead>
                  <TableHead className="text-right">금액</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {revenues.map((revenue) => (
                  <TableRow key={revenue.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(revenue.revenue_date)}</TableCell>
                    <TableCell>{revenue.description || "-"}</TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold">{formatWon(revenue.amount)}</TableCell>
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

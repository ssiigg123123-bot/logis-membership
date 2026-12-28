import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatWon } from "@/lib/format";

export function DividendCell({ dividend }) {
  if (!dividend) return "-";
  return (
    <span className="num">
      {formatWon(dividend.paid)} <span className="text-weak">/ {formatWon(dividend.cap)}</span>
      {dividend.completed ? <span className="ml-1 text-xs text-lime">완료</span> : null}
    </span>
  );
}

export default function RevenueTable({ revenues }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <p className="label-xs">REVENUE · DIVIDEND</p>
        <CardTitle className="text-base">내 매출 · 배당금</CardTitle>
        <p className="text-xs text-muted-foreground">매출 당일부터 매일 밤 12시에 배당금이 지급되고, 매출 금액의 300%가 되면 멈춥니다.</p>
      </CardHeader>
      <CardContent>
        {revenues.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">등록된 매출이 없습니다.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>매출일</TableHead>
                  <TableHead className="text-right">금액</TableHead>
                  <TableHead className="text-right">일 배당금</TableHead>
                  <TableHead className="text-right">누적 배당금 / 한도</TableHead>
                  <TableHead>내용</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {revenues.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(r.revenue_date)}</TableCell>
                    <TableCell className="num whitespace-nowrap text-right font-semibold">{formatWon(r.amount)}</TableCell>
                    <TableCell className="num whitespace-nowrap text-right">{formatWon(r.dividend?.today ?? 0)}</TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      <DividendCell dividend={r.dividend} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">{r.description || "-"}</TableCell>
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

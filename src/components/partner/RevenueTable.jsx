import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatWon } from "@/lib/format";
import { Image } from "@/components/ui/image";

const TITLE_IMAGE_URL =
  "https://media.base44.com/images/public/6b28d88a3f9093754285e762/1d851dd14b380f8e058e1c7a13961462_generated_23a87bca.png";

export default function RevenueTable({ revenues }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">
          <Image
            src={TITLE_IMAGE_URL}
            alt="내 매출 내역"
            className="block h-14 w-56 rounded-md"
            focalPointX={0.5}
            focalPointY={0.48}
          />
        </CardTitle>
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
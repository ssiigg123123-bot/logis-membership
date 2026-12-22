import { PencilLine, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatWon } from "@/lib/format";

export default function PackageListCard({ packages, onCreate, onEdit, onDelete }) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3 pb-4">
        <CardTitle className="text-base">패키지 목록</CardTitle>
        <Button size="sm" onClick={onCreate}>
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          패키지 등록
        </Button>
      </CardHeader>
      <CardContent>
        {packages.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">등록된 패키지가 없습니다.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>패키지 이름</TableHead>
                  <TableHead className="text-right">가격</TableHead>
                  <TableHead>설명</TableHead>
                  <TableHead className="text-right">관리</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {packages.map((pkg) => (
                  <TableRow key={pkg.id}>
                    <TableCell className="whitespace-nowrap font-semibold text-foreground">{pkg.name}</TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold">{formatWon(pkg.price)}</TableCell>
                    <TableCell className="max-w-md whitespace-pre-line text-muted-foreground">{pkg.description || "-"}</TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      <Button variant="ghost" size="icon" onClick={() => onEdit(pkg)} aria-label="패키지 수정">
                        <PencilLine className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => onDelete(pkg)}
                        aria-label="패키지 삭제"
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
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
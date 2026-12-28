import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@/lib/server-fns";
import { PencilLine, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { adminDeleteRevenue, listAdminPartners } from "@/lib/server-fns";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatWon } from "@/lib/format";
import { DividendCell } from "@/components/partner/RevenueTable";
import RevenueDialog from "./RevenueDialog";

export default function RevenueTab({ revenues }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const listPartners = useServerFn(listAdminPartners);
  const removeRevenue = useServerFn(adminDeleteRevenue);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const { data: activePartners = [] } = useQuery({
    queryKey: ["admin-partners", "", "active"],
    queryFn: () => listPartners({ data: { search: "", status: "active" } }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => removeRevenue({ data: { id } }),
    onSuccess: () => {
      toast.success("매출을 삭제했습니다.");
      setDeleting(null);
      queryClient.invalidateQueries();
      router.invalidate();
    },
    onError: (err) => {
      toast.error(err?.message || "삭제에 실패했습니다.");
      setDeleting(null);
    },
  });

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(revenue) {
    setEditing(revenue);
    setDialogOpen(true);
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between gap-3 pb-4">
        <CardTitle className="text-base">매출 내역</CardTitle>
        <Button size="sm" onClick={openCreate}>
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          매출 등록
        </Button>
      </CardHeader>
      <CardContent>
        {revenues.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">등록된 매출이 없습니다.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>매출일</TableHead>
                  <TableHead>회원</TableHead>
                  <TableHead>내용</TableHead>
                  <TableHead className="text-right">금액</TableHead>
                  <TableHead className="text-right">일 배당금</TableHead>
                  <TableHead className="text-right">누적 배당금 / 한도</TableHead>
                  <TableHead className="text-right">관리</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {revenues.map((revenue) => (
                  <TableRow key={revenue.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(revenue.revenue_date)}</TableCell>
                    <TableCell className="whitespace-nowrap font-semibold text-foreground">{revenue.partner_name}</TableCell>
                    <TableCell>{revenue.description || "-"}</TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold">{formatWon(revenue.amount)}</TableCell>
                    <TableCell className="num whitespace-nowrap text-right">{formatWon(revenue.dividend?.today ?? 0)}</TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      <DividendCell dividend={revenue.dividend} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      <Button variant="ghost" size="icon" onClick={() => openEdit(revenue)} aria-label="매출 수정">
                        <PencilLine className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => setDeleting(revenue)} aria-label="매출 삭제" className="text-muted-foreground hover:text-destructive">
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

      <RevenueDialog open={dialogOpen} onOpenChange={setDialogOpen} revenue={editing} partners={activePartners} />

      <AlertDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>매출 기록을 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting ? `${deleting.partner_name} · ${formatDate(deleting.revenue_date)} · ${formatWon(deleting.amount)}` : ""}
              {" "}삭제하면 연결된 지급 대기 추천 수당도 함께 삭제됩니다. 지급 완료된 수당이 연결된 매출은 삭제할 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && deleteMutation.mutate(deleting.id)}>삭제</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
import { useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@/lib/server-fns";
import { Check, TrendingUp, X } from "lucide-react";
import { toast } from "sonner";
import { adminCancelPackageOrder, adminRegisterOrderRevenue, adminUpdatePackageOrder } from "@/lib/server-fns";
import ExcelDownloadButton from "./ExcelDownloadButton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, formatWon, PACKAGE_ORDER_STATUS_CLASSES, PACKAGE_ORDER_STATUS_LABELS } from "@/lib/format";

export default function PackageOrdersCard({ orders }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const updateOrder = useServerFn(adminUpdatePackageOrder);
  const mutation = useMutation({
    mutationFn: (id) => updateOrder({ data: { id, status: "confirmed" } }),
    onSuccess: () => {
      toast.success("처리 완료했습니다. 주문 금액이 오늘 매출로 등록되었습니다.");
      queryClient.invalidateQueries();
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "상태 변경에 실패했습니다."),
  });
  const registerRevenue = useServerFn(adminRegisterOrderRevenue);
  const registerMutation = useMutation({
    mutationFn: (id) => registerRevenue({ data: { id } }),
    onSuccess: () => {
      toast.success("주문 금액을 오늘 매출로 등록했습니다.");
      queryClient.invalidateQueries();
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "매출 등록에 실패했습니다."),
  });
  const cancelOrder = useServerFn(adminCancelPackageOrder);
  const cancelMutation = useMutation({
    mutationFn: (id) => cancelOrder({ data: { id } }),
    onSuccess: () => {
      toast.success("구매 신청을 취소했습니다.");
      queryClient.invalidateQueries();
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "취소에 실패했습니다."),
  });

  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 pb-4">
        <div>
          <p className="label-xs">PACKAGE ORDERS</p>
          <CardTitle className="mt-1.5 text-base">구매 신청 내역 (입금 확인)</CardTitle>
        </div>
        <ExcelDownloadButton type="orders" />
      </CardHeader>
      <CardContent>
        {orders.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">접수된 구매 신청이 없습니다.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>신청일</TableHead>
                  <TableHead>회원</TableHead>
                  <TableHead>아이디</TableHead>
                  <TableHead>패키지</TableHead>
                  <TableHead className="text-right">가격</TableHead>
                  <TableHead>상태</TableHead>
                  <TableHead className="text-right">관리</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(order.created_date)}</TableCell>
                    <TableCell className="whitespace-nowrap font-semibold text-foreground">{order.partner_name}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{order.login_id || "-"}</TableCell>
                    <TableCell>{order.package_name}</TableCell>
                    <TableCell className="whitespace-nowrap text-right font-semibold">{formatWon(order.price)}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={PACKAGE_ORDER_STATUS_CLASSES[order.status]}>
                        {PACKAGE_ORDER_STATUS_LABELS[order.status] || order.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">
                      {order.status === "pending" ? (
                        <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            window.confirm(
                              `${order.partner_name}님의 ${order.package_name}(${formatWon(order.price)})을 처리 완료할까요?\n오늘 날짜 매출로 등록되어 배당금과 추천 수당이 생기고, 되돌릴 수 없습니다.`,
                            ) && mutation.mutate(order.id)
                          }
                          disabled={mutation.isPending}
                        >
                          <Check className="mr-1 h-4 w-4" aria-hidden="true" />
                          처리 완료
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="ml-1 text-muted-foreground"
                          onClick={() => window.confirm(`${order.partner_name}님의 ${order.package_name} 신청을 취소할까요?`) && cancelMutation.mutate(order.id)}
                          disabled={cancelMutation.isPending}
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                          취소
                        </Button>
                        </>
                      ) : order.status === "confirmed" && !order.revenue_id ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            window.confirm(
                              `${order.partner_name}님의 ${order.package_name}(${formatWon(order.price)})을 오늘 날짜 매출로 등록할까요?\n배당금과 추천 수당이 생기고, 되돌릴 수 없습니다.`,
                            ) && registerMutation.mutate(order.id)
                          }
                          disabled={registerMutation.isPending}
                        >
                          <TrendingUp className="mr-1 h-4 w-4" aria-hidden="true" />
                          매출 등록
                        </Button>
                      ) : order.status === "confirmed" ? (
                        <span className="text-xs text-muted-foreground">매출 등록됨</span>
                      ) : (
                        <span className="text-sm text-muted-foreground">-</span>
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
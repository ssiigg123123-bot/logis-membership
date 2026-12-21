import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@/lib/server-fns";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { adminCreateRevenue, adminUpdateRevenue } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatWon, todayKst } from "@/lib/format";

export default function RevenueDialog({ open, onOpenChange, revenue, partners }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const createRevenue = useServerFn(adminCreateRevenue);
  const updateRevenue = useServerFn(adminUpdateRevenue);
  const isEdit = Boolean(revenue);
  const [form, setForm] = useState({ partner_id: "", revenue_date: "", amount: "", description: "" });

  useEffect(() => {
    if (!open) return;
    if (revenue) {
      setForm({
        partner_id: revenue.partner_id || "",
        revenue_date: revenue.revenue_date || todayKst(),
        amount: String(revenue.amount ?? ""),
        description: revenue.description || "",
      });
    } else {
      setForm({ partner_id: "", revenue_date: todayKst(), amount: "", description: "" });
    }
  }, [open, revenue]);

  const mutation = useMutation({
    mutationFn: (payload) => (isEdit ? updateRevenue({ data: { id: revenue.id, ...payload } }) : createRevenue({ data: payload })),
    onSuccess: (result) => {
      if (isEdit) {
        toast.success("물류 매출을 수정했습니다.");
      } else if (result?.fees?.length) {
        const totalFee = result.fees.reduce((sum, fee) => sum + Number(fee.amount || 0), 0);
        toast.success(`물류 매출을 등록했습니다. 추천 수수료 ${formatWon(totalFee)}이(가) 발생했습니다.`);
      } else {
        toast.success("물류 매출을 등록했습니다.");
      }
      onOpenChange(false);
      queryClient.invalidateQueries();
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "저장에 실패했습니다."),
  });

  function submit(event) {
    event.preventDefault();
    const amount = Number(String(form.amount).replaceAll(",", ""));
    if (!isEdit && !form.partner_id) {
      toast.error("파트너를 선택해 주세요.");
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("금액을 0보다 크게 입력해 주세요.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.revenue_date)) {
      toast.error("매출일을 선택해 주세요.");
      return;
    }
    mutation.mutate({
      partner_id: form.partner_id,
      revenue_date: form.revenue_date,
      amount: Math.round(amount),
      description: form.description.trim(),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "물류 매출 수정" : "물류 매출 등록"}</DialogTitle>
          <DialogDescription>
            {isEdit ? "지급 대기 중인 추천 수수료는 새 금액에 맞춰 자동으로 다시 계산됩니다." : "추천인이 있는 파트너의 매출을 등록하면 1~20대 추천 수수료가 자동 계산됩니다."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="revenue-partner">파트너</Label>
            {isEdit ? (
              <Input id="revenue-partner" value={revenue?.partner_name || ""} disabled />
            ) : partners.length === 0 ? (
              <p className="rounded-lg border border-dashed border-border bg-muted/40 p-3 text-sm text-muted-foreground">
                승인된 파트너가 없습니다. 먼저 파트너 관리에서 파트너를 승인해 주세요.
              </p>
            ) : (
              <Select value={form.partner_id} onValueChange={(value) => setForm({ ...form, partner_id: value })}>
                <SelectTrigger id="revenue-partner">
                  <SelectValue placeholder="파트너 선택" />
                </SelectTrigger>
                <SelectContent>
                  {partners.map((partner) => (
                    <SelectItem key={partner.id} value={partner.id}>
                      {partner.name} ({partner.referral_code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="revenue-date">매출일</Label>
              <Input id="revenue-date" type="date" value={form.revenue_date} onChange={(e) => setForm({ ...form, revenue_date: e.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="revenue-amount">금액 (원)</Label>
              <Input
                id="revenue-amount"
                type="number"
                min="1"
                step="1"
                inputMode="numeric"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0"
                required
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="revenue-description">내용</Label>
            <Input
              id="revenue-description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              maxLength={200}
              placeholder="예: 12월 화물 운송 매출"
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              취소
            </Button>
            <Button type="submit" disabled={mutation.isPending || (!isEdit && partners.length === 0)}>
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              {isEdit ? "수정" : "등록"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

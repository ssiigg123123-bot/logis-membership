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
import { formatWon, todayKst } from "@/lib/format";

export default function RevenueDialog({ open, onOpenChange, revenue, partners }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const createRevenue = useServerFn(adminCreateRevenue);
  const updateRevenue = useServerFn(adminUpdateRevenue);
  const isEdit = Boolean(revenue);
  const [form, setForm] = useState({ login_id: "", revenue_date: "", amount: "", description: "" });
  const typedId = form.login_id.trim().replace(/^@+/, "").toLowerCase();
  const matched = typedId ? (partners || []).find((partner) => (partner.login_id || "").toLowerCase() === typedId) : null;

  useEffect(() => {
    if (!open) return;
    if (revenue) {
      setForm({
        login_id: "",
        revenue_date: revenue.revenue_date || todayKst(),
        amount: String(revenue.amount ?? ""),
        description: revenue.description || "",
      });
    } else {
      setForm({ login_id: "", revenue_date: todayKst(), amount: "", description: "" });
    }
  }, [open, revenue]);

  const mutation = useMutation({
    mutationFn: (payload) => (isEdit ? updateRevenue({ data: { id: revenue.id, ...payload } }) : createRevenue({ data: payload })),
    onSuccess: (result) => {
      if (isEdit) {
        toast.success("매출을 수정했습니다.");
      } else if (result?.fees?.length) {
        const totalFee = result.fees.reduce((sum, fee) => sum + Number(fee.amount || 0), 0);
        toast.success(`매출을 등록했습니다. 추천 수수료 ${formatWon(totalFee)}이(가) 발생했습니다.`);
      } else {
        toast.success("매출을 등록했습니다.");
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
    if (!isEdit && !typedId) {
      toast.error("파트너 아이디를 입력해 주세요.");
      return;
    }
    if (!isEdit && !matched) {
      toast.error("입력한 아이디의 활동 중인 파트너를 찾을 수 없습니다.");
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
      partner_id: isEdit ? revenue.partner_id : matched.id,
      revenue_date: form.revenue_date,
      amount: Math.round(amount),
      description: form.description.trim(),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "매출 수정" : "매출 등록"}</DialogTitle>
          <DialogDescription>
            {isEdit ? "지급 대기 중인 추천 수수료는 새 금액에 맞춰 자동으로 다시 계산됩니다." : "추천인이 있는 파트너의 매출을 등록하면 1~20대 추천 수수료가 자동 계산됩니다."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="revenue-partner">{isEdit ? "파트너" : "파트너 아이디"}</Label>
            {isEdit ? (
              <Input id="revenue-partner" value={revenue?.partner_name || ""} disabled />
            ) : (
              <>
                <Input
                  id="revenue-partner"
                  value={form.login_id}
                  onChange={(e) => setForm({ ...form, login_id: e.target.value })}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={40}
                  required
                />
                {typedId ? (
                  matched ? (
                    <p className="text-xs text-emerald-700">{matched.name} ({matched.login_id})</p>
                  ) : (
                    <p className="text-xs text-destructive">활동 중인 파트너 중에 이 아이디가 없습니다.</p>
                  )
                ) : null}
              </>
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
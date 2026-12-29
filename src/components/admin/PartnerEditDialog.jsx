import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@/lib/server-fns";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { adminUpdatePartner } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PARTNER_STATUS_LABELS, formatDate } from "@/lib/format";
import MemberLoginCard from "./MemberLoginCard";
import BankChangePanel from "./BankChangePanel";
import { COINS } from "@/lib/coins";

export default function PartnerEditDialog({ partner: initialPartner, open, onOpenChange }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const updatePartner = useServerFn(adminUpdatePartner);
  const [partner, setPartner] = useState(initialPartner);
  const [form, setForm] = useState({ name: "", phone: "", telegram_id: "", bank_account: "", bnb_address: "", status: "pending", memo: "" });

  useEffect(() => {
    if (open) setPartner(initialPartner);
  }, [open, initialPartner]);

  useEffect(() => {
    if (open && partner) {
      setForm({
        name: partner.name || "",
        phone: partner.phone || "",
        telegram_id: partner.telegram_id || "",
        bank_account: partner.bank_account || "",
        bnb_address: partner.bnb_address || "",
        status: partner.status || "pending",
        memo: partner.memo || "",
      });
    }
  }, [open, partner]);

  const mutation = useMutation({
    mutationFn: (values) => updatePartner({ data: { id: partner.id, ...values } }),
    onSuccess: () => {
      toast.success("회원 정보를 저장했습니다.");
      onOpenChange(false);
      queryClient.invalidateQueries({ queryKey: ["admin-partners"] });
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "저장에 실패했습니다."),
  });

  function submit(event) {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error("이름을 입력해 주세요.");
      return;
    }
    mutation.mutate(form);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>회원 정보</DialogTitle>
          <DialogDescription>
            {partner?.login_id ? `아이디 ${partner.login_id}` : partner?.user_email || "로그인 아이디 없음"}
            {partner?.telegram_id ? ` · 텔레그램 @${partner.telegram_id}` : ""}
          </DialogDescription>
        </DialogHeader>

        <dl className="grid grid-cols-2 gap-3 rounded-xl border border-border bg-muted/40 p-4 text-sm">
          <div>
            <dt className="text-muted-foreground">추천 코드</dt>
            <dd className="mt-0.5 font-mono font-semibold text-foreground">{partner?.login_id || "-"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">추천인</dt>
            <dd className="mt-0.5 font-semibold text-foreground">{partner?.referrer_name || "-"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">가입일</dt>
            <dd className="mt-0.5 font-semibold text-foreground">{formatDate(partner?.created_date)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">직접 추천 수</dt>
            <dd className="mt-0.5 font-semibold text-foreground">{partner?.referral_count ?? "-"}명</dd>
          </div>
        </dl>

        {partner && <MemberLoginCard partner={partner} />}
        {partner && (
          <BankChangePanel
            partner={partner}
            onReviewed={(updated) => {
              setPartner(updated);
              setForm((prev) => ({ ...prev, bank_account: updated.bank_account || "", bnb_address: updated.bnb_address || "" }));
              router.invalidate();
            }}
          />
        )}

        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="admin-partner-name">이름</Label>
              <Input id="admin-partner-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={50} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-partner-status">상태</Label>
              <Select value={form.status} onValueChange={(value) => setForm({ ...form, status: value })}>
                <SelectTrigger id="admin-partner-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(PARTNER_STATUS_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="admin-partner-phone">전화번호</Label>
            <Input id="admin-partner-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} maxLength={30} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="admin-partner-telegram">텔레그램 아이디</Label>
            <Input id="admin-partner-telegram" value={form.telegram_id} onChange={(e) => setForm({ ...form, telegram_id: e.target.value })} maxLength={33} placeholder="@ 없이 입력" />
          </div>
          {COINS.map((c) => (
            <div key={c.key} className="space-y-2">
              <Label htmlFor={`admin-partner-addr-${c.key}`}>
                {c.label} 출금 주소 <span className="font-normal text-muted-foreground">({c.network} · 직접 수정 시 이력에 기록됩니다)</span>
              </Label>
              <Input
                id={`admin-partner-addr-${c.key}`}
                value={form[c.field]}
                onChange={(e) => setForm({ ...form, [c.field]: e.target.value })}
                maxLength={120}
                placeholder={c.placeholder}
                spellCheck={false}
                className="font-mono text-sm"
              />
            </div>
          ))}
          <div className="space-y-2">
            <Label htmlFor="admin-partner-memo">메모</Label>
            <Textarea id="admin-partner-memo" value={form.memo} onChange={(e) => setForm({ ...form, memo: e.target.value })} maxLength={300} rows={2} placeholder="관리자만 확인할 메모" />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              취소
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              저장
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { Landmark, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { adminUpdateDepositAccount, useServerFn } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const EMPTY = { bank: "", account_number: "", holder: "", note: "" };

// 회원의 패키지 구매 화면에 보여줄 입금 계좌
export default function DepositAccountEditor({ account }) {
  const router = useRouter();
  const save = useServerFn(adminUpdateDepositAccount);
  const [form, setForm] = useState({ ...EMPTY, ...(account || {}) });
  useEffect(() => setForm({ ...EMPTY, ...(account || {}) }), [account]);

  const mutation = useMutation({
    mutationFn: () => save({ data: form }),
    onSuccess: () => {
      toast.success("입금처 안내를 저장했습니다.");
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "저장에 실패했습니다."),
  });

  const field = (key, label) => (
    <div className="space-y-1.5">
      <Label htmlFor={`deposit-${key}`}>{label}</Label>
      <Input id={`deposit-${key}`} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} maxLength={60} />
    </div>
  );

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="label-xs">DEPOSIT ACCOUNT</p>
          <p className="mt-1.5 text-base font-bold text-foreground">입금처 안내</p>
          <p className="mt-1 text-xs text-weak">회원의 패키지 구매 화면에 보입니다.</p>
        </div>
        <span className="icon-chip">
          <Landmark className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <form
        className="mt-4 grid gap-3 sm:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
      >
        {field("bank", "은행")}
        {field("account_number", "계좌번호")}
        {field("holder", "예금주")}
        <div className="space-y-1.5 sm:col-span-3">
          <Label htmlFor="deposit-note">안내 문구 (선택)</Label>
          <Textarea id="deposit-note" rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} maxLength={300} />
        </div>
        <div className="flex justify-end sm:col-span-3">
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
            저장
          </Button>
        </div>
      </form>
    </Card>
  );
}

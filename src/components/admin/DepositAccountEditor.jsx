import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { Landmark, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { adminUpdateDepositAccount, useServerFn } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

const EMPTY = { bank: "", account_number: "", holder: "", note: "" };

// 회원의 패키지 구매 화면에 보여줄 입금 계좌
export default function DepositAccountEditor({ account }) {
  const router = useRouter();
  const save = useServerFn(adminUpdateDepositAccount);
  const [form, setForm] = useState({ ...EMPTY, ...(account || {}) });
  useEffect(() => setForm({ ...EMPTY, ...(account || {}) }), [account]);

  const mutation = useMutation({
    mutationFn: () => save({ data: { bank: "", account_number: "", holder: "", note: form.note } }),
    onSuccess: () => {
      toast.success("입금처 안내를 저장했습니다.");
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "저장에 실패했습니다."),
  });

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="label-xs">DEPOSIT ACCOUNT</p>
          <p className="mt-1.5 text-base font-bold text-foreground">입금 안내</p>
          <p className="mt-1 text-xs text-weak">적은 내용이 회원의 패키지 구매 화면에 그대로 보입니다.</p>
        </div>
        <span className="icon-chip">
          <Landmark className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <form
        className="mt-4 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
      >
        <Textarea
          id="deposit-note"
          aria-label="입금 안내"
          rows={5}
          value={form.note}
          onChange={(e) => setForm({ ...form, note: e.target.value })}
          maxLength={300}
        />
        <div className="flex justify-end">
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
            저장
          </Button>
        </div>
      </form>
    </Card>
  );
}

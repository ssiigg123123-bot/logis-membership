import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@/lib/server-fns";
import { useMutation } from "@tanstack/react-query";
import { Clock, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { changeMyPassword, updateMyPartner } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { COINS, validateAddress } from "@/lib/coins";

const EMPTY_PW = { current_password: "", new_password: "", confirm: "" };

export default function PartnerProfileDialog({ open, onOpenChange, partner }) {
  const router = useRouter();
  const update = useServerFn(updateMyPartner);
  const changePassword = useServerFn(changeMyPassword);
  const [form, setForm] = useState({ name: "", phone: "", telegram_id: "", bank_account: "", bnb_address: "" });
  const [pw, setPw] = useState(EMPTY_PW);

  useEffect(() => {
    if (open) {
      setForm({
        name: partner.name || "",
        phone: partner.phone || "",
        telegram_id: partner.telegram_id || "",
        bank_account: partner.bank_account || "",
        bnb_address: partner.bnb_address || "",
      });
      setPw(EMPTY_PW);
    }
  }, [open, partner]);

  const mutation = useMutation({
    mutationFn: (values) => update({ data: values }),
    onSuccess: (result) => {
      if (result?.bankStatus === "requested") toast.success("저장했습니다. 출금 주소 변경은 관리자 승인 후 반영됩니다.");
      else toast.success("내 정보를 저장했습니다.");
      onOpenChange(false);
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "저장에 실패했습니다."),
  });

  const pwMutation = useMutation({
    mutationFn: (values) => changePassword({ data: values }),
    onSuccess: () => {
      toast.success("비밀번호를 변경했습니다. 다른 기기에서는 로그아웃됩니다.");
      setPw(EMPTY_PW);
    },
    onError: (err) => toast.error(err?.message || "비밀번호를 바꾸지 못했습니다."),
  });

  function submit(event) {
    event.preventDefault();
    if (!form.name.trim()) {
      toast.error("이름을 입력해 주세요.");
      return;
    }
    for (const c of COINS) {
      const value = form[c.field].trim();
      // 예전에 적어 둔 값을 그대로 두면 검사하지 않습니다.
      if (value === (partner[c.field] || "")) continue;
      const problem = validateAddress(c.key, value);
      if (problem) {
        toast.error(problem);
        return;
      }
    }
    mutation.mutate({ ...form, bank_account: form.bank_account.trim(), bnb_address: form.bnb_address.trim() });
  }

  function submitPassword(event) {
    event.preventDefault();
    if (pw.new_password !== pw.confirm) {
      toast.error("새 비밀번호 확인이 일치하지 않습니다.");
      return;
    }
    pwMutation.mutate({ current_password: pw.current_password, new_password: pw.new_password });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>내 정보 수정</DialogTitle>
          <DialogDescription>아이디 {partner.login_id} · 연락처와 출금 주소를 최신 정보로 유지해 주세요.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="profile-name">이름</Label>
            <Input id="profile-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={50} required />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="profile-phone">전화번호</Label>
              <Input id="profile-phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} maxLength={20} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="profile-telegram">텔레그램 아이디</Label>
              <Input id="profile-telegram" value={form.telegram_id} onChange={(e) => setForm({ ...form, telegram_id: e.target.value })} maxLength={33} placeholder="@ 없이 입력" required />
            </div>
          </div>
          <div className="space-y-3">
            <p className="text-sm font-semibold text-foreground">출금 주소</p>
            {COINS.map((c) => {
              const pending = partner[c.pending] || "";
              return (
                <div key={c.key} className="space-y-1.5">
                  <Label htmlFor={`profile-addr-${c.key}`}>
                    {c.label} <span className="font-normal text-muted-foreground">({c.network})</span>
                  </Label>
                  <Input
                    id={`profile-addr-${c.key}`}
                    value={form[c.field]}
                    onChange={(e) => setForm({ ...form, [c.field]: e.target.value })}
                    maxLength={120}
                    placeholder={c.placeholder}
                    autoComplete="off"
                    spellCheck={false}
                    className="font-mono text-sm"
                  />
                  {pending ? (
                    <p className="flex items-start gap-1.5 rounded-md bg-amber-50 p-2 text-xs text-amber-800">
                      <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span className="break-all">변경 요청한 주소 “{pending}”가 관리자 승인을 기다리고 있습니다.</span>
                    </p>
                  ) : null}
                </div>
              );
            })}
            <p className="text-xs text-muted-foreground">
              처음 등록하는 주소는 바로 저장되고, 등록된 주소를 바꾸면 관리자 승인 후 반영됩니다. 네트워크가 다르면 받을 수 없으니 꼭 확인해 주세요.
            </p>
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

        <Separator />

        <form onSubmit={submitPassword} className="space-y-3">
          <p className="text-sm font-semibold text-foreground">비밀번호 변경</p>
          <Input type="password" autoComplete="current-password" placeholder="현재 비밀번호" value={pw.current_password} onChange={(e) => setPw({ ...pw, current_password: e.target.value })} maxLength={64} required />
          <Input type="password" autoComplete="new-password" placeholder="새 비밀번호 (영문+숫자 8자 이상)" value={pw.new_password} onChange={(e) => setPw({ ...pw, new_password: e.target.value })} maxLength={64} required />
          <Input type="password" autoComplete="new-password" placeholder="새 비밀번호 확인" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} maxLength={64} required />
          <Button type="submit" variant="outline" className="w-full" disabled={pwMutation.isPending}>
            {pwMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            비밀번호 변경
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

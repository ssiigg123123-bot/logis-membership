import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@/lib/server-fns";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { adminCreatePartner, adminListReferralOptions } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { PARTNER_STATUS_LABELS } from "@/lib/format";
import { COINS } from "@/lib/coins";

const EMPTY_FORM = {
  login_id: "",
  password: "",
  name: "",
  phone: "",
  telegram_id: "",
  bank_account: "",
  bnb_address: "",
  referral_code: "",
  status: "active",
  memo: "",
};

export default function PartnerCreateDialog() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const createPartner = useServerFn(adminCreatePartner);
  const listOptions = useServerFn(adminListReferralOptions);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: referralOptions = [] } = useQuery({
    queryKey: ["referral-options"],
    queryFn: () => listOptions(),
    enabled: open,
  });

  const mutation = useMutation({
    mutationFn: (values) => createPartner({ data: values }),
    onSuccess: () => {
      toast.success("회원을 생성했습니다.");
      setOpen(false);
      setForm(EMPTY_FORM);
      queryClient.invalidateQueries({ queryKey: ["admin-partners"] });
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "회원 생성에 실패했습니다."),
  });

  function onOpenChange(nextOpen) {
    if (mutation.isPending) return;
    setOpen(nextOpen);
    if (!nextOpen) setForm(EMPTY_FORM);
  }

  function submit(event) {
    event.preventDefault();
    if (!/^[a-z][a-z0-9_]{3,19}$/.test(form.login_id.trim().toLowerCase())) {
      toast.error("아이디는 영문 소문자로 시작하는 4~20자(영문 소문자·숫자·_)로 입력해 주세요.");
      return;
    }
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      toast.error("초기 비밀번호는 영문과 숫자를 포함해 8자 이상으로 입력해 주세요.");
      return;
    }
    if (!form.name.trim()) {
      toast.error("이름을 입력해 주세요.");
      return;
    }
    mutation.mutate({
      ...form,
      login_id: form.login_id.trim().toLowerCase(),
      name: form.name.trim(),
      referral_code: form.referral_code.trim(),
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="mr-1.5 h-4 w-4" aria-hidden="true" />
          회원 추가
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>회원 생성</DialogTitle>
          <DialogDescription>
            회원과 로그인 계정을 함께 만듭니다. 생성 후 아이디와 초기 비밀번호를 회원에게 전달해 주세요.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="create-partner-login">
                아이디 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="create-partner-login"
                value={form.login_id}
                onChange={(e) => setForm({ ...form, login_id: e.target.value.toLowerCase() })}
                placeholder="영문 소문자·숫자 4~20자"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={20}
                disabled={mutation.isPending}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-partner-password">
                초기 비밀번호 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="create-partner-password"
                type="text"
                autoComplete="off"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="영문+숫자 8자 이상"
                maxLength={64}
                disabled={mutation.isPending}
                required
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="create-partner-name">
                이름 <span className="text-destructive">*</span>
              </Label>
              <Input
                id="create-partner-name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="홍길동"
                maxLength={50}
                disabled={mutation.isPending}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-partner-telegram">텔레그램 아이디</Label>
              <Input
                id="create-partner-telegram"
                value={form.telegram_id}
                onChange={(e) => setForm({ ...form, telegram_id: e.target.value })}
                placeholder="@ 없이 입력"
                maxLength={33}
                disabled={mutation.isPending}
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="create-partner-status">상태</Label>
              <Select value={form.status} onValueChange={(value) => setForm({ ...form, status: value })} disabled={mutation.isPending}>
                <SelectTrigger id="create-partner-status">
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
            <div className="space-y-2">
              <Label htmlFor="create-partner-phone">연락처</Label>
              <Input
                id="create-partner-phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="010-0000-0000"
                maxLength={30}
                disabled={mutation.isPending}
              />
            </div>
          </div>
          {COINS.map((c) => (
            <div key={c.key} className="space-y-2">
              <Label htmlFor={`create-partner-addr-${c.key}`}>
                {c.label} 출금 주소 <span className="font-normal text-muted-foreground">({c.network} · 선택)</span>
              </Label>
              <Input
                id={`create-partner-addr-${c.key}`}
                value={form[c.field]}
                onChange={(e) => setForm({ ...form, [c.field]: e.target.value })}
                placeholder={c.placeholder}
                maxLength={120}
                spellCheck={false}
                className="font-mono text-sm"
                disabled={mutation.isPending}
              />
            </div>
          ))}
          <div className="space-y-2">
            <Label htmlFor="create-partner-ref">추천인 (선택)</Label>
            <Select
              value={form.referral_code || "none"}
              onValueChange={(value) => setForm({ ...form, referral_code: value === "none" ? "" : value })}
              disabled={mutation.isPending}
            >
              <SelectTrigger id="create-partner-ref">
                <SelectValue placeholder="추천인을 선택해 주세요" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">선택 안 함</SelectItem>
                {referralOptions.map((option) => (
                  <SelectItem key={option.id} value={option.login_id}>
                    {option.name} ({option.login_id})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="create-partner-memo">메모</Label>
            <Textarea
              id="create-partner-memo"
              value={form.memo}
              onChange={(e) => setForm({ ...form, memo: e.target.value })}
              maxLength={300}
              rows={2}
              placeholder="관리자만 확인할 메모"
              disabled={mutation.isPending}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
              취소
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              생성
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { changeMyPassword } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// 관리자 비밀번호 규칙: 영문+숫자 8~64자 (서버도 같은 규칙으로 확인합니다)
const passwordOk = (value) => value.length >= 8 && value.length <= 64 && /[A-Za-z]/.test(value) && /[0-9]/.test(value);

const EMPTY_FORM = { current: "", next: "", confirm: "" };

export default function PasswordChangeDialog() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const mutation = useMutation({
    mutationFn: () =>
      changeMyPassword({ data: { current_password: form.current, new_password: form.next } }),
    onSuccess: () => {
      toast.success("비밀번호를 변경했습니다.");
      setForm(EMPTY_FORM);
      setOpen(false);
    },
    onError: (err) => toast.error(err?.message || "비밀번호를 변경하지 못했습니다."),
  });

  function submit(event) {
    event.preventDefault();
    if (!form.current) {
      toast.error("현재 비밀번호를 입력해 주세요.");
      return;
    }
    if (!form.next) {
      toast.error("새 비밀번호를 입력해 주세요.");
      return;
    }
    if (!passwordOk(form.next)) {
      toast.error("새 비밀번호는 영문과 숫자를 포함해 8자 이상으로 입력해 주세요.");
      return;
    }
    if (form.next !== form.confirm) {
      toast.error("새 비밀번호가 일치하지 않습니다.");
      return;
    }
    mutation.mutate();
  }

  function onOpenChange(nextOpen) {
    if (mutation.isPending) return;
    setOpen(nextOpen);
    if (!nextOpen) setForm(EMPTY_FORM);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <KeyRound className="mr-1.5 h-4 w-4" aria-hidden="true" />
          비밀번호 변경
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>비밀번호 변경</DialogTitle>
          <DialogDescription>현재 비밀번호를 확인한 뒤 새 비밀번호로 변경합니다.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="password-current">현재 비밀번호</Label>
            <Input
              id="password-current"
              type="password"
              autoComplete="current-password"
              value={form.current}
              onChange={(e) => setForm({ ...form, current: e.target.value })}
              disabled={mutation.isPending}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password-next">새 비밀번호</Label>
            <Input
              id="password-next"
              type="password"
              autoComplete="new-password"
              value={form.next}
              onChange={(e) => setForm({ ...form, next: e.target.value })}
              disabled={mutation.isPending}
              aria-describedby="password-next-hint"
              required
            />
            <p id="password-next-hint" className="text-xs text-muted-foreground">영문과 숫자를 포함해 8자 이상</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="password-confirm">새 비밀번호 확인</Label>
            <Input
              id="password-confirm"
              type="password"
              autoComplete="new-password"
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              disabled={mutation.isPending}
              required
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={mutation.isPending}>
              취소
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              변경
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

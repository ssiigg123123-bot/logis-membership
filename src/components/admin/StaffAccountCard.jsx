import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { Loader2, UserCog } from "lucide-react";
import { toast } from "sonner";
import { adminSetStaffPassword, useServerFn } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/format";

function StaffRow({ account }) {
  const router = useRouter();
  const save = useServerFn(adminSetStaffPassword);
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm !== "" && password !== confirm;

  const mutation = useMutation({
    mutationFn: () => save({ data: { id: account.id, password } }),
    onSuccess: () => {
      toast.success(`${account.login_id} 비밀번호를 설정했습니다.`);
      setPassword("");
      setConfirm("");
      setOpen(false);
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "비밀번호를 설정하지 못했습니다."),
  });

  return (
    <div className="rounded-xl border border-white/10 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-foreground">{account.login_id}</p>
          <p className="mt-0.5 text-xs text-weak">
            {account.has_password ? "로그인 가능" : "비밀번호 미설정 (로그인 불가)"}
            {account.last_login_at ? ` · 최근 로그인 ${formatDate(account.last_login_at)}` : ""}
          </p>
        </div>
        <Button type="button" size="sm" variant="outline" onClick={() => setOpen((v) => !v)}>
          {account.has_password ? "비밀번호 변경" : "비밀번호 설정"}
        </Button>
      </div>
      {open ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (password && password === confirm) mutation.mutate();
          }}
          className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
        >
          <div className="space-y-1.5">
            <Label htmlFor={`staff-pw-${account.id}`}>새 비밀번호</Label>
            <Input id={`staff-pw-${account.id}`} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor={`staff-pw2-${account.id}`}>비밀번호 확인</Label>
            <Input id={`staff-pw2-${account.id}`} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          <Button type="submit" disabled={!password || password !== confirm || mutation.isPending}>
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            저장
          </Button>
          {mismatch ? <p className="text-xs text-destructive sm:col-span-3">비밀번호가 서로 다릅니다.</p> : null}
          <p className="text-xs text-weak sm:col-span-3">영문과 숫자를 함께 넣어 8자 이상. 저장하면 이 계정의 기존 로그인은 모두 끊깁니다.</p>
        </form>
      ) : null}
    </div>
  );
}

export default function StaffAccountCard({ accounts }) {
  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="label-xs">STAFF ACCOUNT</p>
          <p className="mt-1.5 text-base font-bold text-foreground">부관리자 계정</p>
          <p className="mt-1 text-xs text-weak">로그인 화면에서 이 아이디로 들어가면 관리자 화면을 모두 쓸 수 있습니다. 관리자 비밀번호 변경과 이 카드는 보이지 않습니다.</p>
        </div>
        <span className="icon-chip">
          <UserCog className="h-4 w-4" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-4 space-y-3">
        {accounts.length ? accounts.map((a) => <StaffRow key={a.id} account={a} />) : <p className="text-sm text-weak">부관리자 계정이 없습니다.</p>}
      </div>
    </Card>
  );
}

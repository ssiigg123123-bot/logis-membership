import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@/lib/server-fns";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { KeyRound, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { adminSetMemberLogin } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// 회원 로그인 계정 관리: 아이디가 없으면(예전 이메일 회원) 아이디를 만들고, 있으면 비밀번호를 재설정합니다.
export default function MemberLoginCard({ partner }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const setLogin = useServerFn(adminSetMemberLogin);
  const hasLogin = Boolean(partner?.login_id);
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");

  const mutation = useMutation({
    mutationFn: () => setLogin({ data: { id: partner.id, login_id: loginId.trim().toLowerCase(), password } }),
    onSuccess: (result) => {
      toast.success(
        result.created
          ? `로그인 아이디 ${result.login_id}를 만들었습니다. 회원에게 아이디와 비밀번호를 전달해 주세요.`
          : "비밀번호를 재설정했습니다. 회원의 기존 로그인은 모두 해제되었습니다.",
      );
      setPassword("");
      setLoginId("");
      queryClient.invalidateQueries({ queryKey: ["admin-partners"] });
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "처리하지 못했습니다."),
  });

  function submit(event) {
    event.preventDefault();
    if (!hasLogin && !/^[a-z][a-z0-9_]{3,19}$/.test(loginId.trim().toLowerCase())) {
      toast.error("아이디는 영문 소문자로 시작하는 4~20자(영문 소문자·숫자·_)로 입력해 주세요.");
      return;
    }
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      toast.error("비밀번호는 영문과 숫자를 포함해 8자 이상으로 입력해 주세요.");
      return;
    }
    mutation.mutate();
  }

  return (
    <form onSubmit={submit} className="space-y-2 rounded-xl border border-border p-4">
      <p className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
        <KeyRound className="h-4 w-4" aria-hidden="true" />
        {hasLogin ? `로그인 아이디: ${partner.login_id}` : "로그인 아이디 없음 (예전 이메일 회원)"}
      </p>
      {!hasLogin && (
        <Input
          value={loginId}
          onChange={(e) => setLoginId(e.target.value.toLowerCase())}
          placeholder="새 아이디 (영문 소문자·숫자 4~20자)"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={20}
        />
      )}
      <div className="flex gap-2">
        <Input
          type="text"
          autoComplete="off"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={hasLogin ? "새 비밀번호 (영문+숫자 8자 이상)" : "초기 비밀번호 (영문+숫자 8자 이상)"}
          maxLength={64}
        />
        <Button type="submit" variant="outline" disabled={mutation.isPending} className="shrink-0">
          {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
          {hasLogin ? "재설정" : "아이디 만들기"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        {hasLogin ? "재설정하면 로그인 잠금이 풀리고 모든 기기에서 로그아웃됩니다." : "만든 아이디와 비밀번호를 회원에게 직접 전달해 주세요."}
      </p>
    </form>
  );
}

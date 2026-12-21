import { Lock, LogIn, UserRound } from "lucide-react";
import { useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSearch } from "@tanstack/react-router";
import { safeReturnTo } from "@/lib/authReturnTo";
import { setMemberToken } from "@/lib/member-token";
import { loginMember } from "@/lib/server-fns";

// 새 세션으로 앱을 다시 불러옵니다(해시 주소 사용).
export function goTo(path) {
  window.location.hash = `#${path}`;
  window.location.reload();
}

// 로그인(/login): 회원과 관리자 모두 아이디 + 비밀번호.
export function LoginPage() {
  const search = useSearch({ strict: false });
  const returnTo = safeReturnTo(search?.returnTo);
  const login = loginMember;
  const [loginId, setLoginId] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (!loginId.trim()) return setError("아이디를 입력해 주세요.");
    if (!password) return setError("비밀번호를 입력해 주세요.");
    setBusy(true);
    try {
      const result = await login({ data: { login_id: loginId.trim(), password } });
      setMemberToken(result.token);
      goTo(returnTo || (result.user?.role === "admin" ? "/admin" : "/dashboard"));
    } catch (err) {
      setError(err?.message || "아이디 또는 비밀번호가 올바르지 않습니다.");
      setBusy(false);
    }
  }

  return (
    <AuthLayout icon={LogIn} title="로그인" subtitle="아이디와 비밀번호로 로그인하세요">
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="login-id">아이디</Label>
          <div className="relative">
            <UserRound className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="login-id"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
              placeholder="아이디"
              value={loginId}
              onChange={(e) => setLoginId(e.target.value)}
              className="h-12 pl-10"
              maxLength={20}
              required
            />
          </div>
        </div>
        <div className="space-y-2">
          <Label htmlFor="login-password">비밀번호</Label>
          <div className="relative">
            <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input id="login-password" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} className="h-12 pl-10" maxLength={64} required />
          </div>
          <p className="text-xs text-muted-foreground">비밀번호를 잊으셨다면 관리자에게 재설정을 요청해 주세요.</p>
        </div>
        <SubmitButton busy={busy} busyLabel="로그인 중...">
          로그인
        </SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        아직 계정이 없으신가요?{" "}
        <AuthLink to="/register" returnTo={returnTo}>
          회원가입
        </AuthLink>
      </p>
    </AuthLayout>
  );
}

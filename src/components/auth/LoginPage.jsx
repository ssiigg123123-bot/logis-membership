import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useSearch } from "@tanstack/react-router";
import { AUTH_BUTTON_CLASS, AUTH_INPUT_CLASS, AuthErrorBox, AuthField, AuthShell } from "@/components/auth/AuthShell";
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
      const result = await loginMember({ data: { login_id: loginId.trim(), password } });
      setMemberToken(result.token);
      goTo(returnTo || (result.user?.role === "admin" ? "/admin" : "/dashboard"));
    } catch (err) {
      setError(err?.message || "아이디 또는 비밀번호가 올바르지 않습니다.");
      setBusy(false);
    }
  }

  return (
    <AuthShell active="login">
      <AuthErrorBox>{error}</AuthErrorBox>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <AuthField id="login-id" label="ID">
          <input
            id="login-id"
            className={AUTH_INPUT_CLASS}
            placeholder="ID를 입력하세요"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={loginId}
            onChange={(e) => setLoginId(e.target.value)}
            maxLength={20}
          />
        </AuthField>
        <AuthField id="login-password" label="비밀번호">
          <input
            id="login-password"
            type="password"
            className={AUTH_INPUT_CLASS}
            placeholder="비밀번호를 입력하세요"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            maxLength={64}
          />
        </AuthField>
        <button type="submit" className={AUTH_BUTTON_CLASS} disabled={busy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {busy ? "로그인 중..." : "로그인"}
        </button>
        <p className="text-center text-xs text-[#7d8985]">비밀번호를 잊으셨다면 관리자에게 재설정을 요청해 주세요.</p>
      </form>
    </AuthShell>
  );
}

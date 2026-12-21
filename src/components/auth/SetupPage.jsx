import { useEffect, useState } from "react";
import { KeyRound, Lock, ShieldCheck, UserRound } from "lucide-react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { goTo } from "@/components/auth/LoginPage";
import { setMemberToken } from "@/lib/member-token";
import { setupAdmin, setupStatus } from "@/lib/server-fns";

// 처음 한 번만 쓰는 화면(/setup): 관리자 계정이 아직 없을 때,
// Supabase에 직접 등록한 설정 코드(SETUP_CODE)를 입력해 첫 관리자 계정을 만듭니다.
export function SetupPage() {
  const [status, setStatus] = useState(null);
  const [form, setForm] = useState({ setup_code: "", login_id: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setupStatus()
      .then(setStatus)
      .catch((err) => setError(err.message));
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirm) return setError("비밀번호 확인이 일치하지 않습니다.");
    setBusy(true);
    try {
      const result = await setupAdmin({
        data: { setup_code: form.setup_code.trim(), login_id: form.login_id.trim().toLowerCase(), password: form.password },
      });
      setMemberToken(result.token);
      goTo("/admin");
    } catch (err) {
      setError(err?.message || "관리자 계정을 만들지 못했습니다.");
      setBusy(false);
    }
  }

  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  if (status && !status.needsSetup) {
    return (
      <AuthLayout icon={ShieldCheck} title="설정 완료" subtitle="관리자 계정이 이미 만들어져 있습니다.">
        <SubmitButton type="button" onClick={() => goTo("/login")}>
          로그인 화면으로
        </SubmitButton>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout icon={ShieldCheck} title="첫 관리자 계정 만들기" subtitle="처음 한 번만 사용하는 화면입니다">
      <AuthError>{error}</AuthError>
      {status && !status.setupCodeConfigured && (
        <AuthError>Supabase에 설정 코드(SETUP_CODE)가 아직 등록되지 않았습니다.</AuthError>
      )}
      <form onSubmit={submit} className="space-y-4">
        {[
          { key: "setup_code", label: "설정 코드", icon: KeyRound, type: "password", auto: "off" },
          { key: "login_id", label: "관리자 아이디", icon: UserRound, type: "text", auto: "username" },
          { key: "password", label: "비밀번호 (영문+숫자 8자 이상)", icon: Lock, type: "password", auto: "new-password" },
          { key: "confirm", label: "비밀번호 확인", icon: Lock, type: "password", auto: "new-password" },
        ].map(({ key, label, icon: Icon, type, auto }) => (
          <div key={key} className="space-y-2">
            <Label htmlFor={`setup-${key}`}>{label}</Label>
            <div className="relative">
              <Icon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input id={`setup-${key}`} type={type} autoComplete={auto} autoCapitalize="none" className="h-12 pl-10" value={form[key]} onChange={set(key)} maxLength={key === "login_id" ? 20 : 200} required />
            </div>
          </div>
        ))}
        <SubmitButton busy={busy} busyLabel="만드는 중...">
          관리자 계정 만들기
        </SubmitButton>
      </form>
    </AuthLayout>
  );
}

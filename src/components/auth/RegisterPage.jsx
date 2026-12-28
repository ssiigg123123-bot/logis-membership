import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { AUTH_BUTTON_CLASS, AUTH_INPUT_CLASS, AuthErrorBox, AuthField, AuthShell } from "@/components/auth/AuthShell";
import { goTo } from "@/components/auth/LoginPage";
import { setMemberToken } from "@/lib/member-token";
import { registerMember } from "@/lib/server-fns";

// 회원가입(/register): 추천인 아이디 · 아이디 · 비밀번호 · 전화번호 · 텔레그램 아이디. 이메일 인증 없음.
// 추천 링크(#/register?ref=아이디)로 들어오면 추천인 아이디가 미리 채워집니다.
const LOGIN_ID_RULE = /^[a-z][a-z0-9_]{3,19}$/;

function referralFromUrl() {
  if (typeof window === "undefined") return "";
  const hashQuery = window.location.hash.split("?")[1] || "";
  const ref = new URLSearchParams(hashQuery).get("ref") || new URLSearchParams(window.location.search).get("ref") || "";
  return ref.trim().toUpperCase().slice(0, 20);
}

export function RegisterPage() {
  const [form, setForm] = useState({ referral_code: "", login_id: "", password: "", password_confirm: "", phone: "", telegram_id: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const ref = referralFromUrl();
    if (ref) setForm((prev) => (prev.referral_code ? prev : { ...prev, referral_code: ref }));
  }, []);

  const set = (key, transform) => (e) => setForm((prev) => ({ ...prev, [key]: transform ? transform(e.target.value) : e.target.value }));

  function check() {
    const loginId = form.login_id.trim().toLowerCase();
    if (!form.referral_code.trim()) return "추천인 아이디를 입력해 주세요.";
    if (!LOGIN_ID_RULE.test(loginId)) return "아이디는 영문 소문자로 시작하는 4~20자(영문 소문자·숫자·_)로 입력해 주세요.";
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      return "비밀번호는 영문과 숫자를 포함해 8자 이상으로 입력해 주세요.";
    }
    if (form.password !== form.password_confirm) return "비밀번호 확인이 일치하지 않습니다.";
    const digits = form.phone.replace(/\D/g, "");
    if (digits.length < 9 || digits.length > 15) return "전화번호를 확인해 주세요.";
    if (!/^@?[A-Za-z0-9_]{5,32}$/.test(form.telegram_id.trim())) return "텔레그램 아이디는 영문·숫자·_ 5~32자로 입력해 주세요.";
    return "";
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    const problem = check();
    if (problem) return setError(problem);
    setBusy(true);
    try {
      const result = await registerMember({
        data: {
          referral_code: form.referral_code.trim(),
          login_id: form.login_id.trim().toLowerCase(),
          password: form.password,
          phone: form.phone.trim(),
          telegram_id: form.telegram_id.trim(),
        },
      });
      setMemberToken(result.token);
      goTo("/dashboard");
    } catch (err) {
      setError(err?.message || "가입하지 못했습니다. 다시 시도해 주세요.");
      setBusy(false);
    }
  }

  return (
    <AuthShell active="register">
      <AuthErrorBox>{error}</AuthErrorBox>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <AuthField id="reg-ref" label="추천인 아이디" required>
          <input id="reg-ref" className={AUTH_INPUT_CLASS} placeholder="추천인 아이디를 입력하세요" autoCapitalize="none" spellCheck={false} value={form.referral_code} onChange={set("referral_code", (v) => v.toLowerCase())} maxLength={120} />
        </AuthField>
        <AuthField id="reg-id" label="ID" required hint="영문 소문자로 시작, 영문 소문자·숫자·_ 4~20자">
          <input id="reg-id" className={AUTH_INPUT_CLASS} placeholder="ID를 입력하세요" autoComplete="username" autoCapitalize="none" spellCheck={false} value={form.login_id} onChange={set("login_id", (v) => v.toLowerCase())} maxLength={20} />
        </AuthField>
        <AuthField id="reg-pw" label="비밀번호" required>
          <input id="reg-pw" type="password" className={AUTH_INPUT_CLASS} placeholder="영문+숫자 8자 이상" autoComplete="new-password" value={form.password} onChange={set("password")} maxLength={64} />
        </AuthField>
        <AuthField id="reg-pw2" label="비밀번호 확인" required>
          <input id="reg-pw2" type="password" className={AUTH_INPUT_CLASS} placeholder="비밀번호를 한 번 더 입력하세요" autoComplete="new-password" value={form.password_confirm} onChange={set("password_confirm")} maxLength={64} />
        </AuthField>
        <AuthField id="reg-phone" label="전화번호" required>
          <input id="reg-phone" type="tel" inputMode="tel" className={AUTH_INPUT_CLASS} placeholder="010-0000-0000" autoComplete="tel" value={form.phone} onChange={set("phone")} maxLength={20} />
        </AuthField>
        <AuthField id="reg-tg" label="텔레그램 아이디" required hint="텔레그램 설정 > 사용자 이름에서 확인할 수 있습니다.">
          <input id="reg-tg" className={AUTH_INPUT_CLASS} placeholder="@ 없이 입력하세요" autoCapitalize="none" spellCheck={false} value={form.telegram_id} onChange={set("telegram_id")} maxLength={33} />
        </AuthField>
        <button type="submit" className={AUTH_BUTTON_CLASS} disabled={busy}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {busy ? "가입 중..." : "등록하기"}
        </button>
        <p className="text-center text-xs text-weak">가입 후 관리자 승인이 끝나면 활동을 시작할 수 있습니다.</p>
      </form>
    </AuthShell>
  );
}

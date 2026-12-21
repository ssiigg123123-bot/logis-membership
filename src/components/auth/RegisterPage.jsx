import { AtSign, Gift, Lock, Phone, UserPlus, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { AuthLayout } from "@/components/auth/AuthLayout";
import { AuthError, AuthLink, SubmitButton } from "@/components/auth/parts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { setMemberToken } from "@/lib/member-token";
import { registerMember } from "@/lib/server-fns";
import { goTo } from "@/components/auth/LoginPage";

// 회원가입(/register): 추천코드 · 아이디 · 비밀번호 · 전화번호 · 텔레그램 아이디. 이메일 인증 없음.
// 추천 링크(/register?ref=코드)로 들어오면 추천코드가 미리 채워집니다.
const LOGIN_ID_RULE = /^[a-z][a-z0-9_]{3,19}$/;

function initialReferralCode() {
  if (typeof window === "undefined") return "";
  // 해시 주소(#/register?ref=코드)와 일반 주소(?ref=코드) 모두 지원
  const hashQuery = window.location.hash.split("?")[1] || "";
  const ref = new URLSearchParams(hashQuery).get("ref") || new URLSearchParams(window.location.search).get("ref") || "";
  return ref.trim().toUpperCase().slice(0, 20);
}

function Field({ id, label, icon: Icon, hint, required = true, ...props }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>
        {label} {required && <span className="text-destructive">*</span>}
      </Label>
      <div className="relative">
        <Icon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input id={id} className="h-12 pl-10" required={required} {...props} />
      </div>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function RegisterPage() {
  const register = registerMember;
  const [form, setForm] = useState(() => ({
    referral_code: "",
    login_id: "",
    password: "",
    password_confirm: "",
    phone: "",
    telegram_id: "",
  }));
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // 추천 링크(?ref=)의 코드는 화면이 뜬 뒤 채웁니다.
  useEffect(() => {
    const ref = initialReferralCode();
    if (ref) setForm((prev) => (prev.referral_code ? prev : { ...prev, referral_code: ref }));
  }, []);
  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  function check() {
    const loginId = form.login_id.trim().toLowerCase();
    if (!form.referral_code.trim()) return "추천코드를 입력해 주세요.";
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
      const result = await register({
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
    <AuthLayout icon={UserPlus} title="회원가입" subtitle="추천코드와 기본 정보를 입력해 주세요">
      <AuthError>{error}</AuthError>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field
          id="reg-ref"
          label="추천코드"
          icon={Gift}
          placeholder="예: AB3K7QXP"
          autoCapitalize="characters"
          spellCheck={false}
          value={form.referral_code}
          onChange={(e) => setForm((prev) => ({ ...prev, referral_code: e.target.value.toUpperCase() }))}
          maxLength={120}
        />
        <Field
          id="reg-id"
          label="아이디"
          icon={UserRound}
          placeholder="영문 소문자·숫자·_ 4~20자"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={form.login_id}
          onChange={(e) => setForm((prev) => ({ ...prev, login_id: e.target.value.toLowerCase() }))}
          maxLength={20}
        />
        <Field
          id="reg-pw"
          label="비밀번호"
          icon={Lock}
          type="password"
          placeholder="영문+숫자 8자 이상"
          autoComplete="new-password"
          value={form.password}
          onChange={set("password")}
          maxLength={64}
        />
        <Field
          id="reg-pw2"
          label="비밀번호 확인"
          icon={Lock}
          type="password"
          placeholder="비밀번호를 한 번 더 입력"
          autoComplete="new-password"
          value={form.password_confirm}
          onChange={set("password_confirm")}
          maxLength={64}
        />
        <Field
          id="reg-phone"
          label="전화번호"
          icon={Phone}
          type="tel"
          inputMode="tel"
          placeholder="010-0000-0000"
          autoComplete="tel"
          value={form.phone}
          onChange={set("phone")}
          maxLength={20}
        />
        <Field
          id="reg-tg"
          label="텔레그램 아이디"
          icon={AtSign}
          placeholder="@ 없이 입력"
          autoCapitalize="none"
          spellCheck={false}
          value={form.telegram_id}
          onChange={set("telegram_id")}
          maxLength={33}
          hint="텔레그램 설정 > 사용자 이름에서 확인할 수 있습니다."
        />
        <SubmitButton busy={busy} busyLabel="가입 중...">
          가입하기
        </SubmitButton>
        <p className="text-center text-xs text-muted-foreground">가입 후 관리자 승인이 끝나면 파트너 활동을 시작할 수 있습니다.</p>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        이미 계정이 있으신가요?{" "}
        <AuthLink to="/login" returnTo="/">
          로그인
        </AuthLink>
      </p>
    </AuthLayout>
  );
}

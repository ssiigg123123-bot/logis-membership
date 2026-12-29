import { Link } from "@tanstack/react-router";
import { LogIn, UserPlus } from "lucide-react";
import { BRAND_TAGLINE, LOGO_URL } from "@/lib/brand";
import { cn } from "@/lib/utils";

// 로그인·회원가입 공통 틀: 위에 로고와 이름, 아래에 탭이 달린 카드
export const AUTH_INPUT_CLASS =
  "h-12 w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 text-[15px] text-foreground outline-none transition placeholder:text-weak focus:border-primary/60 focus:ring-4 focus:ring-primary/15";

export const AUTH_BUTTON_CLASS =
  "btn-glow flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[15px] font-bold text-primary-foreground transition hover:brightness-105 active:brightness-95 disabled:cursor-not-allowed disabled:opacity-60";

function Tab({ to, active, icon: Icon, children }) {
  const base = "flex h-12 items-center justify-center gap-2 rounded-2xl text-[15px] transition";
  if (active) {
    return (
      <span className={cn(base, "bg-accent font-bold text-lime")} aria-current="page">
        <Icon className="h-4 w-4" aria-hidden="true" />
        {children}
      </span>
    );
  }
  return (
    <Link to={to} className={cn(base, "font-semibold text-muted-foreground hover:text-foreground")}>
      <Icon className="h-4 w-4" aria-hidden="true" />
      {children}
    </Link>
  );
}

export function AuthField({ id, label, required, hint, children }) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-[14px] font-semibold text-foreground">
        {label}
        {required && <span className="ml-0.5 text-red-400">*</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-weak">{hint}</p>}
    </div>
  );
}

export function AuthShell({ active, children }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-background px-4 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-[max(2rem,env(safe-area-inset-top))] text-foreground">
      <div className="pointer-events-none absolute left-1/2 top-[-8%] h-[620px] w-[620px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(190,242,100,0.10)_0%,rgba(34,211,238,0.05)_45%,transparent_70%)]" />

      <div className="relative mx-auto flex w-full max-w-[500px] flex-col items-center">
        {/* 로고: 코인이 왼쪽으로 천천히 도는 모션 (앞뒷면 모두 같은 그림) */}
        <div className="coin-stage h-[112px] w-[112px] sm:h-[132px] sm:w-[132px]">
          <div className="coin-spin-left">
            <img src={LOGO_URL} alt="APR GLOBAL 로고" width="132" height="132" className="coin-face" />
            <img src={LOGO_URL} alt="" aria-hidden="true" width="132" height="132" className="coin-face coin-back" />
          </div>
        </div>

        <h1 className="mt-6 whitespace-nowrap pl-[0.14em] text-center text-[40px] font-black leading-none tracking-[0.14em] sm:text-[58px]">
          <span className="bg-gradient-to-b from-[#ffffff] via-[#9aa3a7] to-[#4e575b] bg-clip-text text-transparent [-webkit-text-stroke:0.5px_#7d868a]">
            APR
          </span>{" "}
          <span className="bg-gradient-to-b from-[#ffe8a3] via-[#d4a63f] to-[#8f6618] bg-clip-text text-transparent [-webkit-text-stroke:0.5px_#a98232]">
            GLOBAL
          </span>
        </h1>

        <div className="mt-4 flex w-full max-w-[440px] items-center gap-3">
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#cfa64a]" />
          <span className="whitespace-nowrap text-[10px] font-semibold tracking-[0.2em] text-muted-foreground sm:text-[11px]">
            {BRAND_TAGLINE}
          </span>
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#cfa64a]" />
        </div>

        <div className="mt-8 w-full overflow-hidden apr-card rounded-[22px] border border-white/10 bg-card shadow-[0_24px_60px_-28px_rgba(0,0,0,0.8)]">
          <div className="grid grid-cols-2 gap-2 border-b border-white/5 p-2.5">
            <Tab to="/login" active={active === "login"} icon={LogIn}>
              로그인
            </Tab>
            <Tab to="/register" active={active === "register"} icon={UserPlus}>
              등록하기
            </Tab>
          </div>
          <div className="p-6 sm:p-7">{children}</div>
        </div>
      </div>
    </div>
  );
}

export function AuthErrorBox({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="mb-5 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
      {children}
    </div>
  );
}

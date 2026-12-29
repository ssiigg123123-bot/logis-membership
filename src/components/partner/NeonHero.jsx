import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { formatWon } from "@/lib/format";

const LEVELS = 7;

// 회원 대시보드 위쪽: 출금 가능 금액, 오늘 배당·누적 배당·하위 인원, 대수별 인원 막대, 추천 코드
export default function NeonHero({ partner, summary, tree }) {
  const [copied, setCopied] = useState(false);
  const [link, setLink] = useState("");

  useEffect(() => {
    setLink(`${window.location.origin}${window.location.pathname}#/register?ref=${encodeURIComponent(partner.login_id || "")}`);
  }, [partner.login_id]);

  const nodes = tree?.nodes || [];
  const downline = Math.max(0, nodes.length - 1);
  const perLevel = Array.from({ length: LEVELS }, (_, i) => nodes.filter((n) => n.level === i + 1).length);
  const maxLevel = Math.max(1, ...perLevel);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success("추천 링크를 복사했습니다.");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("복사에 실패했습니다.");
    }
  }

  const stats = [
    { label: "오늘 배당", value: formatWon(summary.dividendDaily), accent: true },
    { label: "누적 배당", value: formatWon(summary.dividendPaid) },
    { label: "하위 인원", value: `${downline.toLocaleString("ko-KR")}명` },
  ];

  return (
    <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
      <section className="neon-glass rounded-3xl p-5 sm:p-6">
        <p className="text-[13px] text-muted-foreground">출금 가능 금액</p>
        <p className="num mt-2 text-[40px] font-bold leading-none tracking-tight text-foreground">
          {Number(summary.withdrawable || 0).toLocaleString("ko-KR")}
          <span className="ml-1.5 text-lg text-lime">P</span>
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="neon-pill bg-primary/15 text-lime">하루 +0.8%</span>
          <span className="neon-pill bg-[hsl(262_80%_72%/0.15)] text-[hsl(262_90%_82%)]">한도 300%</span>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <Link
            to="/withdraw"
            className="btn-glow flex h-12 items-center justify-center rounded-xl bg-primary text-[15px] font-bold text-primary-foreground"
          >
            출금하기
          </Link>
          <Link
            to="/packages"
            className="flex h-12 items-center justify-center rounded-xl border border-white/15 text-[15px] font-bold text-foreground hover:bg-white/5"
          >
            패키지 구매
          </Link>
        </div>
      </section>

      <div className="space-y-3">
        <div className="grid grid-cols-3 gap-2.5">
          {stats.map((s) => (
            <div key={s.label} className="neon-glass rounded-2xl p-3.5">
              <p className="text-[11px] text-muted-foreground">{s.label}</p>
              <p className={`num mt-1.5 truncate text-[17px] font-bold ${s.accent ? "text-lime" : "text-foreground"}`}>{s.value}</p>
            </div>
          ))}
        </div>

        <section className="neon-glass rounded-3xl p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">내 계보</h2>
            <Link to="/genealogy" className="flex min-h-[44px] items-center gap-1 text-xs font-semibold text-lime">
              계보도 보기 <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-1 flex h-24 items-end gap-2" role="img" aria-label={`대수별 인원 1~${LEVELS}대: ${perLevel.map((c, i) => `${i + 1}대 ${c}명`).join(", ")}`}>
            {perLevel.map((c, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className="w-full rounded-md"
                  style={{
                    height: `${Math.max(6, (c / maxLevel) * 80)}px`,
                    background: c === maxLevel && c > 0 ? "hsl(163 86% 72%)" : "hsl(163 60% 55% / 0.45)",
                  }}
                />
                <span className="text-[10px] text-weak">{i + 1}대</span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">대수별 인원 · 1~{LEVELS}대</p>
        </section>

        <section className="neon-glass flex items-center gap-3 rounded-2xl p-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">추천 코드</p>
            <p className="mt-1 truncate text-lg font-bold tracking-wide text-foreground">{partner.login_id}</p>
          </div>
          <button
            type="button"
            onClick={copy}
            className="flex h-11 shrink-0 items-center gap-1.5 rounded-xl border border-primary/60 px-4 text-sm font-bold text-lime hover:bg-primary/10"
          >
            {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            링크 복사
          </button>
        </section>
      </div>
    </div>
  );
}

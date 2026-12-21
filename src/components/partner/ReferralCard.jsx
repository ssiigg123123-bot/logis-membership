import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function ReferralCard({ partner, referralRates, referralCount }) {
  const [copied, setCopied] = useState(null);
  const rates = referralRates ?? [];
  async function copy(kind) {
    try {
      const inviteLink = `${window.location.origin}${window.location.pathname}#/register?ref=${encodeURIComponent(partner.referral_code)}`;
      await navigator.clipboard.writeText(kind === "link" ? inviteLink : partner.referral_code);
      setCopied(kind);
      toast.success(kind === "link" ? "가입 링크를 복사했습니다." : "추천 코드를 복사했습니다.");
      setTimeout(() => setCopied(null), 1500);
    } catch {
      toast.error("복사에 실패했습니다.");
    }
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Share2 className="h-4 w-4 text-primary" aria-hidden="true" />
          내 추천 코드
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-muted/40 px-4 py-3">
          <span className="font-mono text-xl font-bold tracking-wider text-foreground">{partner.referral_code}</span>
          <Button size="sm" variant="outline" onClick={() => copy("code")} aria-label="추천 코드 복사">
            {copied === "code" ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
          </Button>
        </div>
        <Button variant="secondary" className="w-full" onClick={() => copy("link")}>
          {copied === "link" ? <Check className="mr-2 h-4 w-4" aria-hidden="true" /> : <Share2 className="mr-2 h-4 w-4" aria-hidden="true" />}
          추천 가입 링크 복사
        </Button>
        <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">
          <p>
            직접 추천한 파트너 <span className="font-semibold text-foreground">{referralCount}명</span>
          </p>
          <p>추천 조직의 물류 매출에 대해 대수별 수수료가 발생합니다.</p>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1 rounded-lg bg-muted/40 p-3 text-xs">
            {rates.map((rate, index) => (
              <div key={index} className="flex justify-between gap-2">
                <span>{index + 1}대</span>
                <span className="font-semibold text-foreground">{rate}%</span>
              </div>
            ))}
          </div>
          <p className="text-xs">1대는 최대 20%, 2~20대 합계는 매출의 10% 이내로 지급됩니다.</p>
        </div>
      </CardContent>
    </Card>
  );
}

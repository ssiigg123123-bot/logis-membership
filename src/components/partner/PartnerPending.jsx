import { useState } from "react";
import { Check, Clock, Copy, PauseCircle } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PARTNER_STATUS_CLASSES, PARTNER_STATUS_LABELS } from "@/lib/format";
import NoticeList from "@/components/partner/NoticeList";

export default function PartnerPending({ data }) {
  const { partner, notices } = data;
  const suspended = partner.status === "suspended";
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(partner.referral_code);
      setCopied(true);
      toast.success("추천 코드를 복사했습니다.");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("복사에 실패했습니다.");
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Card>
        <CardHeader>
          <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {suspended ? <PauseCircle className="h-5 w-5" aria-hidden="true" /> : <Clock className="h-5 w-5" aria-hidden="true" />}
          </div>
          <CardTitle className="text-xl">
            {suspended ? "이용이 정지된 계정입니다" : "관리자 승인을 기다리고 있습니다"}
          </CardTitle>
          <CardDescription>
            {suspended
              ? "자세한 내용은 관리자에게 문의해 주세요."
              : "승인이 완료되면 물류 매출과 추천 수수료를 확인할 수 있습니다."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid gap-4 rounded-xl border border-border bg-muted/40 p-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">이름</dt>
              <dd className="mt-0.5 font-semibold text-foreground">{partner.name}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">아이디</dt>
              <dd className="mt-0.5 break-all font-semibold text-foreground">{partner.login_id || partner.user_email}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">상태</dt>
              <dd className="mt-1">
                <Badge variant="outline" className={PARTNER_STATUS_CLASSES[partner.status]}>
                  {PARTNER_STATUS_LABELS[partner.status]}
                </Badge>
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">추천인</dt>
              <dd className="mt-0.5 font-semibold text-foreground">{partner.referrer_name || "-"}</dd>
            </div>
          </dl>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-4">
            <div>
              <p className="text-xs text-muted-foreground">내 추천 코드</p>
              <p className="mt-0.5 font-mono text-lg font-bold tracking-wider text-foreground">{partner.referral_code}</p>
            </div>
            <Button variant="outline" size="sm" onClick={copyCode}>
              {copied ? <Check className="mr-1.5 h-4 w-4" aria-hidden="true" /> : <Copy className="mr-1.5 h-4 w-4" aria-hidden="true" />}
              복사
            </Button>
          </div>
        </CardContent>
      </Card>

      <NoticeList notices={notices} />
    </div>
  );
}

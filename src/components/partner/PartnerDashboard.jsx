import { useRouterState } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PARTNER_STATUS_CLASSES, PARTNER_STATUS_LABELS } from "@/lib/format";
import PartnerSummaryCards from "./PartnerSummaryCards";
import RevenueTable from "./RevenueTable";
import FeeTable from "./FeeTable";
import NoticeList from "./NoticeList";
import MemberPage from "./MemberPage";
import ReferralLinkBar from "./ReferralLinkBar";

// 대시보드는 요약 카드만 보여주고, 수당·매출·공지는 메뉴(#fees, #revenue, #notices)로 엽니다.
export default function PartnerDashboard({ data }) {
  const { partner, summary, monthLabel, revenues = [], fees = [], notices = [] } = data;
  const hash = useRouterState({ select: (state) => (state.location.hash || "").replace(/^#/, "") });

  return (
    <MemberPage partner={partner}>
      {({ openEdit }) => {
        if (hash === "fees") return <FeeTable fees={fees} />;
        if (hash === "revenue") return <RevenueTable revenues={revenues} />;
        if (hash === "notices") return <NoticeList notices={notices} />;
        return (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="label-xs">MY PAGE</p>
                <h1 className="mt-2 flex flex-wrap items-center gap-2 text-[26px] font-extrabold tracking-[-0.03em] text-foreground">
                  {partner.name}
                  <Badge variant="outline" className={PARTNER_STATUS_CLASSES[partner.status]}>
                    {PARTNER_STATUS_LABELS[partner.status]}
                  </Badge>
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  아이디 <span className="font-semibold text-foreground">{partner.login_id}</span> · 추천 코드{" "}
                  <span className="font-semibold text-lime">{partner.login_id}</span>
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={openEdit} className="lg:hidden">
                <Settings className="h-4 w-4" aria-hidden="true" />
                정보 수정
              </Button>
            </div>
            <ReferralLinkBar referralCode={partner.login_id} />
            <PartnerSummaryCards summary={summary} monthLabel={monthLabel} />
          </>
        );
      }}
    </MemberPage>
  );
}

import { useState } from "react";
import { PencilLine } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PARTNER_STATUS_CLASSES, PARTNER_STATUS_LABELS } from "@/lib/format";
import PartnerSummaryCards from "./PartnerSummaryCards";
import ReferralCard from "./ReferralCard";
import RevenueTable from "./RevenueTable";
import FeeTable from "./FeeTable";
import ReferralList from "./ReferralList";
import NoticeList from "./NoticeList";
import PartnerProfileDialog from "./PartnerProfileDialog";

export default function PartnerDashboard({ data }) {
  const { partner, summary, referralRates, monthLabel, revenues, fees, referrals, referralCount, notices } = data;
  const [editOpen, setEditOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">내 파트너 페이지</p>
          <h1 className="mt-1 flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {partner.name} 파트너님
            <Badge variant="outline" className={PARTNER_STATUS_CLASSES[partner.status]}>
              {PARTNER_STATUS_LABELS[partner.status]}
            </Badge>
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">물류 매출과 추천 수수료를 확인하세요.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
          <PencilLine className="mr-1.5 h-4 w-4" aria-hidden="true" />
          내 정보 수정
        </Button>
      </div>

      <PartnerSummaryCards summary={summary} monthLabel={monthLabel} />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <RevenueTable revenues={revenues} />
          <FeeTable fees={fees} />
        </div>
        <div className="space-y-6">
          <ReferralCard partner={partner} referralRates={referralRates} referralCount={referralCount ?? referrals.length} />
          <ReferralList referrals={referrals} />
          <NoticeList notices={notices} />
        </div>
      </div>

      <PartnerProfileDialog open={editOpen} onOpenChange={setEditOpen} partner={partner} />
    </div>
  );
}

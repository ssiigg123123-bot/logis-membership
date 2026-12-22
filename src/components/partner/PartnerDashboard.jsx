import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { PARTNER_STATUS_CLASSES, PARTNER_STATUS_LABELS } from "@/lib/format";
import PartnerSummaryCards from "./PartnerSummaryCards";
import ReferralCard from "./ReferralCard";
import RevenueTable from "./RevenueTable";
import FeeTable from "./FeeTable";
import ReferralList from "./ReferralList";
import NoticeList from "./NoticeList";
import PartnerProfileDialog from "./PartnerProfileDialog";
import PackageSection from "./PackageSection";
import PartnerSidebar from "./PartnerSidebar";
import ReferralLinkBar from "./ReferralLinkBar";

export default function PartnerDashboard({ data }) {
  const {
    partner,
    summary,
    referralRates,
    monthLabel,
    revenues,
    fees,
    referrals,
    referralCount,
    notices,
    packages = [],
    packageOrders = [],
    referralTree = null,
  } = data;
  const [editOpen, setEditOpen] = useState(false);
  const hash = useRouterState({ select: (state) => state.location.hash });

  useEffect(() => {
    if (!hash) return;
    const timer = setTimeout(() => {
      document.getElementById(hash.replace(/^#/, ""))?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
    return () => clearTimeout(timer);
  }, [hash]);

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <PartnerSidebar partner={partner} onEdit={() => setEditOpen(true)} />

      <div className="min-w-0 flex-1 space-y-6">
        <div id="top" className="scroll-mt-24">
          <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {partner.name} 파트너님
            <Badge variant="outline" className={PARTNER_STATUS_CLASSES[partner.status]}>
              {PARTNER_STATUS_LABELS[partner.status]}
            </Badge>
          </h1>
        </div>

        <ReferralLinkBar referralCode={partner.referral_code} />

        <PartnerSummaryCards summary={summary} monthLabel={monthLabel} />

        <div className="grid gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <div id="packages" className="scroll-mt-24">
              <PackageSection packages={packages} orders={packageOrders} />
            </div>
            <div id="referrals" className="scroll-mt-24">
              <ReferralList tree={referralTree} />
            </div>
            <div id="fees" className="scroll-mt-24">
              <FeeTable fees={fees} />
            </div>
            <div id="revenue" className="scroll-mt-24">
              <RevenueTable revenues={revenues} />
            </div>
          </div>
          <div className="space-y-6">
            <ReferralCard partner={partner} referralRates={referralRates} referralCount={referralCount ?? referrals.length} />
            <div id="notices" className="scroll-mt-24">
              <NoticeList notices={notices} />
            </div>
          </div>
        </div>
      </div>

      <PartnerProfileDialog open={editOpen} onOpenChange={setEditOpen} partner={partner} />
    </div>
  );
}
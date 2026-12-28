import { KeyRound } from "lucide-react";
import { Card } from "@/components/ui/card";
import ReferralRateCard from "./ReferralRateCard";
import DepositAccountEditor from "./DepositAccountEditor";
import PasswordChangeDialog from "./PasswordChangeDialog";
import PackageManager from "./PackageManager";
import DividendRateCard from "./DividendRateCard";
import StaffAccountCard from "./StaffAccountCard";

export default function SettingsTab({ data, user, staffAccounts }) {
  const { referralRates, depositAccount, packages = [], dividend } = data || {};
  const isStaff = user?.kind === "staff";

  return (
    <div className="space-y-6">
      <DepositAccountEditor account={depositAccount} />
      <PackageManager packages={packages} />
      <ReferralRateCard referralRates={referralRates} />
      <DividendRateCard dividend={dividend} />
      {isStaff ? null : <StaffAccountCard accounts={staffAccounts || []} />}
      {isStaff ? null : (
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="label-xs">ADMIN ACCOUNT</p>
              <p className="mt-1.5 text-base font-bold text-foreground">관리자 비밀번호</p>
              <p className="mt-1 text-xs text-weak">관리자 로그인 비밀번호를 바꿉니다.</p>
            </div>
            <div className="flex items-center gap-2">
              <PasswordChangeDialog user={user} />
              <span className="icon-chip">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

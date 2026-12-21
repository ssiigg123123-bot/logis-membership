import { Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PARTNER_STATUS_CLASSES, PARTNER_STATUS_LABELS, formatDate } from "@/lib/format";

export default function ReferralList({ referrals }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="h-4 w-4 text-primary" aria-hidden="true" />
          내 직접 추천 파트너
        </CardTitle>
      </CardHeader>
      <CardContent>
        {referrals.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">아직 직접 추천한 파트너가 없습니다.</p>
        ) : (
          <ul className="divide-y divide-border">
            {referrals.map((partner) => (
              <li key={partner.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">{partner.name}</p>
                  <p className="text-xs text-muted-foreground">{formatDate(partner.created_date)} 가입</p>
                </div>
                <Badge variant="outline" className={PARTNER_STATUS_CLASSES[partner.status]}>
                  {PARTNER_STATUS_LABELS[partner.status]}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

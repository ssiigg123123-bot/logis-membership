import { Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import ReferralTree from "./ReferralTree";

export default function ReferralList({ tree }) {
  const hasReferrals = (tree?.children || []).some(Boolean);
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Users className="h-4 w-4 text-primary" aria-hidden="true" />
          내 추천회원
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!hasReferrals ? (
          <p className="py-6 text-center text-sm text-muted-foreground">아직 추천한 회원이 없습니다.</p>
        ) : (
          <div className="overflow-x-auto pb-2">
            <div className="min-w-max px-2">
              <ReferralTree node={tree} isRoot />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
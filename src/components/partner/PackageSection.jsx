import { Landmark, Package } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import PackageCard from "./PackageCard";
import PackageOrderList from "./PackageOrderList";

function DepositInfo({ account }) {
  // 예전에 따로 저장한 은행·계좌·예금주가 있으면 함께 보여줍니다.
  const legacy = [account?.bank, account?.account_number, account?.holder].filter(Boolean).join(" · ");
  if (!account?.note && !legacy) return null;
  return (
    <div className="rounded-xl border border-cyan-400/20 bg-cyan-400/5 p-4">
      <p className="flex items-center gap-2 text-sm font-bold text-foreground">
        <Landmark className="h-4 w-4 text-cyan" aria-hidden="true" />
        입금 안내
      </p>
      {legacy ? <p className="num mt-2 text-sm text-foreground">{legacy}</p> : null}
      {account.note ? <p className="mt-2 whitespace-pre-line text-sm text-foreground">{account.note}</p> : null}
    </div>
  );
}

export default function PackageSection({ packages, orders, depositAccount }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Package className="h-4 w-4 text-primary" aria-hidden="true" />
          패키지 구매
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <DepositInfo account={depositAccount} />
        {packages.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">등록된 패키지가 없습니다.</p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[...packages]
              .sort((a, b) => Number(a.price) - Number(b.price))
              .map((pkg) => (
                <PackageCard key={pkg.id} pkg={pkg} />
              ))}
          </div>
        )}
        <PackageOrderList orders={orders} />
      </CardContent>
    </Card>
  );
}
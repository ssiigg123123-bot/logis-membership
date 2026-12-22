import { Package } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import PackageCard from "./PackageCard";
import PackageOrderList from "./PackageOrderList";

export default function PackageSection({ packages, orders }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Package className="h-4 w-4 text-primary" aria-hidden="true" />
          패키지 구매
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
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
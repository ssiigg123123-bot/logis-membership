import { Badge } from "@/components/ui/badge";
import { formatDate, formatWon, PACKAGE_ORDER_STATUS_CLASSES, PACKAGE_ORDER_STATUS_LABELS } from "@/lib/format";

export default function PackageOrderList({ orders }) {
  if (orders.length === 0) return null;
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-semibold text-foreground">내 구매 신청 내역</h3>
      <ul className="divide-y divide-border rounded-lg border border-border">
        {orders.map((order) => (
          <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
            <div className="min-w-0">
              <p className="font-medium text-foreground">{order.package_name}</p>
              <p className="text-xs text-muted-foreground">
                {formatDate(order.created_date)} · {formatWon(order.price)}
              </p>
            </div>
            <Badge variant="outline" className={PACKAGE_ORDER_STATUS_CLASSES[order.status]}>
              {PACKAGE_ORDER_STATUS_LABELS[order.status] || order.status}
            </Badge>
          </li>
        ))}
      </ul>
    </div>
  );
}
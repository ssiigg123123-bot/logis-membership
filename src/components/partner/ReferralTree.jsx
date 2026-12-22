import { Badge } from "@/components/ui/badge";
import { PARTNER_STATUS_CLASSES, PARTNER_STATUS_LABELS, formatDate } from "@/lib/format";

function NodeBox({ node, isRoot }) {
  if (!node) {
    return (
      <div className="flex h-16 w-28 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
        빈 자리
      </div>
    );
  }
  return (
    <div className="w-28 rounded-lg border border-border bg-card px-2.5 py-2 shadow-sm">
      <div className="flex items-center justify-between gap-1">
        <p className="truncate text-xs font-semibold text-foreground">{node.name}</p>
        {isRoot && <span className="shrink-0 text-[10px] font-bold text-primary">나</span>}
      </div>
      <p className="mt-0.5 text-[10px] text-muted-foreground">{formatDate(node.created_date)}</p>
      {!isRoot && (
        <Badge variant="outline" className={`mt-1 px-1.5 py-0 text-[10px] ${PARTNER_STATUS_CLASSES[node.status] || ""}`}>
          {PARTNER_STATUS_LABELS[node.status] || node.status}
        </Badge>
      )}
    </div>
  );
}

export default function ReferralTree({ node, isRoot = false }) {
  const left = node.children?.[0] || null;
  const right = node.children?.[1] || null;
  const hasChildren = Boolean(left || right);

  return (
    <div className="flex flex-col items-center">
      <NodeBox node={node} isRoot={isRoot} />
      {hasChildren && (
        <>
          <div className="h-4 w-px bg-border" aria-hidden="true" />
          <div className="flex items-start gap-4">
            <div className="flex flex-col items-center">
              {left && <div className="h-3 w-px bg-border" aria-hidden="true" />}
              {left ? <ReferralTree node={left} /> : <NodeBox node={null} />}
            </div>
            <div className="flex flex-col items-center">
              {right && <div className="h-3 w-px bg-border" aria-hidden="true" />}
              {right ? <ReferralTree node={right} /> : <NodeBox node={null} />}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
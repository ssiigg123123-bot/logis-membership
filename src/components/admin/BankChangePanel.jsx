import { useServerFn } from "@/lib/server-fns";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { adminListBankLogs, adminReviewBankChange } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/format";

const ACTION_LABELS = {
  set_by_member: "회원 최초 등록",
  requested: "회원 변경 요청",
  approved: "관리자 승인",
  rejected: "관리자 반려",
  admin_changed: "관리자 직접 변경",
};

// 계좌 변경 승인/반려 + 최근 변경 이력
export default function BankChangePanel({ partner, onReviewed }) {
  const queryClient = useQueryClient();
  const review = useServerFn(adminReviewBankChange);
  const listLogs = useServerFn(adminListBankLogs);
  const pending = partner?.bank_account_pending || "";

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ["bank-logs", partner?.id],
    queryFn: () => listLogs({ data: { partner_id: partner.id } }),
    enabled: Boolean(partner?.id),
  });

  const mutation = useMutation({
    mutationFn: (approve) => review({ data: { id: partner.id, approve } }),
    onSuccess: (updated, approve) => {
      toast.success(approve ? "계좌 변경을 승인했습니다." : "계좌 변경 요청을 반려했습니다.");
      queryClient.invalidateQueries({ queryKey: ["admin-partners"] });
      queryClient.invalidateQueries({ queryKey: ["bank-logs", partner.id] });
      onReviewed?.(updated);
    },
    onError: (err) => toast.error(err?.message || "처리하지 못했습니다."),
  });

  return (
    <div className="space-y-3 rounded-xl border border-border p-4 text-sm">
      <p className="font-semibold text-foreground">정산 계좌 변경</p>
      {pending ? (
        <div className="space-y-2 rounded-lg bg-amber-50 p-3 text-amber-900">
          <p>
            현재: <span className="font-semibold">{partner.bank_account || "-"}</span>
          </p>
          <p>
            요청: <span className="font-semibold">{pending}</span>
            <span className="ml-1 text-xs">({formatDate(partner.bank_account_requested_at)})</span>
          </p>
          <p className="text-xs">승인 전까지 이 회원의 수수료 지급 처리가 막힙니다. 본인 확인(텔레그램·전화) 후 승인해 주세요.</p>
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={() => mutation.mutate(true)} disabled={mutation.isPending}>
              {mutation.isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="mr-1 h-4 w-4" aria-hidden="true" />}
              승인
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => mutation.mutate(false)} disabled={mutation.isPending}>
              <X className="mr-1 h-4 w-4" aria-hidden="true" />
              반려
            </Button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">승인 대기 중인 변경 요청이 없습니다.</p>
      )}
      <div>
        <p className="mb-1 text-xs font-semibold text-muted-foreground">최근 변경 이력</p>
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" aria-hidden="true" />
        ) : logs.length === 0 ? (
          <p className="text-xs text-muted-foreground">이력이 없습니다.</p>
        ) : (
          <ul className="max-h-40 space-y-1 overflow-y-auto text-xs">
            {logs.map((log) => (
              <li key={log.id} className="flex flex-wrap gap-x-2 text-muted-foreground">
                <span className="whitespace-nowrap">{formatDate(log.created_date)}</span>
                <span className="font-semibold text-foreground">{ACTION_LABELS[log.action] || log.action}</span>
                <span className="break-all">
                  {log.old_value || "-"} → {log.new_value || "-"}
                </span>
                {log.actor && <span>({log.actor})</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

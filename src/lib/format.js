export function formatWon(value) {
  const n = Number(value) || 0;
  return `${n.toLocaleString("ko-KR")}P`;
}

export function formatDate(value) {
  if (!value) return "-";
  const s = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.replaceAll("-", ".");
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return s;
  return d.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });
}

export function todayKst() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export const PARTNER_STATUS_LABELS = {
  pending: "승인 대기",
  active: "활동 중",
  suspended: "이용 정지",
};

export const PARTNER_STATUS_CLASSES = {
  pending: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  active: "border-lime-400/40 bg-lime-400/10 text-lime-300",
  suspended: "border-red-400/40 bg-red-400/10 text-red-300",
};

export const FEE_STATUS_LABELS = {
  pending: "지급 대기",
  paid: "지급 완료",
  cancelled: "지급 취소",
};

export const FEE_STATUS_CLASSES = {
  pending: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  paid: "border-lime-400/40 bg-lime-400/10 text-lime-300",
};

export const PACKAGE_ORDER_STATUS_LABELS = {
  pending: "신청 접수",
  confirmed: "처리 완료",
  cancelled: "취소",
};

export const PACKAGE_ORDER_STATUS_CLASSES = {
  pending: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  confirmed: "border-lime-400/40 bg-lime-400/10 text-lime-300",
};
export const GREY_BADGE = "border-white/15 bg-white/5 text-muted-foreground";
FEE_STATUS_CLASSES.cancelled = GREY_BADGE;
PACKAGE_ORDER_STATUS_CLASSES.cancelled = GREY_BADGE;

export const WITHDRAWAL_STATUS_LABELS = {
  pending: "출금 대기",
  completed: "출금 완료",
  rejected: "거절",
  cancelled: "취소",
};

export const WITHDRAWAL_STATUS_CLASSES = {
  pending: "border-amber-400/40 bg-amber-400/10 text-amber-300",
  completed: "border-lime-400/40 bg-lime-400/10 text-lime-300",
  rejected: "border-red-400/40 bg-red-400/10 text-red-300",
  cancelled: GREY_BADGE,
};

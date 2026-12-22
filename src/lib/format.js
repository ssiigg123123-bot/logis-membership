export function formatWon(value) {
  const n = Number(value) || 0;
  return `${n.toLocaleString("ko-KR")}원`;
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
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  active: "border-emerald-200 bg-emerald-50 text-emerald-700",
  suspended: "border-red-200 bg-red-50 text-red-700",
};

export const FEE_STATUS_LABELS = {
  pending: "지급 대기",
  paid: "지급 완료",
};

export const FEE_STATUS_CLASSES = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  paid: "border-emerald-200 bg-emerald-50 text-emerald-700",
};

export const PACKAGE_ORDER_STATUS_LABELS = {
  pending: "신청 접수",
  confirmed: "처리 완료",
};

export const PACKAGE_ORDER_STATUS_CLASSES = {
  pending: "border-amber-200 bg-amber-50 text-amber-800",
  confirmed: "border-emerald-200 bg-emerald-50 text-emerald-700",
};
import { useState } from "react";
import { FileSpreadsheet, Loader2 } from "lucide-react";
import { toast } from "sonner";
import writeXlsxFile from "write-excel-file";
import { adminExportRows } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";
import {
  FEE_STATUS_LABELS,
  formatDate,
  PACKAGE_ORDER_STATUS_LABELS,
  PARTNER_STATUS_LABELS,
  todayKst,
  WITHDRAWAL_STATUS_LABELS,
} from "@/lib/format";

const text = (v) => (v === null || v === undefined ? "" : String(v));
const num = (v) => Number(v) || 0;
const col = (column, value, width = 14, type = String) => ({ column, type, value, width, ...(type === Number ? { format: "#,##0" } : {}) });

const CONFIG = {
  partners: {
    label: "회원",
    schema: [
      col("가입일", (r) => formatDate(r.created_date), 12),
      col("이름", (r) => text(r.name)),
      col("아이디", (r) => text(r.login_id)),
      col("추천 코드", (r) => text(r.login_id), 12),
      col("상태", (r) => PARTNER_STATUS_LABELS[r.status] || text(r.status), 10),
      col("추천인", (r) => text(r.referrer_name)),
      col("추천인 아이디", (r) => text(r.referrer_code)),
      col("전화번호", (r) => text(r.phone), 16),
      col("텔레그램", (r) => text(r.telegram_id), 16),
      col("USDT 주소 (TRC-20)", (r) => text(r.bank_account), 40),
      col("BNB 주소 (BEP-20)", (r) => text(r.bnb_address), 46),
      col("메모", (r) => text(r.memo), 24),
    ],
  },
  orders: {
    label: "입금_패키지주문",
    schema: [
      col("신청일", (r) => formatDate(r.created_date), 12),
      col("회원", (r) => text(r.partner_name)),
      col("아이디", (r) => text(r.login_id)),
      col("패키지", (r) => text(r.package_name), 20),
      col("가격(P)", (r) => num(r.price), 14, Number),
      col("상태", (r) => PACKAGE_ORDER_STATUS_LABELS[r.status] || text(r.status), 10),
    ],
  },
  withdrawals: {
    label: "출금",
    schema: [
      col("신청일", (r) => formatDate(r.created_date), 12),
      col("회원", (r) => text(r.partner_name)),
      col("아이디", (r) => text(r.login_id)),
      col("금액(P)", (r) => num(r.amount), 14, Number),
      col("코인", (r) => text(r.coin || "USDT"), 8),
      col("출금 주소", (r) => text(r.bank_account), 46),
      col("상태", (r) => WITHDRAWAL_STATUS_LABELS[r.status] || text(r.status), 10),
      col("처리일", (r) => formatDate(r.processed_date), 12),
      col("메모", (r) => text(r.memo), 24),
    ],
  },
  fees: {
    label: "수당",
    schema: [
      col("발생일", (r) => formatDate(r.created_date), 12),
      col("구분", (r) => (r.kind === "manual" ? "관리자 지급" : "추천 수당"), 12),
      col("받는 회원", (r) => text(r.beneficiary_name)),
      col("매출 회원", (r) => (r.kind === "manual" ? "" : text(r.source_name))),
      col("대수", (r) => (r.level ? `${r.level}대` : ""), 8),
      col("요율(%)", (r) => num(r.rate), 10, Number),
      col("매출 금액(P)", (r) => num(r.revenue_amount), 14, Number),
      col("수당(P)", (r) => num(r.amount), 12, Number),
      col("상태", (r) => FEE_STATUS_LABELS[r.status] || text(r.status), 10),
      col("지급일", (r) => formatDate(r.paid_date), 12),
      col("메모", (r) => text(r.memo), 20),
    ],
  },
};

export default function ExcelDownloadButton({ type }) {
  const [busy, setBusy] = useState(false);
  const config = CONFIG[type];

  async function download() {
    setBusy(true);
    try {
      const rows = (await adminExportRows({ data: { type } })) || [];
      await writeXlsxFile(rows, { schema: config.schema, fileName: `APR_${config.label}_${todayKst()}.xlsx`, sheet: config.label.slice(0, 30) });
      toast.success(`${rows.length.toLocaleString("ko-KR")}건을 엑셀로 내려받았습니다.`);
    } catch (err) {
      toast.error(err?.message || "엑셀 파일을 만들지 못했습니다.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button type="button" variant="outline" size="sm" onClick={download} disabled={busy}>
      {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />}
      엑셀 다운로드
    </Button>
  );
}

// 출금 코인과 주소 칸. USDT 주소는 예전 bank_account 칸을 그대로 씁니다.
export const COINS = [
  {
    key: "USDT",
    label: "USDT",
    network: "TRC-20 · 트론",
    field: "bank_account",
    pending: "bank_account_pending",
    requestedAt: "bank_account_requested_at",
    placeholder: "T로 시작하는 34자리 주소",
  },
  {
    key: "BNB",
    label: "BNB",
    network: "BEP-20 · BSC",
    field: "bnb_address",
    pending: "bnb_address_pending",
    requestedAt: "bnb_address_requested_at",
    placeholder: "0x로 시작하는 42자리 주소",
  },
];

export const COIN_BY_KEY = Object.fromEntries(COINS.map((c) => [c.key, c]));

export function coinTitle(key) {
  const c = COIN_BY_KEY[key];
  return c ? `${c.label} (${c.network})` : key || "USDT";
}

export function validateAddress(key, value) {
  if (!value) return null;
  if (key === "USDT" && !/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(value)) return "USDT(TRC-20) 주소는 T로 시작하는 34자리입니다.";
  if (key === "BNB" && !/^0x[0-9a-fA-F]{40}$/.test(value)) return "BNB(BEP-20) 주소는 0x로 시작하는 42자리입니다.";
  return null;
}

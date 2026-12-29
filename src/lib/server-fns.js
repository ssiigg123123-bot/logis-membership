// 서버 API(Supabase Edge Function "api") 호출. 기존 서버 함수와 같은 이름·같은 사용법입니다:
//   await getPartnerDashboard()            await adminCreateRevenue({ data: {...} })
import { getMemberToken } from "@/lib/member-token";

const API_URL = import.meta.env.VITE_API_URL;

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function call(fn, data) {
  if (!API_URL) throw new ApiError("서버 주소(VITE_API_URL)가 설정되지 않았습니다.", 0);
  const token = getMemberToken();
  let res;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { "x-member-token": token } : {}) },
      body: JSON.stringify({ fn, data: data ?? {} }),
    });
  } catch {
    throw new ApiError("서버에 연결할 수 없습니다. 인터넷 연결을 확인해 주세요.", 0);
  }
  let payload = null;
  try {
    payload = await res.json();
  } catch {
    // 본문이 없는 오류
  }
  if (!res.ok) throw new ApiError(payload?.error || "요청을 처리하지 못했습니다.", res.status);
  return payload?.result ?? null;
}

const fn = (name) => (opts) => call(name, opts?.data);

// 기존 코드의 useServerFn(serverFn) 형태를 그대로 쓸 수 있게 합니다.
export const useServerFn = (serverFn) => serverFn;

export const registerMember = fn("registerMember");
export const loginMember = fn("loginMember");
export const getMemberMe = fn("getMemberMe");
export const setupStatus = fn("setupStatus");
export const setupAdmin = fn("setupAdmin");
export const logoutMember = fn("logoutMember");
export const changeMyPassword = fn("changeMyPassword");
export const updateMyPartner = fn("updateMyPartner");
export const getPartnerDashboard = fn("getPartnerDashboard");
export const getAdminStats = fn("getAdminStats");
export const listAdminRevenues = fn("listAdminRevenues");
export const listAdminFees = fn("listAdminFees");
export const listAdminNotices = fn("listAdminNotices");
export const listAdminPartners = fn("listAdminPartners");
export const adminListReferralOptions = fn("adminListReferralOptions");
export const adminUpdatePartner = fn("adminUpdatePartner");
export const adminReviewBankChange = fn("adminReviewBankChange");
export const adminListBankLogs = fn("adminListBankLogs");
export const adminCreatePartner = fn("adminCreatePartner");
export const adminSetMemberLogin = fn("adminSetMemberLogin");
export const adminReissueLegacyCodes = fn("adminReissueLegacyCodes");
export const adminCreateRevenue = fn("adminCreateRevenue");
export const adminUpdateRevenue = fn("adminUpdateRevenue");
export const adminDeleteRevenue = fn("adminDeleteRevenue");
export const adminMarkFeePaid = fn("adminMarkFeePaid");
export const adminCreateNotice = fn("adminCreateNotice");
export const adminDeleteNotice = fn("adminDeleteNotice");
export const adminUpdateReferralRates = fn("adminUpdateReferralRates");

// 패키지
export const requestPackagePurchase = fn("requestPackagePurchase");
export const listAdminPackages = fn("listAdminPackages");
export const adminCreatePackage = fn("adminCreatePackage");
export const adminUpdatePackage = fn("adminUpdatePackage");
export const adminDeletePackage = fn("adminDeletePackage");
export const adminUpdatePackageOrder = fn("adminUpdatePackageOrder");
export const adminRegisterOrderRevenue = fn("adminRegisterOrderRevenue");

// 관리자 대시보드
export const getAdminDashboard = fn("getAdminDashboard");

// v2: 출금·수동 지급·주문 취소
export const requestWithdrawal = fn("requestWithdrawal");
export const cancelMyWithdrawal = fn("cancelMyWithdrawal");
export const listAdminWithdrawals = fn("listAdminWithdrawals");
export const adminCompleteWithdrawal = fn("adminCompleteWithdrawal");
export const adminRejectWithdrawal = fn("adminRejectWithdrawal");
export const adminCancelWithdrawal = fn("adminCancelWithdrawal");
export const adminGrantFee = fn("adminGrantFee");
export const adminCancelManualFee = fn("adminCancelManualFee");
export const adminCancelPackageOrder = fn("adminCancelPackageOrder");
// 설정
export const getAdminSettings = fn("getAdminSettings");
export const adminUpdateDepositAccount = fn("adminUpdateDepositAccount");
export const adminUpdateDividendRate = fn("adminUpdateDividendRate");
// 계보도·엑셀·부관리자
export const getMyGenealogy = fn("getMyGenealogy");
export const getAdminGenealogy = fn("getAdminGenealogy");
export const adminExportRows = fn("adminExportRows");
export const getStaffAccounts = fn("getStaffAccounts");
export const adminSetStaffPassword = fn("adminSetStaffPassword");

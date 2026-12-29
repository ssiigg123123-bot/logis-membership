// v2 기능 검사: 아이디 추천, 수당 압축(20대), 자정 정산, 배당금, 출금, 수동 지급, 부관리자, 계보도, 설정, 엑셀
// 실행: TEST_DB_URL=postgres://... SETUP_CODE=test deno test -A --node-modules-dir=none test/v2.test.js
import postgres from "npm:postgres@3.4.5";
import { setSql } from "../db.js";
import { dispatch } from "../dispatch.js";

const sql = postgres(Deno.env.get("TEST_DB_URL"), { prepare: false, max: 2 });
setSql(sql);
const call = (fn, data, token) => dispatch({ fn, data, token });
async function fails(promise, includes) {
  try {
    await promise;
  } catch (error) {
    if (includes && !String(error.message).includes(includes)) throw new Error(`expected "${includes}", got "${error.message}"`);
    return error;
  }
  throw new Error(`expected failure (${includes})`);
}
const eq = (a, b, msg) => {
  if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${msg}: ${JSON.stringify(a)} !== ${JSON.stringify(b)}`);
};
const kst = (d = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const daysAgo = (n) => kst(new Date(Date.now() - n * 86_400_000));

Deno.test({
  name: "v2 features",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn(t) {
    await sql`truncate partners, revenues, referral_fees, notices, app_settings, member_sessions, bank_account_logs, packages, package_orders, withdrawals`;
    await sql`delete from member_accounts where role <> 'staff'`;
    await sql`update member_accounts set password_hash = 'unset' where role = 'staff'`;
    await sql`insert into member_accounts (login_id, password_hash, role, partner_id) values ('apradm', 'unset', 'staff', '') on conflict (login_id) do nothing`;
    const admin = (await call("setupAdmin", { setup_code: Deno.env.get("SETUP_CODE"), login_id: "boss", password: "abcd1234" })).token;
    const ids = {};

    await t.step("22단계 계보 + 아이디 추천", async () => {
      let ref = "";
      for (let i = 1; i <= 23; i += 1) {
        const login = `mem${String(i).padStart(2, "0")}`;
        const p = await call("adminCreatePartner", { login_id: login, password: "abcd1234", name: `회원${i}`, referral_code: ref, status: "active" }, admin);
        ids[login] = p.id;
        ref = login;
      }
      // m05: 이용 정지, m10: 승인 대기 → 건너뜀
      for (const [login, status] of [["mem05", "suspended"], ["mem10", "pending"]]) {
        const p = (await call("listAdminPartners", { search: login }, admin)).find((x) => x.login_id === login);
        await call("adminUpdatePartner", { id: p.id, name: p.name, status }, admin);
      }
      // 예전 코드는 안 됨, 아이디는 됨
      const codeOf = (await call("listAdminPartners", { search: "mem01" }, admin))[0].referral_code;
      await fails(call("registerMember", { referral_code: codeOf, login_id: "newbie", password: "abcd1234", phone: "010-1234-5678", telegram_id: "newbie" }), "추천인 아이디");
      const r = await call("registerMember", { referral_code: "MEM23", login_id: "newbie", password: "abcd1234", phone: "010-1234-5678", telegram_id: "newbie" });
      eq(r.user.kind, "member", "registered");
    });

    await t.step("수당 압축: 비활성 건너뛰기, 20명까지", async () => {
      const today = kst();
      const { fees } = await call("adminCreateRevenue", { partner_id: ids.mem23, revenue_date: today, amount: 1_000_000 }, admin);
      const names = fees.map((f) => f.beneficiary_name);
      eq(fees.length, 20, "20 levels");
      eq(names.includes("회원5") || names.includes("회원10"), false, "inactive skipped");
      eq(fees[0].beneficiary_name, "회원22", "level1");
      eq(fees[19].beneficiary_name, "회원1", "level20 is m01 (compressed)");
      // 기본 요율 합계 = 20+1.5+1+1+0.5+0.5+0.3+0.3+0.2+0.2+0.1*10 = 26.5% of 8000
      eq(fees.reduce((s, f) => s + f.amount, 0), 2120, "total");
      eq(fees.every((f) => f.status === "pending"), true, "pending until midnight");
    });

    await t.step("회원에게 지급 대기 수당은 안 보이고, 자정 지나면 지급", async () => {
      const m22 = await call("loginMember", { login_id: "mem22", password: "abcd1234" });
      let dash = await call("getPartnerDashboard", {}, m22.token);
      eq(dash.fees.length, 0, "no pending fee shown");
      eq(dash.summary.withdrawable, 0, "nothing withdrawable");
      // 수당 생성 시각을 어제로 옮겨 자정이 지난 것처럼 만듭니다.
      await sql`update referral_fees set created_date = now() - interval '1 day'`;
      dash = await call("getPartnerDashboard", {}, m22.token);
      eq(dash.fees.length, 1, "paid fee shown");
      eq(dash.fees[0].amount, 1600, "1대 1600P");
      eq(dash.fees[0].paid_date, kst(), "paid today 0시");
      eq(dash.summary.withdrawable, 1600, "withdrawable");
    });

    await t.step("배당금: 0.8%/일, 당일부터, 300% 한도, 배당률 변경", async () => {
      // m01: 3일 전 매출 1,000,000P → 3일치(3일 전, 2일 전, 어제) 지급 = 24,000P, 오늘 밤 8,000P 예정
      await call("adminCreateRevenue", { partner_id: ids.mem01, revenue_date: daysAgo(3), amount: 1_000_000 }, admin);
      const m01 = await call("loginMember", { login_id: "mem01", password: "abcd1234" });
      let dash = await call("getPartnerDashboard", {}, m01.token);
      eq(dash.summary.dividendPaid, 24000, "paid 3 days");
      eq(dash.summary.dividendDaily, 8000, "tonight");
      // 배당률을 오늘부터 1%로: 지급분은 그대로, 오늘 밤부터 10,000P
      await call("adminUpdateDividendRate", { rate: 1 }, admin);
      dash = await call("getPartnerDashboard", {}, m01.token);
      eq(dash.summary.dividendPaid, 24000, "paid unchanged");
      eq(dash.summary.dividendDaily, 10000, "new rate tonight");
      const settings = await call("getAdminSettings", {}, admin);
      eq(settings.dividend.dailyRate, 1, "settings rate");
      await call("adminUpdateDividendRate", { rate: 0.8 }, admin);
      // 300% 한도: 400일 전 매출 → 375일에 300% 도달, 완료
      await call("adminCreateRevenue", { partner_id: ids.mem02, revenue_date: daysAgo(400), amount: 100_000 }, admin);
      const list = await call("listAdminRevenues", {}, admin);
      const old = list.find((r) => r.partner_id === ids.mem02);
      eq(old.dividend.paid, 300_000, "cap 300%");
      eq(old.dividend.completed, true, "completed");
      eq(old.dividend.today, 0, "no more");
      // 배당 지급된 매출은 수정·삭제 불가
      await fails(call("adminDeleteRevenue", { id: old.id }, admin), "배당금");
    });

    await t.step("출금: 신청·한도·완료·거절, 수동 지급·취소", async () => {
      const m01 = await call("loginMember", { login_id: "mem01", password: "abcd1234" });
      await fails(call("requestWithdrawal", { amount: 1000, coin: "USDT" }, m01.token), "주소를 먼저");
      await fails(call("updateMyPartner", { name: "회원1", phone: "010-1111-2222", telegram_id: "m01tg", bank_account: "국민 123-456" }, m01.token), "T로 시작");
      await call("updateMyPartner", { name: "회원1", phone: "010-1111-2222", telegram_id: "m01tg", bank_account: "TAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" }, m01.token);
      await fails(call("requestWithdrawal", { amount: 1000 }, m01.token), "입력값");
      await fails(call("requestWithdrawal", { amount: 1000, coin: "BNB" }, m01.token), "BNB(BEP-20) 출금 주소를 먼저");
      let dash = await call("getPartnerDashboard", {}, m01.token);
      const balance = dash.summary.withdrawable; // 배당 24,000 + 20대 수당 8
      eq(balance, 24008, "balance");
      await fails(call("requestWithdrawal", { amount: balance + 1, coin: "USDT" }, m01.token), "출금 가능 금액");
      const w1 = await call("requestWithdrawal", { amount: 10000, coin: "USDT" }, m01.token);
      eq([w1.coin, w1.bank_account], ["USDT", "TAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"], "usdt withdrawal");
      await call("updateMyPartner", { name: "회원1", phone: "010-1111-2222", telegram_id: "m01tg", bank_account: "TAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", bnb_address: "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" }, m01.token);
      const w2 = await call("requestWithdrawal", { amount: 5000, coin: "BNB" }, m01.token);
      eq([w2.coin, w2.bank_account], ["BNB", "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"], "bnb withdrawal");
      // BNB 주소 변경 요청 중에는 BNB 출금만 막히고 USDT 출금은 됩니다.
      const req = await call("updateMyPartner", { name: "회원1", phone: "010-1111-2222", telegram_id: "m01tg", bank_account: "TAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", bnb_address: "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb" }, m01.token);
      eq([req.bankStatus, req.partner.bnb_address, req.partner.bnb_address_pending], ["requested", "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"], "bnb pending");
      await fails(call("requestWithdrawal", { amount: 100, coin: "BNB" }, m01.token), "승인 대기");
      const rv = await call("adminReviewBankChange", { id: ids.mem01, approve: true, coin: "BNB" }, admin);
      eq([rv.bnb_address, rv.bnb_address_pending, rv.bank_account], ["0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb", "", "TAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"], "bnb approved");
      dash = await call("getPartnerDashboard", {}, m01.token);
      eq(dash.summary.withdrawable, balance - 15000, "pending deducted");
      await call("adminCompleteWithdrawal", { id: w1.id }, admin);
      await call("adminRejectWithdrawal", { id: w2.id, memo: "확인 필요" }, admin);
      await fails(call("adminCancelWithdrawal", { id: w1.id }, admin), "대기 중");
      dash = await call("getPartnerDashboard", {}, m01.token);
      eq(dash.summary.withdrawable, balance - 10000, "rejected returns");
      const grant = await call("adminGrantFee", { partner_id: ids.mem01, amount: 3000, memo: "이벤트" }, admin);
      dash = await call("getPartnerDashboard", {}, m01.token);
      eq(dash.summary.withdrawable, balance - 10000 + 3000, "manual grant");
      await call("adminCancelManualFee", { id: grant.id }, admin);
      dash = await call("getPartnerDashboard", {}, m01.token);
      eq(dash.summary.withdrawable, balance - 10000, "grant cancelled");
    });

    await t.step("부관리자: 비밀번호 설정 전 로그인 불가, 관리자 기능 사용, 비밀번호 관련 불가", async () => {
      await fails(call("loginMember", { login_id: "apradm", password: "whatever1" }), "올바르지");
      const staffList = await call("getStaffAccounts", {}, admin);
      eq(staffList.length, 1, "one staff");
      eq(staffList[0].has_password, false, "no password");
      await call("adminSetStaffPassword", { id: staffList[0].id, password: "staffpass1" }, admin);
      const staff = await call("loginMember", { login_id: "apradm", password: "staffpass1" });
      eq(staff.user.role, "admin", "staff is admin role");
      eq(staff.user.kind, "staff", "staff kind");
      eq((await call("getAdminDashboard", {}, staff.token)).total.partners, 24, "staff sees dashboard");
      await call("adminCreateNotice", { title: "공지", content: "내용" }, staff.token);
      await fails(call("changeMyPassword", { current_password: "staffpass1", new_password: "newpass12" }, staff.token), "최고관리자");
      await fails(call("adminSetStaffPassword", { id: staffList[0].id, password: "hack12345" }, staff.token), "최고관리자");
      eq(await call("getStaffAccounts", {}, staff.token), null, "staff cannot list staff");
    });

    await t.step("계보도·설정·엑셀", async () => {
      const g = await call("getAdminGenealogy", {}, admin);
      eq(g.total, 24, "total");
      eq(g.maxLevel, 24, "levels (m01..m23 + newbie)");
      const m20 = await call("loginMember", { login_id: "mem20", password: "abcd1234" });
      const mine = await call("getMyGenealogy", {}, m20.token);
      eq(mine.nodes.length, 5, "m20 + m21,m22,m23,newbie");
      eq(mine.nodes[0].downline, 4, "downline");
      eq(mine.nodes[0].downline_revenue, 1_000_000, "downline revenue");
      await call("adminUpdateDepositAccount", { bank: "신한", account_number: "110-000", holder: "APR", note: "입금자명=아이디" }, admin);
      const dash = await call("getPartnerDashboard", {}, m20.token);
      eq(dash.depositAccount.bank, "신한", "deposit shown to member");
      for (const type of ["partners", "orders", "withdrawals", "fees"]) await call("adminExportRows", { type }, admin);
      await fails(call("getAdminGenealogy", {}, m20.token), "관리자");
    });

    await sql.end();
  },
});

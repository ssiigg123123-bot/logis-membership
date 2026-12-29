// 로컬 Postgres에 대해 서버 API 전체 흐름을 검사합니다.
// 실행: TEST_DB_URL=postgres://... SETUP_CODE=... deno test -A test/e2e.test.js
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

Deno.test({
  name: "logis membership end-to-end",
  sanitizeOps: false,
  sanitizeResources: false,
  async fn(t) {
    await sql`truncate partners, revenues, referral_fees, notices, app_settings, member_accounts, member_sessions, bank_account_logs, packages, package_orders`;
    let admin;

    await t.step("first admin setup", async () => {
      eq((await call("setupStatus")).needsSetup, true, "needs setup");
      await fails(call("setupAdmin", { setup_code: "wrong", login_id: "boss", password: "abcd1234" }), "설정 코드");
      admin = await call("setupAdmin", { setup_code: Deno.env.get("SETUP_CODE"), login_id: "boss", password: "abcd1234" });
      eq(admin.user.role, "admin", "admin role");
      await fails(call("setupAdmin", { setup_code: Deno.env.get("SETUP_CODE"), login_id: "boss2", password: "abcd1234" }), "이미");
      eq((await call("getMemberMe", {}, admin.token)).role, "admin", "me admin");
      const relog = await call("loginMember", { login_id: "BOSS", password: "abcd1234" });
      eq(relog.user.role, "admin", "admin login via member login");
    });

    let top, mid, low, midTok, lowTok;
    await t.step("admin creates top partner, members register in a chain", async () => {
      top = await call("adminCreatePartner", { login_id: "topuser", password: "pass1234", name: "Top", status: "active", telegram_id: "@TopTG" }, admin.token);
      if (!/^[A-Z2-9]{8}$/.test(top.referral_code)) throw new Error("random code " + top.referral_code);
      await fails(call("registerMember", { referral_code: "", login_id: "midman", password: "pass1234", phone: "010-1111-2222", telegram_id: "midtg" }), "추천인 아이디");
      await fails(call("registerMember", { referral_code: "NOPE1234", login_id: "midman", password: "pass1234", phone: "010-1111-2222", telegram_id: "midtg" }), "찾을 수 없");
      const r = await call("registerMember", { referral_code: "TOPUSER", login_id: "midman", password: "pass1234", phone: "010-1111-2222", telegram_id: "@MidTG" });
      midTok = r.token;
      mid = (await call("getPartnerDashboard", {}, midTok)).partner;
      eq([mid.status, mid.referrer_id, mid.telegram_id, mid.memo], ["pending", top.id, "midtg", undefined], "mid pending, memo hidden");
      await fails(call("registerMember", { referral_code: "topuser", login_id: "midman", password: "pass1234", phone: "010-1111-2222", telegram_id: "midtg2" }), "이미 사용 중");
      await fails(call("registerMember", { referral_code: "topuser", login_id: "admin", password: "pass1234", phone: "010-1111-2222", telegram_id: "midtg2" }), "사용할 수 없는");
      // 승인 전 파트너의 코드로는 가입 불가
      await fails(call("registerMember", { referral_code: "midman", login_id: "lowman", password: "pass1234", phone: "01022223333", telegram_id: "lowtg" }), "승인된");
      await call("adminUpdatePartner", { id: mid.id, name: "Mid", phone: mid.phone, telegram_id: mid.telegram_id, bank_account: "", status: "active", memo: "vip" }, admin.token);
      const r2 = await call("registerMember", { referral_code: "midman", login_id: "lowman", password: "pass1234", phone: "01022223333", telegram_id: "lowtg" });
      lowTok = r2.token;
      low = (await call("getPartnerDashboard", {}, lowTok)).partner;
      await call("adminUpdatePartner", { id: low.id, name: "Low", phone: low.phone, telegram_id: "lowtg", bank_account: "", status: "active", memo: "" }, admin.token);
    });

    await t.step("access control", async () => {
      await fails(call("listAdminPartners", {}, lowTok), "관리자");
      await fails(call("listAdminPartners", {}), "로그인");
      await fails(call("getPartnerDashboard", {}, admin.token), "로그인");
      await fails(call("adminListReferralOptions", {}, midTok), "관리자");
      await fails(call("nope", {}), "알 수 없는");
      eq(await call("getMemberMe", {}, "x".repeat(40)), null, "bad token me null");
    });

    await t.step("admin search (fix 3)", async () => {
      const byId = await call("listAdminPartners", { search: "MIDMAN" }, admin.token);
      eq(byId.map((p) => p.login_id), ["midman"], "search by id, any case");
      const byCode = await call("listAdminPartners", { search: top.referral_code.toLowerCase() }, admin.token);
      eq(byCode.map((p) => p.login_id).includes("topuser"), true, "search by code");
      const byTg = await call("listAdminPartners", { search: "@toptg" }, admin.token);
      eq(byTg.map((p) => p.login_id), ["topuser"], "search by telegram");
      const weird = await call("listAdminPartners", { search: "a.*(" }, admin.token);
      eq(weird.length, 0, "regex chars escaped");
    });

    let revenue;
    await t.step("revenue creates 20-level fees", async () => {
      revenue = (await call("adminCreateRevenue", { partner_id: low.id, revenue_date: "2099-12-01", amount: 1_000_000, description: "t" }, admin.token)).revenue;
      const fees = (await call("listAdminFees", {}, admin.token)).fees;
      const mine = fees.filter((f) => f.revenue_id === revenue.id).sort((a, b) => a.level - b.level);
      eq(mine.map((f) => [f.beneficiary_name, f.level, f.amount]), [["Mid", 1, 1600], ["Top", 2, 120]], "fees by level");
      const dash = await call("getPartnerDashboard", {}, midTok);
      eq([dash.fees.length, dash.summary.referralCount], [0, 1], "mid dashboard: pending fee hidden from member");
      const stats = await call("getAdminStats", {}, admin.token);
      eq([stats.totalPartners, stats.active, stats.revenueTotal], [3, 3, 1000000], "stats");
      const upd = await call("adminUpdateRevenue", { id: revenue.id, revenue_date: "2099-12-02", amount: 2_000_000, description: "t2" }, admin.token);
      eq(upd.amount, 2000000, "updated");
      const fees2 = (await call("listAdminFees", {}, admin.token)).fees.filter((f) => f.revenue_id === revenue.id).map((f) => f.amount).sort((a, b) => a - b);
      eq(fees2, [240, 3200], "fees recalculated");
    });

    await t.step("admin dashboard numbers", async () => {
      const d = await call("getAdminDashboard", {}, admin.token);
      eq(d.total.partners >= 3, true, "partner total");
      eq(d.total.revenueTotal > 0, true, "revenue total");
      eq(d.total.feeTotal, d.total.feePending + d.total.feePaid, "fee total adds up");
      eq(d.day.newPartners, d.total.partners, "all partners created today");
      eq(d.depthCounts[0].count >= 1, true, "top level counted");
      eq(d.depthCounts.reduce((a, r) => a + r.count, 0), d.total.partners, "depth counts add up");
      eq(d.depthCounts.length, 10, "10 depth groups");
      await fails(call("getAdminDashboard", {}, midTok), "관리자");
    });

    await t.step("packages, purchase requests, referral tree", async () => {
      const p1 = await call("adminCreatePackage", { name: "1,000 패키지", price: 1000 }, admin.token);
      const p2 = await call("adminCreatePackage", { name: "500 패키지", price: 500, description: "소형" }, admin.token);
      await fails(call("adminCreatePackage", { name: "x", price: 1 }, midTok), "관리자");
      const updated = await call("adminUpdatePackage", { id: p1.id, name: "1,000 패키지", price: 1000, description: "기본" }, admin.token);
      eq(updated.description, "기본", "package updated");
      const dash = await call("getPartnerDashboard", {}, midTok);
      eq(dash.packages.map((p) => p.price), [500, 1000], "packages sorted by price");
      eq((await call("getMyGenealogy", {}, midTok)).nodes[1].name, "Low", "genealogy has low under mid");
      const order = await call("requestPackagePurchase", { package_id: p2.id }, midTok);
      eq([order.status, order.price, order.login_id], ["pending", 500, "midman"], "order pending");
      await fails(call("requestPackagePurchase", { package_id: "nope" }, midTok), "찾을 수 없");
      const admin1 = await call("listAdminPackages", {}, admin.token);
      eq([admin1.packages.length, admin1.orders.length], [2, 1], "admin lists");
      const confirmed = await call("adminUpdatePackageOrder", { id: order.id, status: "confirmed" }, admin.token);
      eq(confirmed.status, "confirmed", "order confirmed");
      // 처리 완료하면 주문 금액으로 오늘 매출이 자동 등록됩니다 (한 번만).
      const revs = await call("listAdminRevenues", {}, admin.token);
      const orderRev = revs.find((r) => r.id === confirmed.revenue_id);
      eq([Boolean(confirmed.revenue_id), orderRev?.amount, orderRev?.partner_id], [true, 500, mid.id], "order revenue");
      const again = await call("adminUpdatePackageOrder", { id: order.id, status: "confirmed" }, admin.token);
      eq(again.revenue_id, confirmed.revenue_id, "no duplicate revenue");
      eq((await call("listAdminRevenues", {}, admin.token)).length, revs.length, "revenue count same");
      await fails(call("adminUpdatePackageOrder", { id: order.id, status: "pending" }, admin.token), "되돌릴 수 없");
      await fails(call("adminRegisterOrderRevenue", { id: order.id }, admin.token), "이미 매출");
      // 예전 방식으로 처리 완료만 된 주문(매출 없음) → 매출 등록 버튼
      const legacy = await call("requestPackagePurchase", { package_id: p1.id }, midTok);
      await fails(call("adminRegisterOrderRevenue", { id: legacy.id }, admin.token), "처리 완료된 주문만");
      await sql`update package_orders set status = 'confirmed' where id = ${legacy.id}`;
      const reg = await call("adminRegisterOrderRevenue", { id: legacy.id }, admin.token);
      const legacyRev = (await call("listAdminRevenues", {}, admin.token)).find((r) => r.id === reg.revenue_id);
      eq([reg.status, legacyRev?.amount], ["confirmed", 1000], "legacy order registered");
      eq((await call("getPartnerDashboard", {}, midTok)).packageOrders[0].status, "confirmed", "member sees confirmed");
      await call("adminDeletePackage", { id: p2.id }, admin.token);
      eq((await call("listAdminPackages", {}, admin.token)).packages.length, 1, "deleted");
    });

    await t.step("bank change approval (fix 2)", async () => {
      let r = await call("updateMyPartner", { name: "Mid", phone: "010-1111-2222", telegram_id: "midtg", bank_account: "TAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA" }, midTok);
      eq(r.bankStatus, "set", "first set direct");
      await fails(call("updateMyPartner", { name: "Mid", phone: "010-1111-2222", telegram_id: "midtg", bank_account: "TAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", bnb_address: "0x123" }, midTok), "0x로 시작");
      r = await call("updateMyPartner", { name: "Mid", phone: "010-1111-2222", telegram_id: "midtg", bank_account: "TBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB" }, midTok);
      eq([r.bankStatus, r.partner.bank_account, r.partner.bank_account_pending], ["requested", "TAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA", "TBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB"], "change pending");
      const fee = (await call("listAdminFees", {}, admin.token)).fees.find((f) => f.beneficiary_partner_id === mid.id);
      await fails(call("adminMarkFeePaid", { id: fee.id }, admin.token), "승인 대기");
      const approved = await call("adminReviewBankChange", { id: mid.id, approve: true }, admin.token);
      eq([approved.bank_account, approved.bank_account_pending], ["TBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB", ""], "approved");
      const paid = await call("adminMarkFeePaid", { id: fee.id }, admin.token);
      eq(paid.status, "paid", "paid");
      const logs = await call("adminListBankLogs", { partner_id: mid.id }, admin.token);
      eq(logs.map((l) => l.action).sort(), ["approved", "requested", "set_by_member"], "logs");
    });

    await t.step("login lockout, password change, admin reset", async () => {
      for (let i = 0; i < 4; i += 1) await fails(call("loginMember", { login_id: "lowman", password: "wrong999" }), "올바르지");
      await fails(call("loginMember", { login_id: "lowman", password: "wrong999" }), "잠겼");
      await fails(call("loginMember", { login_id: "lowman", password: "pass1234" }), "잠겼");
      await fails(call("loginMember", { login_id: "ghost", password: "pass1234" }), "올바르지");
      await call("adminSetMemberLogin", { id: low.id, password: "newpass12" }, admin.token);
      await fails(call("getPartnerDashboard", {}, lowTok), "로그인"); // 기존 세션 해제
      const r = await call("loginMember", { login_id: "lowman", password: "newpass12" });
      lowTok = r.token;
      await call("changeMyPassword", { current_password: "newpass12", new_password: "mine1234" }, lowTok);
      await call("getPartnerDashboard", {}, lowTok); // 현재 세션은 유지
      await call("loginMember", { login_id: "lowman", password: "mine1234" });
      await call("changeMyPassword", { current_password: "abcd1234", new_password: "boss5678" }, admin.token);
      await call("loginMember", { login_id: "boss", password: "boss5678" });
    });

    await t.step("legacy partner gets a login, legacy codes reissued", async () => {
      const [legacy] = await sql`insert into partners (name, user_email, referral_code, status, referrer_id) values ('Old', 'old@x.com', 'old@x.com', 'active', '') returning id`;
      await sql`insert into partners (name, referral_code, status, referrer_id, referrer_code) values ('Kid', 'KIDCODE2', 'active', ${legacy.id}, 'old@x.com')`;
      const made = await call("adminSetMemberLogin", { id: legacy.id, login_id: "oldie", password: "old12345" }, admin.token);
      eq(made, { login_id: "oldie", created: true }, "legacy login created");
      await call("loginMember", { login_id: "oldie", password: "old12345" });
      const res = await call("adminReissueLegacyCodes", {}, admin.token);
      eq(res.changed, 1, "one reissued");
      const [{ referral_code }] = await sql`select referral_code from partners where id = ${legacy.id}`;
      const [{ referrer_code }] = await sql`select referrer_code from partners where name = 'Kid'`;
      eq(referral_code, referrer_code, "child referrer_code updated");
    });

    await t.step("notices, rates, delete revenue, logout", async () => {
      const n = await call("adminCreateNotice", { title: "공지", content: "내용" }, admin.token);
      eq((await call("getPartnerDashboard", {}, midTok)).notices[0].title, "공지", "notice visible");
      await call("adminDeleteNotice", { id: n.id }, admin.token);
      const rates = Array.from({ length: 20 }, (_, i) => (i === 0 ? 10 : 0.5));
      await call("adminUpdateReferralRates", { referral_rates: rates }, admin.token);
      eq((await call("getPartnerDashboard", {}, midTok)).referralRates[0], 10, "rates saved");
      await fails(call("adminDeleteRevenue", { id: revenue.id }, admin.token), "지급 완료");
      const fresh = (await call("adminCreateRevenue", { partner_id: low.id, revenue_date: "2099-12-03", amount: 500000 }, admin.token)).revenue;
      await call("adminDeleteRevenue", { id: fresh.id }, admin.token);
      eq((await sql`select count(*)::int as n from referral_fees where revenue_id = ${fresh.id}`)[0].n, 0, "fees deleted");
      await call("logoutMember", {}, midTok);
      await fails(call("getPartnerDashboard", {}, midTok), "로그인");
    });
  },
});

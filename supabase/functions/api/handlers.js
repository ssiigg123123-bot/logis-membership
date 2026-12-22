// 서버 API: 기존 Base44 서버 함수를 그대로 옮겼습니다. 실행은 index.js 디스패처가 합니다.
import { z } from "npm:zod@4.1.12";
import { createServerFn } from "./server-fn.js";
import {
  requireUser,
  sha256Hex,
  LOCK_MINUTES,
  MAX_FAILED_LOGINS,
  burnPasswordCheck,
  createSession,
  findAccountByLoginId,
  hashPassword,
  normalizeLoginId,
  normalizePhone,
  normalizeTelegramId,
  optionalMember,
  requireMember,
  revokeSessions,
  validateLoginId,
  validatePassword,
  validatePhone,
  validateTelegramId,
  verifyPassword,
} from "./member-auth.js";

const MAX_REFERRAL_LEVELS = 20;
const MAX_FIRST_LEVEL_RATE = 20;
const MAX_UPPER_LEVEL_TOTAL_RATE = 10;
const MAX_TOTAL_REFERRAL_RATE = MAX_FIRST_LEVEL_RATE + MAX_UPPER_LEVEL_TOTAL_RATE;
// 추천 수수료 기준액: 매출 금액의 0.8%. 대수별 요율은 이 기준액에 적용합니다.
// 예) 매출 1,000,000원 → 기준액 8,000원 → 1대 20% = 1,600원
const FEE_BASE_RATE = 0.8;
const feeFor = (revenueAmount, rate) => Math.round((revenueAmount * FEE_BASE_RATE * rate) / 10000 + 1e-9);
const feeCap = (revenueAmount) => Math.floor((revenueAmount * FEE_BASE_RATE * MAX_TOTAL_REFERRAL_RATE) / 10000 + 1e-9);
const DEFAULT_REFERRAL_RATES = [20, 1.5, 1, 1, 0.5, 0.5, 0.3, 0.3, 0.2, 0.2, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1, 0.1];
const PARTNER_STATUSES = ["pending", "active", "suspended"];

const pageItems = (res) => (Array.isArray(res) ? res : res?.items ?? []);
const svc = (context) => context.svc;

function assertAdmin(context) {
  if (context.user?.role !== "admin") {
    throw Object.assign(new Error("관리자 권한이 필요합니다."), { status: 403 });
  }
}

function kstDateString(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function kstMonthRange() {
  const today = kstDateString();
  const [year, month] = today.split("-").map(Number);
  const mm = String(month).padStart(2, "0");
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { start: `${year}-${mm}-01`, end: `${year}-${mm}-${String(lastDay).padStart(2, "0")}`, label: `${year}.${mm}` };
}

// 회원가입 시 추천코드 입력을 필수로 둡니다. 추천인 없이 가입을 허용하려면 false로 바꾸세요.
const REFERRAL_CODE_REQUIRED = true;
// 헷갈리는 문자(0/O, 1/I/L)를 뺀 추천코드용 문자
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;

function randomReferralCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  return [...bytes].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

async function generateUniqueReferralCode(svcClient) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const code = randomReferralCode();
    const page = await svcClient.entities.Partner.filter({ referral_code: code }, { limit: 1 });
    if (pageItems(page).length === 0) return code;
  }
  throw new Error("추천코드를 만들지 못했습니다. 잠시 후 다시 시도해 주세요.");
}

async function findPartnerByCode(svcClient, code) {
  const input = String(code || "").trim();
  if (!input) return null;
  // 새 코드는 대문자, 예전 코드(이메일)는 소문자로 저장되어 있습니다.
  const variants = [...new Set([input.toUpperCase(), input.toLowerCase(), input])];
  for (const variant of variants) {
    const page = await svcClient.entities.Partner.filter({ referral_code: variant }, { limit: 1 });
    const found = pageItems(page)[0];
    if (found) return found;
  }
  return null;
}

async function getAdminUserIds(svcClient) {
  const users = await svcClient.entities.User.filter({ role: "admin" }, "-created_date", 100);
  return new Set(pageItems(users).map((user) => user.id));
}

// 추천인 확인 (회원가입·관리자 생성 공통)
async function resolveReferrer(svcClient, codeInput) {
  const code = String(codeInput || "").trim();
  if (!code) return null;
  const referrer = await findPartnerByCode(svcClient, code);
  if (!referrer) throw new Error("입력한 추천코드를 찾을 수 없습니다.");
  if (referrer.status !== "active") throw new Error("승인된 파트너의 추천코드만 사용할 수 있습니다.");
  if (referrer.user_id) {
    const adminIds = await getAdminUserIds(svcClient);
    if (adminIds.has(referrer.user_id)) throw new Error("관리자 계정은 추천인으로 선택할 수 없습니다.");
  }
  return referrer;
}

async function assertLoginIdAvailable(svcClient, loginId) {
  const accounts = await findAccountByLoginId(svcClient, loginId);
  if (accounts.length > 0) throw new Error("이미 사용 중인 아이디입니다.");
}

// 아이디 계정 + 파트너 기록을 함께 만듭니다. 동시에 같은 아이디로 가입하면 먼저 만든 쪽만 남깁니다.
async function createMemberWithPartner(svcClient, { loginId, password, partnerData }) {
  await assertLoginIdAvailable(svcClient, loginId);
  const account = await svcClient.entities.MemberAccount.create({
    login_id: loginId,
    password_hash: await hashPassword(password),
    partner_id: "",
    failed_count: 0,
    locked_until: "",
    last_login_at: "",
  });
  const same = await findAccountByLoginId(svcClient, loginId);
  if (same.length > 1 && same[0].id !== account.id) {
    await svcClient.entities.MemberAccount.delete(account.id).catch(() => {});
    throw new Error("이미 사용 중인 아이디입니다.");
  }
  let partner;
  try {
    partner = await svcClient.entities.Partner.create({
      ...partnerData,
      login_id: loginId,
      referral_code: await generateUniqueReferralCode(svcClient),
    });
  } catch (error) {
    await svcClient.entities.MemberAccount.delete(account.id).catch(() => {});
    throw error;
  }
  await svcClient.entities.MemberAccount.update(account.id, { partner_id: partner.id });
  return { account: { ...account, partner_id: partner.id }, partner };
}

async function logBankChange(svcClient, partner, { oldValue, newValue, action, actor }) {
  await svcClient.entities.BankAccountLog.create({
    partner_id: partner.id,
    partner_name: partner.name || "",
    old_value: oldValue || "",
    new_value: newValue || "",
    action,
    actor: actor || "",
  });
}

async function getReferralOptions(svcClient) {
  const [page, adminIds] = await Promise.all([
    svcClient.entities.Partner.filter({ status: "active" }, { sort: "-created_date", limit: 500 }),
    getAdminUserIds(svcClient),
  ]);
  return pageItems(page)
    .filter((partner) => !partner.user_id || !adminIds.has(partner.user_id))
    .map((partner) => ({
      id: partner.id,
      name: partner.name,
      login_id: partner.login_id || "",
      referral_code: partner.referral_code,
      created_by_admin: Boolean(partner.created_by_admin),
    }))
    .sort((a, b) => Number(b.created_by_admin) - Number(a.created_by_admin));
}

// 회원 본인에게 돌려줄 파트너 정보: 관리자 메모는 빼고 보냅니다.
function memberPartnerView(partner) {
  if (!partner) return partner;
  const { memo: _memo, ...rest } = partner;
  return rest;
}

function publicAdmin(account) {
  return { id: account.id, role: "admin", kind: "admin", login_id: account.login_id, full_name: account.login_id, email: account.login_id };
}

function publicMember(partner, account) {
  return {
    id: account.id,
    role: "user",
    kind: "member",
    login_id: account.login_id,
    full_name: partner.name || account.login_id,
    partner_id: partner.id,
  };
}

async function getReferralRates(svcClient) {
  const page = await svcClient.entities.AppSetting.filter({ key: "referral_rates" }, { limit: 1 });
  const stored = pageItems(page)[0]?.value;
  if (stored) {
    try {
      const parsed = JSON.parse(stored);
      if (
        Array.isArray(parsed) &&
        parsed.length === MAX_REFERRAL_LEVELS &&
        parsed.every((value) => Number.isFinite(Number(value)) && Number(value) >= 0)
      ) {
        return parsed.map(Number);
      }
    } catch {
      // 저장된 값이 올바르지 않으면 기본 요율을 사용합니다.
    }
  }
  const legacyPage = await svcClient.entities.AppSetting.filter({ key: "referral_rate" }, { limit: 1 });
  const legacy = Number(pageItems(legacyPage)[0]?.value);
  const rates = [...DEFAULT_REFERRAL_RATES];
  if (Number.isFinite(legacy) && legacy >= 0) rates[0] = Math.min(legacy, MAX_FIRST_LEVEL_RATE);
  return rates;
}

async function revenueSum(svcClient, query) {
  const result = await svcClient.entities.Revenue.aggregate({ query, sum: ["amount"] });
  return Number(result?.rows?.[0]?.sum_amount ?? 0);
}

async function feeSum(svcClient, query) {
  const result = await svcClient.entities.ReferralFee.aggregate({ query, sum: ["amount"] });
  return Number(result?.rows?.[0]?.sum_amount ?? 0);
}

async function findFeesByRevenue(svcClient, revenueId) {
  const page = await svcClient.entities.ReferralFee.filter({ revenue_id: revenueId }, { limit: MAX_REFERRAL_LEVELS });
  return pageItems(page);
}

async function collectReferralChain(svcClient, partner) {
  const chain = [];
  const visited = new Set([partner.id]);
  let current = partner;
  while (chain.length < MAX_REFERRAL_LEVELS && current.referrer_id && !visited.has(current.referrer_id)) {
    const referrer = await svcClient.entities.Partner.get(current.referrer_id).catch(() => null);
    if (!referrer) break;
    visited.add(referrer.id);
    chain.push(referrer);
    current = referrer;
  }
  return chain;
}

async function createReferralFees(svcClient, partner, revenue, rates) {
  const chain = await collectReferralChain(svcClient, partner);
  const cap = feeCap(revenue.amount);
  let total = 0;
  const fees = [];
  for (let index = 0; index < chain.length; index += 1) {
    const beneficiary = chain[index];
    const rate = rates[index] ?? 0;
    if (rate <= 0 || beneficiary.status !== "active") continue;
    const remaining = cap - total;
    if (remaining <= 0) break;
    const amount = Math.min(feeFor(revenue.amount, rate), remaining);
    if (amount <= 0) continue;
    total += amount;
    fees.push({
      beneficiary_partner_id: beneficiary.id,
      beneficiary_user_id: beneficiary.user_id,
      beneficiary_name: beneficiary.name,
      source_partner_id: partner.id,
      source_name: partner.name,
      revenue_id: revenue.id,
      revenue_date: revenue.revenue_date,
      revenue_amount: revenue.amount,
      level: index + 1,
      rate,
      amount,
      status: "pending",
      paid_date: "",
    });
  }
  if (fees.length === 0) return [];
  return await svcClient.entities.ReferralFee.bulkCreate(fees);
}

// ---------------------------------------------------------------------------
// Partner (member) side
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Member auth: 아이디/비밀번호 회원가입·로그인 (이메일 인증 없음)
// ---------------------------------------------------------------------------
export const registerMember = createServerFn({ method: "POST" })
  .validator(
    z.object({
      referral_code: z.string().trim().max(120).optional().default(""),
      login_id: z.string().trim().max(40),
      password: z.string().max(64),
      phone: z.string().trim().max(30),
      telegram_id: z.string().trim().max(40),
    }),
  )
  .handler(async ({ data, context }) => {
    const svcClient = svc(context);
    const loginId = normalizeLoginId(data.login_id);
    const phone = normalizePhone(data.phone);
    const telegramId = normalizeTelegramId(data.telegram_id);
    const problem =
      validateLoginId(loginId) || validatePassword(data.password) || validatePhone(phone) || validateTelegramId(telegramId);
    if (problem) throw new Error(problem);
    if (REFERRAL_CODE_REQUIRED && !data.referral_code.trim()) throw new Error("추천코드를 입력해 주세요.");

    const referrer = await resolveReferrer(svcClient, data.referral_code);
    const { account, partner } = await createMemberWithPartner(svcClient, {
      loginId,
      password: data.password,
      partnerData: {
        user_id: "",
        user_email: "",
        name: loginId,
        phone,
        telegram_id: telegramId,
        bank_account: "",
        referrer_id: referrer?.id ?? "",
        referrer_name: referrer?.name ?? "",
        referrer_code: referrer?.referral_code ?? "",
        created_by_admin: false,
        status: "pending",
        memo: "",
      },
    });
    const token = await createSession(svcClient, account);
    return { token, user: publicMember(partner, account) };
  });

export const loginMember = createServerFn({ method: "POST" })
  .validator(z.object({ login_id: z.string().trim().max(40), password: z.string().max(64) }))
  .handler(async ({ data, context }) => {
    const svcClient = svc(context);
    const loginId = normalizeLoginId(data.login_id);
    const failMessage = "아이디 또는 비밀번호가 올바르지 않습니다.";
    const account = (await findAccountByLoginId(svcClient, loginId))[0];
    if (!account) {
      await burnPasswordCheck(data.password);
      throw new Error(failMessage);
    }
    const lockedUntil = account.locked_until ? new Date(account.locked_until).getTime() : 0;
    if (lockedUntil > Date.now()) {
      const minutes = Math.ceil((lockedUntil - Date.now()) / 60_000);
      throw new Error(`로그인 시도가 너무 많아 잠겼습니다. ${minutes}분 뒤에 다시 시도해 주세요.`);
    }
    const ok = await verifyPassword(data.password, account.password_hash);
    if (!ok) {
      const failed = (Number(account.failed_count) || 0) + 1;
      const lock = failed >= MAX_FAILED_LOGINS;
      await svcClient.entities.MemberAccount.update(account.id, {
        failed_count: lock ? 0 : failed,
        locked_until: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000).toISOString() : account.locked_until || "",
      });
      throw new Error(lock ? `비밀번호를 ${MAX_FAILED_LOGINS}회 틀려 ${LOCK_MINUTES}분간 잠겼습니다.` : failMessage);
    }
    if (account.role === "admin") {
      await svcClient.entities.MemberAccount.update(account.id, {
        failed_count: 0,
        locked_until: "",
        last_login_at: new Date().toISOString(),
      });
      const token = await createSession(svcClient, account);
      return { token, user: publicAdmin(account) };
    }
    const partner = account.partner_id ? await svcClient.entities.Partner.get(account.partner_id).catch(() => null) : null;
    if (!partner) throw new Error("연결된 파트너 정보가 없습니다. 관리자에게 문의해 주세요.");
    await svcClient.entities.MemberAccount.update(account.id, {
      failed_count: 0,
      locked_until: "",
      last_login_at: new Date().toISOString(),
    });
    const token = await createSession(svcClient, account);
    return { token, user: publicMember(partner, account) };
  });

export const getMemberMe = createServerFn({ method: "GET" })
  .middleware([optionalMember])
  .handler(async ({ context }) => {
    const auth = context.auth;
    if (!auth) return null;
    if (auth.account.role === "admin") return publicAdmin(auth.account);
    return auth.partner ? publicMember(auth.partner, auth.account) : null;
  });

// 처음 한 번만: 관리자 계정이 하나도 없을 때, Supabase에 저장한 SETUP_CODE로 관리자 계정을 만듭니다.
export const setupStatus = createServerFn({ method: "GET" }).handler(async ({ context }) => {
  const admins = await svc(context).entities.MemberAccount.count({ role: "admin" });
  return { needsSetup: admins === 0, setupCodeConfigured: Boolean(Deno.env.get("SETUP_CODE")) };
});

export const setupAdmin = createServerFn({ method: "POST" })
  .validator(z.object({ setup_code: z.string().max(200), login_id: z.string().trim().max(40), password: z.string().max(64) }))
  .handler(async ({ data, context }) => {
    const svcClient = svc(context);
    const expected = Deno.env.get("SETUP_CODE") || "";
    if (!expected) throw new Error("설정 코드(SETUP_CODE)가 아직 등록되지 않았습니다.");
    const given = await sha256Hex(data.setup_code);
    if (given !== (await sha256Hex(expected))) throw new Error("설정 코드가 올바르지 않습니다.");
    if ((await svcClient.entities.MemberAccount.count({ role: "admin" })) > 0) throw new Error("관리자 계정이 이미 있습니다.");
    const loginId = normalizeLoginId(data.login_id);
    if (!/^[a-z][a-z0-9_]{3,19}$/.test(loginId)) throw new Error("아이디는 영문 소문자로 시작하는 4~20자(영문 소문자·숫자·_)로 입력해 주세요.");
    const problem = validatePassword(data.password);
    if (problem) throw new Error(problem);
    await assertLoginIdAvailable(svcClient, loginId);
    const account = await svcClient.entities.MemberAccount.create({
      login_id: loginId,
      password_hash: await hashPassword(data.password),
      role: "admin",
      partner_id: "",
    });
    const token = await createSession(svcClient, account);
    return { token, user: publicAdmin(account) };
  });

export const logoutMember = createServerFn({ method: "POST" })
  .middleware([optionalMember])
  .handler(async ({ context }) => {
    if (context.auth) await svc(context).entities.MemberSession.delete(context.auth.session.id).catch(() => {});
    return { success: true };
  });

export const changeMyPassword = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ current_password: z.string().max(64), new_password: z.string().max(64) }))
  .handler(async ({ data, context }) => {
    const svcClient = svc(context);
    const { account, session } = context.auth;
    if (!(await verifyPassword(data.current_password, account.password_hash))) throw new Error("현재 비밀번호가 올바르지 않습니다.");
    const problem = validatePassword(data.new_password);
    if (problem) throw new Error(problem);
    await svcClient.entities.MemberAccount.update(account.id, { password_hash: await hashPassword(data.new_password) });
    // 다른 기기의 로그인은 끊고 지금 세션만 남깁니다.
    const others = await svcClient.entities.MemberSession.filter({ account_id: account.id }, { limit: 200 });
    await Promise.all(
      pageItems(others)
        .filter((item) => item.id !== session.id)
        .map((item) => svcClient.entities.MemberSession.delete(item.id).catch(() => {})),
    );
    return { success: true };
  });

// ---------------------------------------------------------------------------
// Partner (member) side
// ---------------------------------------------------------------------------
export const updateMyPartner = createServerFn({ method: "POST" })
  .middleware([requireMember])
  .validator(
    z.object({
      name: z.string().trim().min(1, "이름을 입력해 주세요.").max(50),
      phone: z.string().trim().max(30),
      telegram_id: z.string().trim().max(40),
      bank_account: z.string().trim().max(120).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    const svcClient = svc(context);
    const partner = context.member.partner;
    const phone = normalizePhone(data.phone);
    const telegramId = normalizeTelegramId(data.telegram_id);
    const problem = validatePhone(phone) || validateTelegramId(telegramId);
    if (problem) throw new Error(problem);

    const patch = { name: data.name, phone, telegram_id: telegramId };
    const requested = data.bank_account;
    const current = partner.bank_account || "";
    let bankStatus = "unchanged";
    if (requested && requested !== current && requested !== (partner.bank_account_pending || "")) {
      if (!current) {
        // 처음 등록하는 계좌는 바로 저장하고 기록만 남깁니다.
        patch.bank_account = requested;
        await logBankChange(svcClient, partner, { oldValue: "", newValue: requested, action: "set_by_member", actor: partner.login_id });
        bankStatus = "set";
      } else {
        // 이미 등록된 계좌를 바꾸려면 관리자 승인이 필요합니다.
        patch.bank_account_pending = requested;
        patch.bank_account_requested_at = new Date().toISOString();
        await logBankChange(svcClient, partner, { oldValue: current, newValue: requested, action: "requested", actor: partner.login_id });
        bankStatus = "requested";
      }
    }
    const updated = await svcClient.entities.Partner.update(partner.id, patch);
    return { partner: memberPartnerView(updated), bankStatus };
  });

const REFERRAL_TREE_MAX_DEPTH = 5;
const REFERRAL_TREE_MAX_NODES = 63;

// 추천 조직을 좌·우 두 자리(2진 트리)로 보여주기 위한 트리를 만듭니다.
// 추천인의 빈 자리부터 채우고, 두 자리가 모두 차면 트리에서 가장 먼저 비는 자리로 내려갑니다.
async function buildReferralTree(svcClient, partner) {
  const members = [];
  let frontier = [partner.id];
  for (let depth = 1; depth <= REFERRAL_TREE_MAX_DEPTH && frontier.length > 0 && members.length < REFERRAL_TREE_MAX_NODES; depth += 1) {
    const page = await svcClient.entities.Partner.filter({ referrer_id: { $in: frontier } }, { sort: "created_date", limit: 200 });
    const found = pageItems(page);
    for (const item of found) {
      if (members.length >= REFERRAL_TREE_MAX_NODES) break;
      members.push({
        id: item.id,
        name: item.name,
        status: item.status,
        created_date: item.created_date,
        referrer_id: item.referrer_id,
      });
    }
    frontier = found.map((item) => item.id);
  }

  const root = { id: partner.id, name: partner.name, status: partner.status, created_date: partner.created_date, children: [] };
  const nodes = new Map([[root.id, root]]);

  function firstOpenSlot(start) {
    const queue = [start];
    while (queue.length > 0) {
      const current = queue.shift();
      if (!current.children[0]) return { parent: current, side: 0 };
      if (!current.children[1]) return { parent: current, side: 1 };
      queue.push(current.children[0], current.children[1]);
    }
    return null;
  }

  for (const member of members) {
    const referrer = nodes.get(member.referrer_id);
    if (!referrer) continue;
    let slot = !referrer.children[0]
      ? { parent: referrer, side: 0 }
      : !referrer.children[1]
        ? { parent: referrer, side: 1 }
        : firstOpenSlot(root);
    if (!slot) break;
    const node = { id: member.id, name: member.name, status: member.status, created_date: member.created_date, children: [] };
    slot.parent.children[slot.side] = node;
    nodes.set(node.id, node);
  }
  return root;
}

export const getPartnerDashboard = createServerFn({ method: "GET" })
  .middleware([requireMember])
  .handler(async ({ context }) => {
    const svcClient = svc(context);
    const partner = memberPartnerView(context.member.partner);
    const referralRates = await getReferralRates(svcClient);
    const noticePage = await svcClient.entities.Notice.list({ sort: "-created_date", limit: 10 });
    const notices = pageItems(noticePage);
    if (partner.status !== "active") {
      return { partner, referralRates, notices, summary: null, revenues: [], fees: [], referrals: [], referralCount: 0, monthLabel: "", packages: [], packageOrders: [], referralTree: null };
    }

    const { start, end, label } = kstMonthRange();
    const [revenuePage, feePage, referralPage, referralCount, revenueTotal, revenueCount, monthRevenue, feePending, feePaid, packagePage, orderPage, referralTree] = await Promise.all([
      svcClient.entities.Revenue.filter({ partner_id: partner.id }, { sort: "-revenue_date", limit: 100 }),
      svcClient.entities.ReferralFee.filter({ beneficiary_partner_id: partner.id }, { sort: "-created_date", limit: 100 }),
      svcClient.entities.Partner.filter({ referrer_id: partner.id }, { sort: "-created_date", limit: 100 }),
      svcClient.entities.Partner.count({ referrer_id: partner.id }),
      revenueSum(svcClient, { partner_id: partner.id }),
      svcClient.entities.Revenue.count({ partner_id: partner.id }),
      revenueSum(svcClient, { partner_id: partner.id, revenue_date: { $gte: start, $lte: end } }),
      feeSum(svcClient, { beneficiary_partner_id: partner.id, status: "pending" }),
      feeSum(svcClient, { beneficiary_partner_id: partner.id, status: "paid" }),
      svcClient.entities.Package.list({ sort: "price", limit: 100 }),
      svcClient.entities.PackageOrder.filter({ partner_id: partner.id }, { sort: "-created_date", limit: 100 }),
      buildReferralTree(svcClient, partner),
    ]);

    // 하위 회원은 이름·가입일·상태만 보여줍니다 (연락처·계좌는 제외).
    const referrals = pageItems(referralPage).map((item) => ({
      id: item.id,
      name: item.name,
      status: item.status,
      created_date: item.created_date,
    }));

    return {
      partner,
      referralRates,
      monthLabel: label,
      summary: { revenueTotal, revenueCount, monthRevenue, feePending, feePaid },
      revenues: pageItems(revenuePage),
      fees: pageItems(feePage),
      referrals,
      referralCount,
      notices,
      packages: pageItems(packagePage),
      packageOrders: pageItems(orderPage),
      referralTree,
    };
  });

export const getAdminStats = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    const svcClient = svc(context);
    const [statusRows, revenueTotal, feePending, feePaid] = await Promise.all([
      svcClient.entities.Partner.aggregate({ groupBy: "status" }),
      revenueSum(svcClient, {}),
      feeSum(svcClient, { status: "pending" }),
      feeSum(svcClient, { status: "paid" }),
    ]);
    const counts = { pending: 0, active: 0, suspended: 0 };
    for (const row of statusRows?.rows ?? []) {
      if (row.status in counts) counts[row.status] = Number(row.count ?? 0);
    }
    return {
      totalPartners: counts.pending + counts.active + counts.suspended,
      ...counts,
      revenueTotal,
      feePending,
      feePaid,
    };
  });

export const listAdminRevenues = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    const page = await svc(context).entities.Revenue.list({ sort: "-revenue_date", limit: 200 });
    return pageItems(page);
  });

export const listAdminFees = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    const svcClient = svc(context);
    const [feesPage, referralRates] = await Promise.all([
      svcClient.entities.ReferralFee.list({ sort: "-created_date", limit: 200 }),
      getReferralRates(svcClient),
    ]);
    return { fees: pageItems(feesPage), referralRates };
  });

export const listAdminNotices = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    const page = await svc(context).entities.Notice.list({ sort: "-created_date", limit: 50 });
    return pageItems(page);
  });

export const listAdminPartners = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z.object({
      search: z.string().trim().max(60).optional().default(""),
      status: z.enum(["all", ...PARTNER_STATUSES]).optional().default("all"),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const svcClient = svc(context);
    const query = {};
    if (data.status !== "all") query.status = data.status;
    if (data.search) {
      // 저장 형식에 맞춰 검색어를 정규화합니다: 아이디·텔레그램·이메일은 소문자, 추천코드는 대문자.
      const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const raw = data.search;
      const lower = escape(raw.toLowerCase());
      const upper = escape(raw.toUpperCase());
      const asIs = escape(raw);
      const telegram = escape(normalizeTelegramId(raw));
      query.$or = [
        { name: { $regex: asIs } },
        { login_id: { $regex: lower } },
        { referral_code: { $regex: upper } },
        { referral_code: { $regex: lower } },
        { telegram_id: { $regex: telegram || lower } },
        { phone: { $regex: asIs } },
        { user_email: { $regex: lower } },
        { referrer_name: { $regex: asIs } },
      ];
    }
    const page = await svcClient.entities.Partner.filter(query, { sort: "-created_date", limit: 500 });
    return pageItems(page);
  });

export const adminListReferralOptions = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    return getReferralOptions(svc(context));
  });

export const adminUpdatePartner = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1),
      name: z.string().trim().min(1, "이름을 입력해 주세요.").max(50),
      phone: z.string().trim().max(30).optional().default(""),
      telegram_id: z.string().trim().max(40).optional().default(""),
      bank_account: z.string().trim().max(120).optional().default(""),
      status: z.enum(PARTNER_STATUSES),
      memo: z.string().trim().max(300).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const svcClient = svc(context);
    const { id, ...patch } = data;
    patch.phone = normalizePhone(patch.phone);
    patch.telegram_id = normalizeTelegramId(patch.telegram_id);
    const partner = await svcClient.entities.Partner.get(id);
    if ((partner.bank_account || "") !== patch.bank_account) {
      await logBankChange(svcClient, partner, {
        oldValue: partner.bank_account,
        newValue: patch.bank_account,
        action: "admin_changed",
        actor: context.user.email,
      });
    }
    return await svcClient.entities.Partner.update(id, patch);
  });

export const adminReviewBankChange = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1), approve: z.boolean() }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const svcClient = svc(context);
    const partner = await svcClient.entities.Partner.get(data.id);
    const pending = partner.bank_account_pending || "";
    if (!pending) throw new Error("승인 대기 중인 계좌 변경이 없습니다.");
    const patch = { bank_account_pending: "", bank_account_requested_at: "" };
    if (data.approve) patch.bank_account = pending;
    await logBankChange(svcClient, partner, {
      oldValue: partner.bank_account,
      newValue: pending,
      action: data.approve ? "approved" : "rejected",
      actor: context.user.email,
    });
    return await svcClient.entities.Partner.update(partner.id, patch);
  });

export const adminListBankLogs = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ partner_id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const page = await svc(context).entities.BankAccountLog.filter({ partner_id: data.partner_id }, { sort: "-created_date", limit: 20 });
    return pageItems(page);
  });

export const adminCreatePartner = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      login_id: z.string().trim().max(40),
      password: z.string().max(64),
      name: z.string().trim().min(1, "이름을 입력해 주세요.").max(50),
      phone: z.string().trim().max(30).optional().default(""),
      telegram_id: z.string().trim().max(40).optional().default(""),
      bank_account: z.string().trim().max(120).optional().default(""),
      referral_code: z.string().trim().max(120).optional().default(""),
      status: z.enum(PARTNER_STATUSES).optional().default("active"),
      memo: z.string().trim().max(300).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const svcClient = svc(context);
    const loginId = normalizeLoginId(data.login_id);
    const phone = normalizePhone(data.phone);
    const telegramId = normalizeTelegramId(data.telegram_id);
    const problem =
      validateLoginId(loginId) ||
      validatePassword(data.password) ||
      (phone ? validatePhone(phone) : null) ||
      (telegramId ? validateTelegramId(telegramId) : null);
    if (problem) throw new Error(problem);
    const referrer = await resolveReferrer(svcClient, data.referral_code);

    const { partner } = await createMemberWithPartner(svcClient, {
      loginId,
      password: data.password,
      partnerData: {
        user_id: "",
        user_email: "",
        name: data.name,
        phone,
        telegram_id: telegramId,
        bank_account: data.bank_account,
        referrer_id: referrer?.id ?? "",
        referrer_name: referrer?.name ?? "",
        referrer_code: referrer?.referral_code ?? "",
        created_by_admin: true,
        status: data.status,
        memo: data.memo,
      },
    });
    if (data.bank_account) {
      await logBankChange(svcClient, partner, { oldValue: "", newValue: data.bank_account, action: "admin_changed", actor: context.user.email });
    }
    return partner;
  });

// 관리자가 회원의 로그인 아이디/비밀번호를 설정합니다.
// - 기존(이메일 방식) 파트너: 아이디 계정을 새로 만들어 연결
// - 아이디가 있는 파트너: 비밀번호 재설정 (로그인 잠금 해제, 모든 기기 로그아웃)
export const adminSetMemberLogin = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1), login_id: z.string().trim().max(40).optional().default(""), password: z.string().max(64) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const svcClient = svc(context);
    const partner = await svcClient.entities.Partner.get(data.id);
    const problem = validatePassword(data.password);
    if (problem) throw new Error(problem);

    const linked = await svcClient.entities.MemberAccount.filter({ partner_id: partner.id }, { limit: 1 });
    const account = pageItems(linked)[0];
    if (account) {
      await svcClient.entities.MemberAccount.update(account.id, {
        password_hash: await hashPassword(data.password),
        failed_count: 0,
        locked_until: "",
      });
      await revokeSessions(svcClient, account.id);
      return { login_id: account.login_id, created: false };
    }

    const loginId = normalizeLoginId(data.login_id);
    const idProblem = validateLoginId(loginId);
    if (idProblem) throw new Error(idProblem);
    await assertLoginIdAvailable(svcClient, loginId);
    const created = await svcClient.entities.MemberAccount.create({
      login_id: loginId,
      password_hash: await hashPassword(data.password),
      partner_id: partner.id,
      failed_count: 0,
      locked_until: "",
      last_login_at: "",
    });
    const same = await findAccountByLoginId(svcClient, loginId);
    if (same.length > 1 && same[0].id !== created.id) {
      await svcClient.entities.MemberAccount.delete(created.id).catch(() => {});
      throw new Error("이미 사용 중인 아이디입니다.");
    }
    await svcClient.entities.Partner.update(partner.id, { login_id: loginId });
    return { login_id: loginId, created: true };
  });

// 예전 방식(이메일)이나 빈 추천코드를 무작위 코드로 바꾸고, 하위 회원의 추천인 코드도 함께 고칩니다.
export const adminReissueLegacyCodes = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    const svcClient = svc(context);
    const page = await svcClient.entities.Partner.list({ sort: "created_date", limit: 2000 });
    const legacy = pageItems(page).filter((partner) => !partner.referral_code || partner.referral_code.includes("@"));
    let changed = 0;
    for (const partner of legacy) {
      const code = await generateUniqueReferralCode(svcClient);
      await svcClient.entities.Partner.update(partner.id, { referral_code: code });
      const children = await svcClient.entities.Partner.filter({ referrer_id: partner.id }, { limit: 2000 });
      const updates = pageItems(children).map((child) => ({ id: child.id, referrer_code: code }));
      if (updates.length > 0) await svcClient.entities.Partner.bulkUpdate(updates);
      changed += 1;
    }
    return { changed };
  });

export const adminCreateRevenue = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      partner_id: z.string().min(1, "파트너를 선택해 주세요."),
      revenue_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "날짜를 확인해 주세요."),
      amount: z.number().finite().positive("금액을 입력해 주세요.").max(1_000_000_000_000),
      description: z.string().trim().max(200).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const svcClient = svc(context);
    const partner = await svcClient.entities.Partner.get(data.partner_id);
    if (partner.status !== "active") throw new Error("승인된 파트너에게만 매출을 등록할 수 있습니다.");

    const revenue = await svcClient.entities.Revenue.create({
      partner_id: partner.id,
      partner_user_id: partner.user_id,
      partner_name: partner.name,
      revenue_date: data.revenue_date,
      amount: data.amount,
      description: data.description,
    });

    const rates = await getReferralRates(svcClient);
    const fees = await createReferralFees(svcClient, partner, revenue, rates);

    return { revenue, fees };
  });

export const adminUpdateRevenue = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      id: z.string().min(1),
      revenue_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "날짜를 확인해 주세요."),
      amount: z.number().finite().positive("금액을 입력해 주세요.").max(1_000_000_000_000),
      description: z.string().trim().max(200).optional().default(""),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const svcClient = svc(context);
    const revenue = await svcClient.entities.Revenue.get(data.id);
    const fees = await findFeesByRevenue(svcClient, revenue.id);
    if (fees.some((fee) => fee.status === "paid")) {
      throw new Error("이미 지급 완료된 추천 수수료가 있어 매출을 수정할 수 없습니다.");
    }

    const updated = await svcClient.entities.Revenue.update(revenue.id, {
      revenue_date: data.revenue_date,
      amount: data.amount,
      description: data.description,
    });

    if (fees.length > 0) {
      const cap = feeCap(data.amount);
      let total = 0;
      const sorted = [...fees].sort((a, b) => (Number(a.level) || 1) - (Number(b.level) || 1));
      const updates = sorted.map((fee) => {
        const remaining = Math.max(cap - total, 0);
        const amount = Math.min(feeFor(data.amount, Number(fee.rate)), remaining);
        total += amount;
        return { id: fee.id, revenue_date: data.revenue_date, revenue_amount: data.amount, amount };
      });
      await svcClient.entities.ReferralFee.bulkUpdate(updates);
    }
    return updated;
  });

export const adminDeleteRevenue = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const svcClient = svc(context);
    const fees = await findFeesByRevenue(svcClient, data.id);
    if (fees.some((fee) => fee.status === "paid")) {
      throw new Error("이미 지급 완료된 추천 수수료가 있어 매출을 삭제할 수 없습니다.");
    }
    if (fees.length > 0) await svcClient.entities.ReferralFee.deleteMany({ revenue_id: data.id });
    await svcClient.entities.Revenue.delete(data.id);
    return { success: true };
  });

export const adminMarkFeePaid = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const svcClient = svc(context);
    const fee = await svcClient.entities.ReferralFee.get(data.id);
    if (fee.status === "paid") return fee;
    const beneficiary = await svcClient.entities.Partner.get(fee.beneficiary_partner_id).catch(() => null);
    if (beneficiary?.bank_account_pending) {
      throw new Error(`${beneficiary.name}님의 계좌 변경 요청이 승인 대기 중입니다. 계좌 변경을 먼저 처리해 주세요.`);
    }
    return await svcClient.entities.ReferralFee.update(fee.id, { status: "paid", paid_date: kstDateString() });
  });

export const adminCreateNotice = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      title: z.string().trim().min(1, "제목을 입력해 주세요.").max(100),
      content: z.string().trim().min(1, "내용을 입력해 주세요.").max(2000),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    return await svc(context).entities.Notice.create(data);
  });

export const adminDeleteNotice = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    await svc(context).entities.Notice.delete(data.id);
    return { success: true };
  });

export const adminUpdateReferralRates = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(
    z.object({
      referral_rates: z.array(z.number().min(0).max(MAX_FIRST_LEVEL_RATE)).length(MAX_REFERRAL_LEVELS),
    }),
  )
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    const [, ...upperRates] = data.referral_rates;
    const upperTotal = upperRates.reduce((sum, value) => sum + value, 0);
    if (upperTotal > MAX_UPPER_LEVEL_TOTAL_RATE + 1e-9) {
      throw new Error(`2~20대 수수료율 합계는 ${MAX_UPPER_LEVEL_TOTAL_RATE}%를 넘을 수 없습니다.`);
    }
    const svcClient = svc(context);
    const value = JSON.stringify(data.referral_rates);
    const page = await svcClient.entities.AppSetting.filter({ key: "referral_rates" }, { limit: 1 });
    const existing = pageItems(page)[0];
    if (existing) return await svcClient.entities.AppSetting.update(existing.id, { value });
    return await svcClient.entities.AppSetting.create({ key: "referral_rates", value });
  });

// ---------------------------------------------------------------------------
// Packages (패키지): 관리자 등록, 회원 구매 신청 접수
// ---------------------------------------------------------------------------
export const requestPackagePurchase = createServerFn({ method: "POST" })
  .middleware([requireMember])
  .validator(z.object({ package_id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    const svcClient = svc(context);
    const partner = context.member.partner;
    if (partner.status !== "active") throw new Error("승인된 파트너만 패키지를 신청할 수 있습니다.");
    const pkg = await svcClient.entities.Package.get(data.package_id).catch((error) => {
      if (error?.status === 404) return null;
      throw error;
    });
    if (!pkg) throw new Error("패키지를 찾을 수 없습니다.");
    return await svcClient.entities.PackageOrder.create({
      package_id: pkg.id,
      package_name: pkg.name,
      price: pkg.price,
      partner_id: partner.id,
      partner_user_id: partner.user_id || "",
      partner_name: partner.name,
      login_id: partner.login_id || "",
      status: "pending",
    });
  });

export const listAdminPackages = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    const svcClient = svc(context);
    const [packagePage, orderPage] = await Promise.all([
      svcClient.entities.Package.list({ sort: "price", limit: 200 }),
      svcClient.entities.PackageOrder.list({ sort: "-created_date", limit: 200 }),
    ]);
    return { packages: pageItems(packagePage), orders: pageItems(orderPage) };
  });

const packageInput = z.object({
  name: z.string().trim().min(1, "패키지 이름을 입력해 주세요.").max(80),
  price: z.number().finite().min(0, "가격을 0 이상으로 입력해 주세요.").max(1_000_000_000_000),
  description: z.string().trim().max(500).optional().default(""),
});

export const adminCreatePackage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(packageInput)
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    return await svc(context).entities.Package.create(data);
  });

export const adminUpdatePackage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(packageInput.extend({ id: z.string().min(1) }))
  .handler(async ({ data: { id, ...patch }, context }) => {
    assertAdmin(context);
    return await svc(context).entities.Package.update(id, patch);
  });

export const adminDeletePackage = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    await svc(context).entities.Package.delete(data.id);
    return { success: true };
  });

export const adminUpdatePackageOrder = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1), status: z.enum(["pending", "confirmed"]) }))
  .handler(async ({ data, context }) => {
    assertAdmin(context);
    return await svc(context).entities.PackageOrder.update(data.id, { status: data.status });
  });
// ---------------------------------------------------------------------------
// 관리자 대시보드: 총합 현황 · 당일 현황(한국 시간 기준) · 추천 단계별 인원
// ---------------------------------------------------------------------------
function kstDayRangeUtc() {
  const today = kstDateString();
  const start = new Date(`${today}T00:00:00+09:00`);
  const end = new Date(start.getTime() + 864e5);
  return { today, startIso: start.toISOString(), endIso: end.toISOString() };
}

async function sumOf(entity, query, field) {
  const result = await entity.aggregate({ query, sum: [field] });
  return Number(result?.rows?.[0]?.[`sum_${field}`] ?? 0);
}

const DEPTH_GROUP_LIMIT = 10;

async function partnerDepthCounts(svcClient) {
  const page = await svcClient.entities.Partner.list({ sort: "created_date", limit: 5000 });
  const partners = pageItems(page);
  const byId = new Map(partners.map((p) => [p.id, p]));
  const depthCache = new Map();
  function depthOf(partner) {
    if (depthCache.has(partner.id)) return depthCache.get(partner.id);
    const path = [];
    let current = partner;
    let base = 0;
    const seen = new Set();
    while (current) {
      if (depthCache.has(current.id)) {
        base = depthCache.get(current.id);
        break;
      }
      if (seen.has(current.id)) break;
      seen.add(current.id);
      path.push(current);
      current = current.referrer_id ? byId.get(current.referrer_id) : null;
    }
    for (let i = path.length - 1; i >= 0; i -= 1) {
      base += 1;
      depthCache.set(path[i].id, base);
    }
    return depthCache.get(partner.id);
  }
  const counts = new Array(DEPTH_GROUP_LIMIT).fill(0);
  for (const partner of partners) {
    const depth = depthOf(partner);
    counts[Math.min(depth, DEPTH_GROUP_LIMIT) - 1] += 1;
  }
  return counts.map((count, index) => ({
    label: index === 0 ? "최상위 (추천인 없음)" : index === DEPTH_GROUP_LIMIT - 1 ? `${index + 1}단계 이상` : `${index + 1}단계`,
    count,
  }));
}

export const getAdminDashboard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    assertAdmin(context);
    const svcClient = svc(context);
    const E = svcClient.entities;
    const { today, startIso, endIso } = kstDayRangeUtc();
    const createdToday = { created_date: { $gte: startIso, $lt: endIso } };

    const [
      statusRows,
      revenueTotal,
      revenueCount,
      feeTotal,
      feePending,
      feePaid,
      orderTotal,
      orderRows,
      bankPending,
      packageCount,
      newPartnersToday,
      revenueToday,
      revenueCountToday,
      feeToday,
      feePaidToday,
      orderTotalToday,
      orderCountToday,
      depthCounts,
    ] = await Promise.all([
      E.Partner.aggregate({ groupBy: "status" }),
      sumOf(E.Revenue, {}, "amount"),
      E.Revenue.count({}),
      sumOf(E.ReferralFee, {}, "amount"),
      sumOf(E.ReferralFee, { status: "pending" }, "amount"),
      sumOf(E.ReferralFee, { status: "paid" }, "amount"),
      sumOf(E.PackageOrder, {}, "price"),
      E.PackageOrder.aggregate({ groupBy: "status" }),
      E.Partner.count({ bank_account_pending: { $gt: "" } }),
      E.Package.count({}),
      E.Partner.count(createdToday),
      sumOf(E.Revenue, { revenue_date: today }, "amount"),
      E.Revenue.count({ revenue_date: today }),
      sumOf(E.ReferralFee, createdToday, "amount"),
      sumOf(E.ReferralFee, { status: "paid", paid_date: today }, "amount"),
      sumOf(E.PackageOrder, createdToday, "price"),
      E.PackageOrder.count(createdToday),
      partnerDepthCounts(svcClient),
    ]);

    const partners = { pending: 0, active: 0, suspended: 0 };
    for (const row of statusRows?.rows ?? []) {
      if (row.status in partners) partners[row.status] = Number(row.count ?? 0);
    }
    const orders = { pending: 0, confirmed: 0 };
    for (const row of orderRows?.rows ?? []) {
      if (row.status in orders) orders[row.status] = Number(row.count ?? 0);
    }

    return {
      today,
      total: {
        partners: partners.pending + partners.active + partners.suspended,
        ...partners,
        revenueTotal,
        revenueCount,
        feeTotal,
        feePending,
        feePaid,
        orderTotal,
        orderPending: orders.pending,
        orderConfirmed: orders.confirmed,
        bankPending,
        packageCount,
      },
      day: {
        newPartners: newPartnersToday,
        revenue: revenueToday,
        revenueCount: revenueCountToday,
        fee: feeToday,
        feePaid: feePaidToday,
        orderTotal: orderTotalToday,
        orderCount: orderCountToday,
      },
      depthCounts,
    };
  });

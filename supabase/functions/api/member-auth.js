// 회원·관리자 아이디/비밀번호 인증 (Deno, Web Crypto)

// ---------------------------------------------------------------------------
// 회원 아이디/비밀번호 인증 (이메일 인증 없음)
// 비밀번호: PBKDF2-SHA256 (Workers 최대치 100,000회) + 16바이트 솔트
// 세션: 32바이트 무작위 토큰, DB에는 SHA-256 해시만 저장
// ---------------------------------------------------------------------------

export const MEMBER_TOKEN_HEADER = "x-member-token";
export const SESSION_DAYS = 14;
export const MAX_FAILED_LOGINS = 5;
export const LOCK_MINUTES = 15;
const PBKDF2_ITERATIONS = 100_000;

export const LOGIN_ID_RULE = /^[a-z][a-z0-9_]{3,19}$/;
export const LOGIN_ID_MESSAGE = "아이디는 영문 소문자로 시작하는 4~20자(영문 소문자·숫자·_)로 입력해 주세요.";
const RESERVED_IDS = new Set(["admin", "administrator", "root", "system", "logis", "manager", "support"]);

export function normalizeLoginId(value) {
  return String(value || "").trim().toLowerCase();
}

export function validateLoginId(loginId) {
  if (!LOGIN_ID_RULE.test(loginId)) return LOGIN_ID_MESSAGE;
  if (RESERVED_IDS.has(loginId)) return "사용할 수 없는 아이디입니다.";
  return null;
}

export function validatePassword(password) {
  const value = String(password || "");
  if (value.length < 8 || value.length > 64) return "비밀번호는 8~64자로 입력해 주세요.";
  if (!/[A-Za-z]/.test(value) || !/[0-9]/.test(value)) return "비밀번호는 영문과 숫자를 함께 포함해야 합니다.";
  return null;
}

export function normalizeTelegramId(value) {
  return String(value || "").trim().replace(/^@+/, "").toLowerCase();
}

export function validateTelegramId(value) {
  return /^[a-z0-9_]{5,32}$/.test(value) ? null : "텔레그램 아이디는 @ 없이 영문·숫자·_ 5~32자로 입력해 주세요.";
}

export function normalizePhone(value) {
  return String(value || "").trim().replace(/[^\d-]/g, "");
}

export function validatePhone(value) {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 9 && digits.length <= 15 ? null : "전화번호를 확인해 주세요.";
}

const enc = new TextEncoder();

function toB64(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function fromB64(text) {
  const s = atob(text);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i += 1) out[i] = s.charCodeAt(i);
  return out;
}

function toB64Url(bytes) {
  return toB64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function equalBytes(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function pbkdf2(password, salt, iterations) {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, PBKDF2_ITERATIONS);
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toB64(salt)}$${toB64(hash)}`;
}

export async function verifyPassword(password, stored) {
  const [scheme, iter, saltB64, hashB64] = String(stored || "").split("$");
  if (scheme !== "pbkdf2" || !saltB64 || !hashB64) return false;
  const hash = await pbkdf2(password, fromB64(saltB64), Number(iter) || PBKDF2_ITERATIONS);
  return equalBytes(hash, fromB64(hashB64));
}

// 존재하지 않는 아이디에도 같은 시간만큼 계산해 아이디 존재 여부가 드러나지 않게 합니다.
let dummyHash = null;
export async function burnPasswordCheck(password) {
  dummyHash ??= await hashPassword("dummy-password-0");
  await verifyPassword(password, dummyHash);
}

export async function sha256Hex(text) {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(text)));
  return [...digest].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function newSessionToken() {
  return toB64Url(crypto.getRandomValues(new Uint8Array(32)));
}

const pageItems = (res) => (Array.isArray(res) ? res : res?.items ?? []);

export async function findAccountByLoginId(svcClient, loginId) {
  const page = await svcClient.entities.MemberAccount.filter({ login_id: loginId }, { sort: "created_date", limit: 5 });
  return pageItems(page);
}

export async function createSession(svcClient, account) {
  const token = newSessionToken();
  const expires = new Date(Date.now() + SESSION_DAYS * 86_400_000).toISOString();
  await svcClient.entities.MemberSession.create({
    token_hash: await sha256Hex(token),
    account_id: account.id,
    partner_id: account.partner_id || "",
    expires_at: expires,
  });
  return token;
}

export async function revokeSessions(svcClient, accountId) {
  await svcClient.entities.MemberSession.deleteMany({ account_id: accountId });
}

// 세션 토큰 → { session, account, partner } (관리자 계정은 partner가 null)
export async function resolveSession(svcClient, token) {
  if (!token || token.length < 20 || token.length > 100) return null;
  const tokenHash = await sha256Hex(token);
  const page = await svcClient.entities.MemberSession.filter({ token_hash: tokenHash }, { limit: 1 });
  const session = pageItems(page)[0];
  if (!session) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) {
    await svcClient.entities.MemberSession.delete(session.id).catch(() => {});
    return null;
  }
  const account = await svcClient.entities.MemberAccount.get(session.account_id).catch(() => null);
  if (!account) return null;
  if (account.role === "admin" || account.role === "staff") return { session, account, partner: null, tokenHash };
  if (!account.partner_id) return null;
  const partner = await svcClient.entities.Partner.get(account.partner_id).catch(() => null);
  if (!partner) return null;
  return { session, account, partner, tokenHash };
}

// 서버 함수에 붙이는 표시: 실제 확인은 index.js 디스패처가 합니다.
export const requireUser = { kind: "user" };
export const requireMember = { kind: "member" };
export const optionalMember = { kind: "optionalMember" };

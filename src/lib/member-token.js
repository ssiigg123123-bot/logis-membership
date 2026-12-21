// 회원(아이디/비밀번호) 세션 토큰을 브라우저에 보관합니다.
// 관리자는 Base44 계정으로, 회원은 이 앱의 자체 계정으로 로그인합니다.
const KEY = "logis_member_token";

export function getMemberToken() {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setMemberToken(token) {
  try {
    window.localStorage.setItem(KEY, token);
  } catch {
    // 저장소를 쓸 수 없는 브라우저: 이번 페이지에서만 로그인이 유지됩니다.
  }
}

export function clearMemberToken() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // 무시
  }
}

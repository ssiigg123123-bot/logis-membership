// 로그인 후 돌아갈 화면: 같은 앱 안의 경로만 허용합니다.
export function safeReturnTo(value) {
  const path = typeof value === "string" ? value : "";
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  if (["/login", "/register", "/setup"].some((p) => path === p || path.startsWith(`${p}?`))) return null;
  return path;
}

export const returnToSearch = (returnTo) => (safeReturnTo(returnTo) ? { returnTo } : {});

// 요청 하나를 처리합니다: 로그인 확인 → 입력 검사 → 서버 함수 실행
import * as handlers from "./handlers.js";
import { serviceClient } from "./db.js";
import { resolveSession } from "./member-auth.js";

const unauthorized = () => Object.assign(new Error("로그인이 필요합니다."), { status: 401 });

function validationMessage(error) {
  const issue = error?.issues?.[0];
  if (!issue) return error?.message || "입력값을 확인해 주세요.";
  return issue.message && !issue.message.startsWith("Invalid") && !issue.message.startsWith("Too") ? issue.message : "입력값을 확인해 주세요.";
}

export async function dispatch({ fn, data, token }) {
  const def = Object.hasOwn(handlers, fn) ? handlers[fn] : null;
  if (!def?.__serverFn) throw Object.assign(new Error("알 수 없는 요청입니다."), { status: 404 });

  const context = { svc: serviceClient, auth: null, user: null, member: null };
  const kinds = def.middleware.map((m) => m.kind);
  if (kinds.length) {
    const auth = await resolveSession(serviceClient, token);
    context.auth = auth;
    for (const kind of kinds) {
      if (kind === "user") {
        if (!auth) throw unauthorized();
        const staff = auth.account.role === "staff";
        // 부관리자(staff)는 관리자 화면을 쓰되 staff 표시로 일부 기능(관리자 비밀번호 등)을 막습니다.
        context.user = { id: auth.account.id, email: auth.account.login_id, role: staff ? "admin" : auth.account.role, staff };
      } else if (kind === "member") {
        if (!auth || auth.account.role !== "member" || !auth.partner) throw unauthorized();
        context.member = auth;
      } else if (kind === "optionalMember") {
        context.member = auth && auth.partner ? auth : null;
      }
    }
  }

  let input = data ?? {};
  if (def.validator) {
    const result = def.validator.safeParse(input);
    if (!result.success) throw Object.assign(new Error(validationMessage(result.error)), { status: 400 });
    input = result.data;
  }
  return await def.handler({ data: input, context });
}

// 로지스 멤버십 서버 API (Supabase Edge Function)
// 요청: POST { fn: "함수이름", data: {...} }, 로그인 토큰은 x-member-token 헤더
import { dispatch } from "./dispatch.js";
import { MEMBER_TOKEN_HEADER } from "./member-auth.js";

const ALLOWED_ORIGINS = (Deno.env.get("ALLOWED_ORIGINS") || "*").split(",").map((v) => v.trim()).filter(Boolean);

function corsHeaders(req) {
  const origin = req.headers.get("origin") || "";
  const allow = ALLOWED_ORIGINS.includes("*") ? "*" : ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0] || "";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": `content-type, ${MEMBER_TOKEN_HEADER}, authorization, apikey, x-client-info`,
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(req, status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(req), "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders(req) });
  if (req.method !== "POST") return json(req, 405, { error: "POST only" });
  let body;
  try {
    body = await req.json();
  } catch {
    return json(req, 400, { error: "잘못된 요청입니다." });
  }
  try {
    const result = await dispatch({ fn: String(body?.fn || ""), data: body?.data, token: req.headers.get(MEMBER_TOKEN_HEADER) });
    return json(req, 200, { result: result ?? null });
  } catch (error) {
    const status = Number(error?.status) || 400;
    if (status >= 500 || !error?.message) console.error(error);
    const message = status >= 500 ? "서버 오류가 발생했습니다." : error.message;
    // DB 내부 오류 문구는 그대로 보내지 않습니다.
    const safe = error?.severity ? "처리 중 오류가 발생했습니다." : message;
    if (error?.severity) console.error(error);
    return json(req, status, { error: safe });
  }
});

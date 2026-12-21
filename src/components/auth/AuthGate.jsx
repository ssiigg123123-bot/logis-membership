import { redirect } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { authQuery } from "@/lib/AuthContext";

// 로그인이 필요한 화면(_authed 아래)을 지킵니다. 로그인하지 않았으면 /login 으로 보냅니다.
export async function requireSignedIn({ context, location }) {
  const { user } = await context.queryClient.ensureQueryData(authQuery);
  if (user) return { user };
  throw redirect({ to: "/login", search: { returnTo: location.href } });
}

export function AuthGateError({ error }) {
  return <DefaultCatchBoundary error={error} />;
}

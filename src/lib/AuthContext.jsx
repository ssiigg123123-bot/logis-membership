import { createContext, useContext, useMemo } from "react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { clearMemberToken, getMemberToken } from "@/lib/member-token";
import { getMemberMe, logoutMember } from "@/lib/server-fns";

// 로그인한 사람(회원 또는 관리자). 둘 다 이 앱의 아이디/비밀번호 계정입니다.
export const authQuery = queryOptions({
  queryKey: ["auth", "me"],
  queryFn: async () => {
    if (!getMemberToken()) return { user: null, error: null };
    try {
      const user = await getMemberMe();
      if (!user) clearMemberToken();
      return { user, error: null };
    } catch (err) {
      if (err?.status === 401) {
        clearMemberToken();
        return { user: null, error: null };
      }
      throw err;
    }
  },
  staleTime: Infinity,
  retry: false,
});

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const { data, error, isPending } = useQuery(authQuery);

  const value = useMemo(
    () => ({
      user: data?.user ?? null,
      isAuthenticated: !!data?.user,
      isLoadingAuth: isPending,
      authError: error ? { type: "unknown", message: error.message ?? "Failed to load session" } : null,
      refresh: () => queryClient.fetchQuery({ ...authQuery, staleTime: 0 }),
      logout: async () => {
        await logoutMember().catch(() => {});
        clearMemberToken();
        queryClient.clear();
        window.location.hash = "#/login";
        window.location.reload();
      },
    }),
    [data, error, isPending, queryClient],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}

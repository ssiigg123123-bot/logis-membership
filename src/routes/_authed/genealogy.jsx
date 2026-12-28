import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { getMyGenealogy, getPartnerDashboard } from "@/lib/server-fns";
import PartnerPending from "@/components/partner/PartnerPending";
import MemberPage from "@/components/partner/MemberPage";
import GenealogyTree from "@/components/genealogy/GenealogyTree";

export const Route = createFileRoute("/_authed/genealogy")({
  loader: async ({ context }) => {
    if (context.user?.role === "admin") return null;
    const dash = await getPartnerDashboard();
    const tree = dash?.partner?.status === "active" ? await getMyGenealogy() : null;
    return { dash, tree };
  },
  head: () => ({ meta: [{ title: "계보도 | APR GLOBAL" }] }),
  component: GenealogyRoute,
});

function GenealogyRoute() {
  const data = Route.useLoaderData();
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin";
  useEffect(() => {
    if (isAdmin) navigate({ to: "/admin/genealogy", replace: true });
  }, [isAdmin, navigate]);
  if (isAdmin || !data?.dash?.partner) return null;
  const { dash, tree } = data;
  if (dash.partner.status !== "active") return <PartnerPending data={dash} />;
  const count = Math.max(0, (tree?.nodes?.length ?? 1) - 1);
  return (
    <MemberPage partner={dash.partner}>
      <div>
        <p className="label-xs">GENEALOGY</p>
        <h1 className="mt-1.5 text-lg font-bold text-foreground">내 계보도</h1>
        <p className="mt-1 text-xs text-muted-foreground">내 아래 전체 {count.toLocaleString("ko-KR")}명</p>
      </div>
      <GenealogyTree nodes={tree?.nodes || []} rootId={tree?.rootId || ""} defaultDepth={4} />
    </MemberPage>
  );
}

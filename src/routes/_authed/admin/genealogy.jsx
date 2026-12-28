import { createFileRoute } from "@tanstack/react-router";
import { getAdminGenealogy } from "@/lib/server-fns";
import GenealogyTree from "@/components/genealogy/GenealogyTree";

export const Route = createFileRoute("/_authed/admin/genealogy")({
  loader: () => getAdminGenealogy(),
  head: () => ({ meta: [{ title: "계보도 | APR GLOBAL" }] }),
  component: AdminGenealogyRoute,
});

function AdminGenealogyRoute() {
  const data = Route.useLoaderData();
  return (
    <div className="space-y-4">
      <div>
        <p className="label-xs">GENEALOGY</p>
        <h2 className="mt-1.5 text-lg font-bold text-foreground">전체 계보도</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          전체 {(data?.total ?? 0).toLocaleString("ko-KR")}명 · 최대 {(data?.maxLevel ?? 0).toLocaleString("ko-KR")}단계. 아이디로 찾으면 그 회원까지 펼치고 위 라인을 보여줍니다.
        </p>
      </div>
      <GenealogyTree nodes={data?.nodes || []} defaultDepth={4} searchable />
    </div>
  );
}

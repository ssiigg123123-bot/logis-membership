import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@/lib/server-fns";
import { Loader2, RefreshCw, Search } from "lucide-react";
import { toast } from "sonner";
import { adminReissueLegacyCodes, listAdminPartners } from "@/lib/server-fns";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PARTNER_STATUS_CLASSES, PARTNER_STATUS_LABELS, formatDate } from "@/lib/format";
import PartnerEditDialog from "./PartnerEditDialog";
import PartnerCreateDialog from "./PartnerCreateDialog";
import ExcelDownloadButton from "./ExcelDownloadButton";

export default function PartnersTab() {
  const listPartners = useServerFn(listAdminPartners);
  const reissueCodes = useServerFn(adminReissueLegacyCodes);
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [editing, setEditing] = useState(null);
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSearch(searchInput.trim()), 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data: partners = [], isFetching } = useQuery({
    queryKey: ["admin-partners", search, status],
    queryFn: () => listPartners({ data: { search, status } }),
    placeholderData: (previous) => previous,
  });

  const hasLegacyCodes = false; // 추천인은 아이디로만 받으므로 예전 코드 변환은 쓰지 않습니다.
  const reissue = useMutation({
    mutationFn: () => reissueCodes(),
    onSuccess: (result) => {
      toast.success(`추천코드 ${result.changed}건을 새 코드로 바꿨습니다.`);
      queryClient.invalidateQueries({ queryKey: ["admin-partners"] });
    },
    onError: (err) => toast.error(err?.message || "추천코드를 바꾸지 못했습니다."),
  });

  function confirmReissue() {
    if (window.confirm("이메일로 된 예전 추천코드를 모두 새 무작위 코드로 바꿉니다. 회원이 이미 공유한 예전 코드는 더 이상 쓸 수 없게 됩니다. 진행할까요?")) {
      reissue.mutate();
    }
  }

  function openEdit(partner) {
    setEditing(partner);
    setEditOpen(true);
  }

  return (
    <Card>
      <CardHeader className="gap-4 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="label-xs">MEMBER LIST</p>
          <CardTitle className="mt-1.5 text-base">회원 목록</CardTitle>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative sm:w-56">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="이름·아이디·텔레그램·전화"
              className="pl-9"
              aria-label="회원 검색"
            />
          </div>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="sm:w-36" aria-label="상태 필터">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">전체 상태</SelectItem>
              <SelectItem value="pending">승인 대기</SelectItem>
              <SelectItem value="active">활동 중</SelectItem>
              <SelectItem value="suspended">이용 정지</SelectItem>
            </SelectContent>
          </Select>
          {hasLegacyCodes && (
            <Button size="sm" variant="outline" onClick={confirmReissue} disabled={reissue.isPending}>
              {reissue.isPending ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : <RefreshCw className="mr-1.5 h-4 w-4" aria-hidden="true" />}
              예전 코드 재발급
            </Button>
          )}
          <ExcelDownloadButton type="partners" />
          <PartnerCreateDialog />
        </div>
      </CardHeader>
      <CardContent>
        {isFetching && partners.length === 0 ? (
          <div className="flex items-center justify-center py-10 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          </div>
        ) : partners.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">조건에 맞는 회원이 없습니다.</p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>회원</TableHead>
                  <TableHead>추천 코드(아이디)</TableHead>
                  <TableHead>추천인</TableHead>
                  <TableHead>상태</TableHead>
                  <TableHead>가입일</TableHead>
                  <TableHead className="text-right">관리</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {partners.map((partner) => (
                  <TableRow key={partner.id}>
                    <TableCell>
                      <p className="font-semibold text-foreground">{partner.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {partner.login_id || partner.user_email || "아이디 없음"}
                        {partner.telegram_id ? ` · @${partner.telegram_id}` : ""}
                      </p>
                      {(partner.bank_account_pending || partner.bnb_address_pending) && (
                        <Badge variant="outline" className="mt-1 border-amber-300 bg-amber-50 text-amber-800">
                          주소 변경 요청
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs font-semibold text-foreground">{partner.login_id || "-"}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{partner.referrer_name || "-"}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={PARTNER_STATUS_CLASSES[partner.status]}>
                        {PARTNER_STATUS_LABELS[partner.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(partner.created_date)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => openEdit(partner)}>
                        관리
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
      <PartnerEditDialog partner={editing} open={editOpen} onOpenChange={setEditOpen} />
    </Card>
  );
}

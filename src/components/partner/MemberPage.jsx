import { useState } from "react";
import PartnerSidebar from "./PartnerSidebar";
import PartnerProfileDialog from "./PartnerProfileDialog";

// 회원 화면 공통 틀: 왼쪽 메뉴 + 본문 + 정보 수정 창
export default function MemberPage({ partner, children }) {
  const [editOpen, setEditOpen] = useState(false);
  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <PartnerSidebar partner={partner} onEdit={() => setEditOpen(true)} />
      <div className="min-w-0 flex-1 space-y-6">
        {typeof children === "function" ? children({ openEdit: () => setEditOpen(true) }) : children}
      </div>
      <PartnerProfileDialog open={editOpen} onOpenChange={setEditOpen} partner={partner} />
    </div>
  );
}

import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@/lib/server-fns";
import { toast } from "sonner";
import { adminDeletePackage } from "@/lib/server-fns";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatWon } from "@/lib/format";
import PackageListCard from "./PackageListCard";
import PackageOrdersCard from "./PackageOrdersCard";
import PackageDialog from "./PackageDialog";

export default function PackagesTab({ data }) {
  const { packages = [], orders = [] } = data || {};
  const router = useRouter();
  const queryClient = useQueryClient();
  const removePackage = useServerFn(adminDeletePackage);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const deleteMutation = useMutation({
    mutationFn: (id) => removePackage({ data: { id } }),
    onSuccess: () => {
      toast.success("패키지를 삭제했습니다.");
      setDeleting(null);
      queryClient.invalidateQueries();
      router.invalidate();
    },
    onError: (err) => {
      toast.error(err?.message || "삭제에 실패했습니다.");
      setDeleting(null);
    },
  });

  function openCreate() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(pkg) {
    setEditing(pkg);
    setDialogOpen(true);
  }

  return (
    <div className="space-y-6">
      <PackageListCard packages={packages} onCreate={openCreate} onEdit={openEdit} onDelete={setDeleting} />
      <PackageOrdersCard orders={orders} />

      <PackageDialog open={dialogOpen} onOpenChange={setDialogOpen} pkg={editing} />

      <AlertDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>패키지를 삭제할까요?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting ? `${deleting.name} · ${formatWon(deleting.price)}` : ""} 삭제하면 회원 페이지의 패키지 구매란에서 사라집니다. 이미 접수된 구매 신청 내역은 그대로 남습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && deleteMutation.mutate(deleting.id)}>삭제</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
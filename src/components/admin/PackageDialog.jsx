import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useServerFn } from "@/lib/server-fns";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { adminCreatePackage, adminUpdatePackage } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function PackageDialog({ open, onOpenChange, pkg }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const createPackage = useServerFn(adminCreatePackage);
  const updatePackage = useServerFn(adminUpdatePackage);
  const isEdit = Boolean(pkg);
  const [form, setForm] = useState({ name: "", price: "", description: "" });

  useEffect(() => {
    if (!open) return;
    setForm({
      name: pkg?.name || "",
      price: pkg ? String(pkg.price ?? "") : "",
      description: pkg?.description || "",
    });
  }, [open, pkg]);

  const mutation = useMutation({
    mutationFn: (payload) =>
      isEdit ? updatePackage({ data: { id: pkg.id, ...payload } }) : createPackage({ data: payload }),
    onSuccess: () => {
      toast.success(isEdit ? "패키지를 수정했습니다." : "패키지를 등록했습니다.");
      onOpenChange(false);
      queryClient.invalidateQueries();
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "저장에 실패했습니다."),
  });

  function submit(event) {
    event.preventDefault();
    const name = form.name.trim();
    const price = Number(String(form.price).replaceAll(",", ""));
    if (!name) {
      toast.error("패키지 이름을 입력해 주세요.");
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      toast.error("가격을 0 이상으로 입력해 주세요.");
      return;
    }
    mutation.mutate({ name, price: Math.round(price), description: form.description.trim() });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEdit ? "패키지 수정" : "패키지 등록"}</DialogTitle>
          <DialogDescription>회원 페이지의 패키지 구매란에 표시되는 내용입니다.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="package-name">패키지 이름</Label>
            <Input
              id="package-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              maxLength={80}
              placeholder="예: 스타터 패키지"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="package-price">가격 (원)</Label>
            <Input
              id="package-price"
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              placeholder="0"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="package-description">설명</Label>
            <Textarea
              id="package-description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              maxLength={500}
              rows={4}
              placeholder="패키지 설명을 입력해 주세요."
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              취소
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              {isEdit ? "수정" : "등록"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
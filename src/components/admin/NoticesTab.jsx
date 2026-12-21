import { useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@/lib/server-fns";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { adminCreateNotice, adminDeleteNotice } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatDate } from "@/lib/format";

export default function NoticesTab({ notices }) {
  const router = useRouter();
  const createNotice = useServerFn(adminCreateNotice);
  const deleteNotice = useServerFn(adminDeleteNotice);
  const [form, setForm] = useState({ title: "", content: "" });

  const createMutation = useMutation({
    mutationFn: (values) => createNotice({ data: values }),
    onSuccess: () => {
      toast.success("공지사항을 등록했습니다.");
      setForm({ title: "", content: "" });
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "등록에 실패했습니다."),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteNotice({ data: { id } }),
    onSuccess: () => {
      toast.success("공지사항을 삭제했습니다.");
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "삭제에 실패했습니다."),
  });

  function submit(event) {
    event.preventDefault();
    if (!form.title.trim()) {
      toast.error("제목을 입력해 주세요.");
      return;
    }
    if (!form.content.trim()) {
      toast.error("내용을 입력해 주세요.");
      return;
    }
    createMutation.mutate({ title: form.title.trim(), content: form.content.trim() });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card className="lg:col-span-2">
        <CardHeader className="pb-4">
          <CardTitle className="text-base">공지 작성</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="notice-title">제목</Label>
              <Input id="notice-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={100} placeholder="공지 제목" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notice-content">내용</Label>
              <Textarea id="notice-content" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} maxLength={2000} rows={5} placeholder="파트너에게 전달할 내용을 입력하세요" required />
            </div>
            <Button type="submit" className="w-full font-semibold" disabled={createMutation.isPending}>
              {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              공지 등록
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="lg:col-span-3">
        <CardHeader className="pb-4">
          <CardTitle className="text-base">등록된 공지사항</CardTitle>
        </CardHeader>
        <CardContent>
          {notices.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">등록된 공지사항이 없습니다.</p>
          ) : (
            <ul className="divide-y divide-border">
              {notices.map((notice) => (
                <li key={notice.id} className="flex items-start justify-between gap-3 py-4 first:pt-0 last:pb-0">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground">{notice.title}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(notice.created_date)}</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{notice.content}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteMutation.mutate(notice.id)}
                    aria-label="공지 삭제"
                    className="shrink-0 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

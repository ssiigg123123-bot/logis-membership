import { Megaphone } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/format";

export default function NoticeList({ notices }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Megaphone className="h-4 w-4 text-primary" aria-hidden="true" />
          공지사항
        </CardTitle>
      </CardHeader>
      <CardContent>
        {notices.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">등록된 공지사항이 없습니다.</p>
        ) : (
          <ul className="space-y-4">
            {notices.slice(0, 5).map((notice) => (
              <li key={notice.id} className="border-b border-border pb-4 last:border-0 last:pb-0">
                <p className="text-sm font-semibold text-foreground">{notice.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(notice.created_date)}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{notice.content}</p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

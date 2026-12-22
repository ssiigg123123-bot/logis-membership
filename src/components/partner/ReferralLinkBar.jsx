import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function ReferralLinkBar({ referralCode }) {
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLink(`${window.location.origin}${window.location.pathname}#/register?ref=${encodeURIComponent(referralCode || "")}`);
  }, [referralCode]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast.success("추천 링크를 복사했습니다.");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("복사에 실패했습니다.");
    }
  }

  return (
    <Card>
      <CardContent className="p-4">
        <p className="text-xs font-semibold text-muted-foreground">추천 링크</p>
        <div className="mt-2 flex items-center gap-2">
          <Input readOnly value={link} className="font-mono text-sm" aria-label="추천 링크" />
          <Button variant="outline" onClick={copy} className="shrink-0">
            {copied ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            복사
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
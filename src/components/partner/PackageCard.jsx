import { useRouter } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@/lib/server-fns";
import { Loader2, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { requestPackagePurchase } from "@/lib/server-fns";
import { Button } from "@/components/ui/button";

function splitName(name = "") {
  const match = String(name).trim().match(/^([\d,]+)\s*(.*)$/);
  if (!match) return { number: String(name), label: "" };
  return { number: match[1], label: match[2] || "패키지" };
}

export default function PackageCard({ pkg }) {
  const router = useRouter();
  const requestPurchase = useServerFn(requestPackagePurchase);
  const mutation = useMutation({
    mutationFn: () => requestPurchase({ data: { package_id: pkg.id } }),
    onSuccess: () => {
      toast.success(`${pkg.name} 구매를 신청했습니다.`);
      router.invalidate();
    },
    onError: (err) => toast.error(err?.message || "신청에 실패했습니다."),
  });

  const { number, label } = splitName(pkg.name);

  return (
    <div className="relative flex flex-col items-center gap-3 overflow-hidden rounded-2xl border border-slate-700/60 bg-gradient-to-b from-slate-900 to-slate-950 p-5 text-center shadow-lg">
      <div className="pointer-events-none absolute -top-14 left-1/2 h-32 w-32 -translate-x-1/2 rounded-full bg-emerald-500/20 blur-2xl" aria-hidden="true" />
      <div className="relative">
        <div className="text-3xl font-extrabold tracking-tight text-white">{number}</div>
        {label ? <div className="mt-1 text-sm font-medium text-slate-400">{label}</div> : null}
      </div>
      {pkg.description ? (
        <p className="relative flex-1 whitespace-pre-line text-sm text-slate-300">{pkg.description}</p>
      ) : (
        <div className="relative flex-1" />
      )}
      <Button
        size="sm"
        className="relative w-full rounded-full border-0 bg-gradient-to-r from-emerald-800 via-teal-700 to-amber-800 text-white shadow-none hover:from-emerald-700 hover:via-teal-600 hover:to-amber-700"
        onClick={() => mutation.mutate()}
        disabled={mutation.isPending}
      >
        {mutation.isPending ? (
          <Loader2 className="mr-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <ShoppingBag className="mr-1.5 h-4 w-4" aria-hidden="true" />
        )}
        구매 신청
      </Button>
    </div>
  );
}
import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { useServerFn } from "@/lib/server-fns";
import { listAdminPackages } from "@/lib/server-fns";
import { formatWon } from "@/lib/format";

// 관리자 화면이 열려 있는 동안 15초마다 패키지 구매 신청을 확인하고,
// 새 신청이 들어오면 화면 알림 + 소리 + 브라우저 알림 + 탭 제목 깜빡임으로 알려 줍니다.
const POLL_MS = 15000;
const SEEN_KEY = "logis_admin_seen_orders";
const SOUND_KEY = "logis_admin_order_sound";

function readStore(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStore(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // 저장이 안 되는 브라우저에서는 이번 접속 동안만 기억합니다.
  }
}

let audioCtx = null;

function getAudio() {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  return audioCtx;
}

// 브라우저는 사용자가 화면을 한 번 누르기 전에는 소리를 막으므로, 첫 클릭 때 소리를 깨워 둡니다.
function unlockAudio() {
  const ctx = getAudio();
  if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
}

export function playChime() {
  const ctx = getAudio();
  if (!ctx) return;
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  const start = ctx.currentTime + 0.05;
  const notes = [880, 1175, 880, 1175, 880, 1175];
  notes.forEach((freq, i) => {
    const t = start + i * 0.22;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.35, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.21);
  });
}

function showBrowserNotification(title, body) {
  try {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    const n = new Notification(title, { body, tag: "logis-order", renotify: true });
    n.onclick = () => {
      window.focus();
      n.close();
    };
  } catch {
    // 알림을 지원하지 않는 환경
  }
}

export function useOrderAlerts() {
  const navigate = useNavigate();
  const router = useRouter();
  const listPackages = useServerFn(listAdminPackages);
  const [soundOn, setSoundOn] = useState(() => readStore(SOUND_KEY) !== "off");
  const [unseen, setUnseen] = useState(0);
  const seenRef = useRef(null);
  const baseTitle = useRef(typeof document !== "undefined" ? document.title : "");

  const { data } = useQuery({
    queryKey: ["admin-order-alerts"],
    queryFn: () => listPackages(),
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
  });

  const orders = data?.orders ?? [];
  const pending = orders.filter((order) => order.status === "pending");

  useEffect(() => {
    const onFirstTouch = () => unlockAudio();
    window.addEventListener("pointerdown", onFirstTouch, { once: true });
    window.addEventListener("keydown", onFirstTouch, { once: true });
    return () => {
      window.removeEventListener("pointerdown", onFirstTouch);
      window.removeEventListener("keydown", onFirstTouch);
    };
  }, []);

  useEffect(() => {
    if (!data) return;
    const ids = orders.map((order) => order.id);
    if (seenRef.current === null) {
      const stored = readStore(SEEN_KEY);
      if (stored === null) {
        // 처음 여는 브라우저: 지금까지의 신청은 이미 본 것으로 처리합니다.
        seenRef.current = new Set(ids);
        writeStore(SEEN_KEY, JSON.stringify(ids.slice(0, 300)));
        return;
      }
      try {
        seenRef.current = new Set(JSON.parse(stored));
      } catch {
        seenRef.current = new Set(ids);
      }
    }
    const fresh = pending.filter((order) => !seenRef.current.has(order.id));
    if (fresh.length === 0) return;

    fresh.forEach((order) => seenRef.current.add(order.id));
    writeStore(SEEN_KEY, JSON.stringify([...seenRef.current].slice(-300)));
    setUnseen((n) => n + fresh.length);
    // 대시보드·패키지 화면의 숫자도 바로 새로 고칩니다.
    router.invalidate();

    const first = fresh[0];
    const who = first.partner_name || first.login_id || "회원";
    const message =
      fresh.length === 1
        ? `${who}님이 ${first.package_name} (${formatWon(first.price)}) 구매를 신청했습니다.`
        : `${who}님 외 ${fresh.length - 1}건의 패키지 구매 신청이 들어왔습니다.`;

    toast.info("새 패키지 구매 신청", {
      description: message,
      duration: 20000,
      action: { label: "확인하기", onClick: () => navigate({ to: "/admin/packages" }) },
    });
    if (soundOn) playChime();
    if (document.hidden) showBrowserNotification("새 패키지 구매 신청", message);
    // data가 바뀔 때만 확인합니다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // 확인하지 않은 신청이 있으면 탭 제목을 깜빡여 다른 탭에 있어도 보이게 합니다.
  useEffect(() => {
    if (unseen === 0) return undefined;
    const original = baseTitle.current || document.title;
    let flip = false;
    const timer = window.setInterval(() => {
      flip = !flip;
      document.title = flip ? `🔔 새 구매 신청 ${unseen}건` : original;
    }, 1000);
    const clear = () => {
      if (!document.hidden) setUnseen(0);
    };
    window.addEventListener("focus", clear);
    window.addEventListener("pointerdown", clear);
    return () => {
      window.clearInterval(timer);
      document.title = original;
      window.removeEventListener("focus", clear);
      window.removeEventListener("pointerdown", clear);
    };
  }, [unseen]);

  function toggleSound() {
    const next = !soundOn;
    setSoundOn(next);
    writeStore(SOUND_KEY, next ? "on" : "off");
    if (next) {
      unlockAudio();
      playChime();
      try {
        if (typeof Notification !== "undefined" && Notification.permission === "default") Notification.requestPermission();
      } catch {
        // 무시
      }
    }
  }

  return { pendingCount: pending.length, soundOn, toggleSound };
}

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronsDownUp, ChevronsUpDown, Maximize2, Minus, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDate, formatWon, PARTNER_STATUS_LABELS } from "@/lib/format";
import { cn } from "@/lib/utils";
import "./genealogy.css";

const ZOOM_KEY = "genealogy-zoom";
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 2;
const clampZoom = (z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(z * 100) / 100));

function readZoom() {
  try {
    const v = Number(window.localStorage.getItem(ZOOM_KEY));
    return Number.isFinite(v) && v > 0 ? clampZoom(v) : 1;
  } catch {
    return 1;
  }
}

function NodeCard({ node, open, onToggle, highlighted, cardRef, rootLabel }) {
  const childCount = node.children.length;
  const inactive = node.status !== "active";
  const rows = [
    ["매출", formatWon(node.revenue)],
    ["가입일", formatDate(node.created_date)],
    ["하위 인원", `${node.downline.toLocaleString("ko-KR")}명`],
    ["추천인", node.referrer_login_id || node.referrer_name || "-"],
    ["당일 매출", formatWon(node.today_revenue)],
    ["하부 매출", formatWon(node.downline_revenue)],
  ];
  return (
    <div
      ref={cardRef}
      className={cn(
        "relative w-[190px] rounded-2xl border bg-card p-3 text-left shadow-lg",
        highlighted ? "border-violet-400 ring-2 ring-violet-400/60" : "border-white/10",
        inactive ? "opacity-70" : "",
      )}
    >
      <div className="flex items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-lime">
          {(node.name || node.login_id || "?").slice(0, 1)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-foreground">{node.name}</p>
          <p className="truncate text-[11px] text-muted-foreground">ID : {node.login_id || "-"}</p>
        </div>
        <span className="rounded-full border border-cyan-400/30 px-1.5 text-[10px] font-bold text-cyan">{node.level === 0 ? rootLabel : `${node.level}대`}</span>
      </div>
      {inactive ? (
        <span className="mt-1.5 inline-block rounded border border-amber-400/40 px-1.5 text-[10px] text-amber-300">{PARTNER_STATUS_LABELS[node.status] || node.status}</span>
      ) : null}
      <dl className="mt-2 space-y-0.5 text-[11px]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-2">
            <dt className="text-weak">{k}</dt>
            <dd className="num truncate font-semibold text-foreground">{v}</dd>
          </div>
        ))}
      </dl>
      {childCount ? (
        <button
          type="button"
          onClick={onToggle}
          className="mt-2 w-full rounded-lg border border-primary/30 py-1 text-[11px] font-semibold text-lime hover:bg-accent"
        >
          {open ? "닫기" : `열기 (${childCount}명)`}
        </button>
      ) : null}
    </div>
  );
}

function TreeNode({ node, openSet, toggle, highlightId, cardRefs, rootLabel }) {
  const open = openSet.has(node.id);
  return (
    <li>
      <div className="gtree-node">
        <NodeCard
          node={node}
          open={open}
          onToggle={() => toggle(node.id)}
          highlighted={highlightId === node.id}
          rootLabel={rootLabel}
          cardRef={(el) => {
            if (el) cardRefs.current.set(node.id, el);
            else cardRefs.current.delete(node.id);
          }}
        />
      </div>
      {open && node.children.length ? (
        <ul>
          {node.children.map((child) => (
            <TreeNode key={child.id} node={child} openSet={openSet} toggle={toggle} highlightId={highlightId} cardRefs={cardRefs} rootLabel={rootLabel} />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

// nodes: 서버의 평평한 목록 (id, parent_id, level, ...). rootId가 있으면 그 회원이 맨 위.
export default function GenealogyTree({ nodes, rootId = "", defaultDepth = 4, searchable = false }) {
  const { roots, byId } = useMemo(() => {
    const map = new Map(nodes.map((n) => [n.id, { ...n, children: [] }]));
    const top = [];
    for (const n of map.values()) {
      const parent = n.id !== rootId && n.parent_id ? map.get(n.parent_id) : null;
      if (parent) parent.children.push(n);
      else if (!rootId || n.id === rootId) top.push(n);
    }
    return { roots: top, byId: map };
  }, [nodes, rootId]);

  const initialOpen = useCallback(() => {
    const set = new Set();
    for (const n of byId.values()) {
      const depthFromTop = rootId ? n.level - (byId.get(rootId)?.level ?? 0) : n.level;
      if (depthFromTop < defaultDepth - 1 && n.children.length) set.add(n.id);
    }
    return set;
  }, [byId, defaultDepth, rootId]);

  const [openSet, setOpenSet] = useState(initialOpen);
  const [zoom, setZoom] = useState(1);
  const [query, setQuery] = useState("");
  const [highlightId, setHighlightId] = useState("");
  const [path, setPath] = useState([]);
  const viewportRef = useRef(null);
  const treeRef = useRef(null);
  const cardRefs = useRef(new Map());

  useEffect(() => setOpenSet(initialOpen()), [initialOpen]);
  useEffect(() => setZoom(readZoom()), []);
  useEffect(() => {
    try {
      window.localStorage.setItem(ZOOM_KEY, String(zoom));
    } catch {
      // 저장이 안 되면 다음에 100%로 시작합니다.
    }
  }, [zoom]);

  // Ctrl(또는 ⌘) + 휠로 확대·축소
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return undefined;
    const onWheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoom((z) => clampZoom(z * (e.deltaY < 0 ? 1.1 : 0.9)));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const toggle = (id) =>
    setOpenSet((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const expandAll = () => setOpenSet(new Set([...byId.values()].filter((n) => n.children.length).map((n) => n.id)));
  const collapseAll = () => setOpenSet(new Set());

  function fit() {
    const vp = viewportRef.current;
    const tree = treeRef.current;
    if (!vp || !tree) return;
    const natural = tree.scrollWidth / (zoom || 1);
    if (natural > 0) setZoom(clampZoom((vp.clientWidth - 40) / natural));
  }

  function search(event) {
    event.preventDefault();
    const q = query.trim().toLowerCase().replace(/^@+/, "");
    if (!q) return;
    const found = [...byId.values()].find((n) => (n.login_id || "").toLowerCase() === q) || [...byId.values()].find((n) => (n.login_id || "").toLowerCase().includes(q) || (n.name || "").toLowerCase().includes(q));
    if (!found) {
      setHighlightId("");
      setPath([]);
      window.alert("해당 아이디의 회원이 계보도에 없습니다.");
      return;
    }
    const chain = [];
    let cur = found;
    const seen = new Set();
    while (cur && !seen.has(cur.id)) {
      seen.add(cur.id);
      chain.unshift(cur);
      cur = cur.parent_id ? byId.get(cur.parent_id) : null;
    }
    setOpenSet((prev) => {
      const next = new Set(prev);
      chain.slice(0, -1).forEach((n) => next.add(n.id));
      return next;
    });
    setHighlightId(found.id);
    setPath(chain);
    setTimeout(() => cardRefs.current.get(found.id)?.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" }), 80);
  }

  return (
    <Card className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {searchable ? (
          <form onSubmit={search} className="flex min-w-[220px] flex-1 items-center gap-2 sm:max-w-sm">
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="아이디 검색" autoCapitalize="none" spellCheck={false} />
            <Button type="submit" size="sm">
              <Search className="h-4 w-4" aria-hidden="true" />
              찾기
            </Button>
          </form>
        ) : (
          <span />
        )}
        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" size="sm" variant="outline" onClick={expandAll}>
            <ChevronsUpDown className="h-4 w-4" aria-hidden="true" />
            모두 펼치기
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={collapseAll}>
            <ChevronsDownUp className="h-4 w-4" aria-hidden="true" />
            모두 접기
          </Button>
          <div className="flex items-center gap-1 rounded-lg border border-border px-1.5 py-1">
            <button type="button" className="p-1 text-muted-foreground hover:text-foreground" onClick={() => setZoom((z) => clampZoom(z - 0.1))} aria-label="축소">
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="range"
              min={MIN_ZOOM * 100}
              max={MAX_ZOOM * 100}
              step="5"
              value={Math.round(zoom * 100)}
              onChange={(e) => setZoom(clampZoom(Number(e.target.value) / 100))}
              className="w-24 accent-lime-400"
              aria-label="확대 비율"
            />
            <button type="button" className="p-1 text-muted-foreground hover:text-foreground" onClick={() => setZoom((z) => clampZoom(z + 0.1))} aria-label="확대">
              <Plus className="h-4 w-4" />
            </button>
            <button type="button" className="num w-11 text-xs font-semibold text-foreground" onClick={() => setZoom(1)} title="100%로">
              {Math.round(zoom * 100)}%
            </button>
            <button type="button" className="p-1 text-muted-foreground hover:text-foreground" onClick={fit} title="화면에 맞춤" aria-label="화면에 맞춤">
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {path.length ? (
        <p className="mt-3 text-xs text-muted-foreground">
          위 라인: {path.map((n) => n.login_id || n.name).join(" → ")}
        </p>
      ) : null}

      <div ref={viewportRef} className="mt-4 max-h-[75vh] overflow-auto rounded-2xl border border-white/5 bg-black/20 p-5">
        {roots.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">표시할 회원이 없습니다.</p>
        ) : (
          <ul ref={treeRef} className="gtree mx-auto w-max min-w-full" style={{ zoom }}>
            {roots.map((root) => (
              <TreeNode key={root.id} node={root} openSet={openSet} toggle={toggle} highlightId={highlightId} cardRefs={cardRefs} rootLabel={rootId ? "본인" : "최상위"} />
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

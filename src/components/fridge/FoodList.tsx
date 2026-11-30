import { useMemo } from "react";
import { addDaysToDateString, daysLeft, expiryStatus, zoneLabel, type Food, type ZoneId } from "@/lib/fridge";
import { useFoods } from "@/hooks/use-foods";
import { StatusBadge } from "./FoodChip";

export type StatusFilter = "all" | "soon" | "expired";
export type SortKey = "expiry" | "recent" | "name";
export interface ListFilters { q: string; zone: ZoneId | "all"; status: StatusFilter; sort: SortKey }

export function applyFilters(foods: Food[], f: ListFilters, today: string) {
  const q = f.q.trim().toLowerCase();
  const out = foods.filter((x) =>
    (!q || x.name.toLowerCase().includes(q)) &&
    (f.zone === "all" || x.zone === f.zone) &&
    (f.status === "all" || expiryStatus(x.expiresAt, today) === f.status));
  return out.sort((a, b) => {
    if (f.sort === "name") return a.name.localeCompare(b.name, "ko");
    if (f.sort === "recent") return b.createdAt.localeCompare(a.createdAt);
    return (daysLeft(a.expiresAt, today) ?? 1e9) - (daysLeft(b.expiresAt, today) ?? 1e9);
  });
}

export function FoodList({ foods, today, filters, setFilters, onOpenFood }: {
  foods: Food[]; today: string; filters: ListFilters; setFilters: (f: ListFilters) => void; onOpenFood: (f: Food) => void;
}) {
  const { zones } = useFoods();
  const list = useMemo(() => applyFilters(foods, filters, today), [foods, filters, today]);
  const set = <K extends keyof ListFilters>(k: K, v: ListFilters[K]) => setFilters({ ...filters, [k]: v });

  return (
    <div className="card p-4 sm:p-5">
      <div className="grid gap-2 sm:grid-cols-[1fr_auto_auto]">
        <input className="input" placeholder="🔍 식품 이름 검색" value={filters.q} onChange={(e) => set("q", e.target.value)} />
        <select className="input" value={filters.zone} onChange={(e) => set("zone", e.target.value as ListFilters["zone"])} aria-label="보관 위치">
          <option value="all">모든 위치</option>
          {zones.map((z) => <option key={z.id} value={z.id}>{z.label}</option>)}
        </select>
        <select className="input" value={filters.sort} onChange={(e) => set("sort", e.target.value as SortKey)} aria-label="정렬">
          <option value="expiry">소비기한 임박순</option>
          <option value="recent">최근 등록순</option>
          <option value="name">이름순</option>
        </select>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {([["all", "전체"], ["soon", "⚠ 임박"], ["expired", "✕ 지난 식품"]] as const).map(([k, l]) => (
          <button key={k} className={`pill ${filters.status === k ? "pill-on" : ""}`} onClick={() => set("status", k)}>{l}</button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="py-12 text-center text-muted-foreground">
          <div className="mb-2 text-4xl">🫙</div>
          {foods.length === 0 ? "아직 등록된 식품이 없어요." : "조건에 맞는 식품이 없어요."}
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-border">
          {list.map((f) => (
            <li key={f.id}>
              <button onClick={() => onOpenFood(f)} className={`list-row row-${expiryStatus(f.expiresAt, today)}`}>
                <div className="min-w-0 flex-1 text-left">
                  <div className="truncate font-medium">{f.name}</div>

                  {f.memo.trim() && (
                    <div className="mt-0.5 line-clamp-2 whitespace-pre-line text-xs text-muted-foreground">
                      {f.memo}
                    </div>
                  )}

                  <div className="mt-1 text-xs text-muted-foreground">
                    {zoneLabel(f.zone, zones)} · 수량 {f.quantity} · 소비기한 {f.expiresAt ?? "미입력"}
                  </div>

                  {f.consumeWithinDays != null && (
                    <div className="mt-1 text-xs text-secondary-foreground">
                      소비 목표일 {addDaysToDateString(f.registeredAt, f.consumeWithinDays)}까지
                    </div>
                  )}
              </div>
                <StatusBadge food={f} today={today} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

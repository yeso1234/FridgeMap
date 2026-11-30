import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useFoods } from "@/hooks/use-foods";
import { AuthGate } from "@/components/AuthGate";
import { expiryStatus, zoneLabel, type Food, type ZoneId } from "@/lib/fridge";
import { FridgeView } from "@/components/fridge/FridgeView";
import { FoodList, type ListFilters, type StatusFilter } from "@/components/fridge/FoodList";
import { FoodForm } from "@/components/fridge/FoodForm";
import { FoodChip } from "@/components/fridge/FoodChip";
import { Modal } from "@/components/fridge/Modal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "프리지맵" },
      { name: "description", content: "냉장고 칸별로 식품을 등록하고 소비기한을 한눈에 관리하세요." },
      { property: "og:title", content: "프리지맵" },
      { property: "og:description", content: "냉장고 칸별 식품 보관과 소비기한 관리를 한눈에." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <AuthGate><App /></AuthGate>,
});

type ModalState =
  | { kind: "add"; zone?: ZoneId }
  | { kind: "edit"; id: string }
  | { kind: "zone"; zone: ZoneId }
  | null;

function App() {
  const { foods, zones, today, ready, add, update, remove } = useFoods();
  const [tab, setTab] = useState<"fridge" | "list">("fridge");
  const [modal, setModal] = useState<ModalState>(null);
  const [filters, setFilters] = useState<ListFilters>({ q: "", zone: "all", status: "all", sort: "expiry" });
  const [highlightFoodId, setHighlightFoodId] = useState<string | null>(null);
  useEffect(() => {
    if (!highlightFoodId) return;

    const timer = window.setTimeout(() => {
      setHighlightFoodId(null);
    }, 3000);

    return () => window.clearTimeout(timer);
  }, [highlightFoodId]);  

  const soon = foods.filter((f) => expiryStatus(f.expiresAt, today) === "soon").length;
  const expired = foods.filter((f) => expiryStatus(f.expiresAt, today) === "expired").length;
  const openList = (status: StatusFilter) => { setFilters({ q: "", zone: "all", status, sort: "expiry" }); setTab("list"); };
  const openFood = (f: Food) => setModal({ kind: "edit", id: f.id });
  const editing = modal?.kind === "edit" ? foods.find((f) => f.id === modal.id) : undefined;

  return (
    <div className="min-h-screen pb-24">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 pt-6">
        <h1 className="font-display text-3xl sm:text-4xl">프리지맵</h1>
        <button className="btn btn-primary hidden sm:inline-flex" onClick={() => setModal({ kind: "add" })}>+ 식품 등록</button>
      </header>

      <main className="mx-auto max-w-5xl px-4">
        <div className="mt-6 grid grid-cols-3 border-y border-border">
          <button
            className="flex flex-col items-start gap-1 py-4 pl-3 text-left transition-colors hover:bg-muted/50"
            onClick={() => openList("all")}
          >
            <span className="text-3xl font-semibold tracking-tight text-foreground">{foods.length}</span>
            <span className="text-xs text-muted-foreground sm:text-sm">전체 식품</span>
          </button>

          <button
            className="flex flex-col items-start gap-1 border-l border-border py-4 pl-3 text-left transition-colors hover:bg-muted/50"
            onClick={() => openList("soon")}
          >
            <span className="text-3xl font-semibold tracking-tight text-[#B58A5A]">{soon}</span>
            <span className="text-xs text-muted-foreground sm:text-sm">임박 · 3일 이내</span>
          </button>

          <button
            className="flex flex-col items-start gap-1 border-l border-border py-4 pl-3 text-left transition-colors hover:bg-muted/50"
            onClick={() => openList("expired")}
          >
            <span className="text-3xl font-semibold tracking-tight text-[#B96F65]">{expired}</span>
            <span className="text-xs text-muted-foreground sm:text-sm">기한 지남</span>
          </button>
        </div>

        <nav className="tabs mt-5" role="tablist">
          <button role="tab" aria-selected={tab === "fridge"} className={`tab ${tab === "fridge" ? "tab-on" : ""}`} onClick={() => setTab("fridge")}>냉장고 보기</button>
          <button role="tab" aria-selected={tab === "list"} className={`tab ${tab === "list" ? "tab-on" : ""}`} onClick={() => setTab("list")}>식품 목록</button>
        </nav>

        <div className="mt-5">
          {!ready ? (
            <div className="py-20 text-center text-muted-foreground">불러오는 중…</div>
          ) : tab === "fridge" ? (
            <>
              {foods.length === 0 && (
                <div className="card mb-4 p-4 text-center text-sm text-muted-foreground">
                  냉장고가 비어 있어요. <b className="text-foreground">식품 등록</b> 버튼으로 첫 식품을 넣어 보세요!
                </div>
              )}
              <FridgeView
                foods={foods}
                today={today}
                onOpenZone={(z) => setModal({ kind: "zone", zone: z })}
                onOpenFood={openFood}
                highlightFoodId={highlightFoodId}
              />
            </>
          ) : (
            <FoodList
              foods={foods}
              today={today}
              filters={filters}
              setFilters={setFilters}
              onOpenFood={(f) => {
                setHighlightFoodId(f.id);
                setTab("fridge");
              }}
            />
          )}
        </div>
      </main>

      <button className="fab sm:hidden" onClick={() => setModal({ kind: "add" })} aria-label="식품 등록">+</button>

      {modal?.kind === "add" && (
        <Modal title="식품 등록" onClose={() => setModal(null)}>
          <FoodForm defaultZone={modal.zone} onCancel={() => setModal(null)} onSubmit={(f) => { add(f); setModal(null); }} />
        </Modal>
      )}
      {modal?.kind === "edit" && editing && (
        <Modal title="식품 상세 · 수정" onClose={() => setModal(null)}>
          <FoodForm key={editing.id} initial={editing} onCancel={() => setModal(null)}
            onSubmit={(f) => { update(editing.id, f); setModal(null); }}
            onDelete={() => { remove(editing.id); setModal(null); }} />
        </Modal>
      )}
      {modal?.kind === "zone" && (
        <Modal title={`${zones.find((z) => z.id === modal.zone)?.emoji} ${zoneLabel(modal.zone, zones)}`} onClose={() => setModal(null)}>
          {(() => {
            const list = foods.filter((f) => f.zone === modal.zone);
            return list.length === 0 ? (
              <p className="py-8 text-center text-muted-foreground">이 칸은 비어 있어요.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {list.map((f) => <FoodChip key={f.id} food={f} today={today} onClick={() => openFood(f)} />)}
              </div>
            );
          })()}
          <button className="btn btn-primary mt-4 w-full" onClick={() => setModal({ kind: "add", zone: modal.zone })}>+ 이 칸에 식품 추가</button>
        </Modal>
      )}
    </div>
  );
}

import { useState } from "react";
import { type Food, type ZoneId, type StorageZone } from "@/lib/fridge";
import { useFoods } from "@/hooks/use-foods";
import { Button } from "@/components/ui/button";
import { Plus, X } from "lucide-react";
import { FoodChip } from "./FoodChip";
import { Modal } from "./Modal";

const MAX_VISIBLE = 4;



function Zone({ id, foods, today, onOpenZone, onOpenFood, onDelete, className, searchQuery, highlightFoodId }: {
  id: ZoneId;
  foods: Food[];
  today: string;
  className: string;
  searchQuery: string;
  highlightFoodId: string | null;
  onOpenZone: (z: ZoneId) => void;
  onOpenFood: (f: Food) => void;
  onDelete: (z: StorageZone) => void;
}) {
  const { zones, moveFood, reorderFood, moveFoodToPosition } = useFoods();
  const z = zones.find((x) => x.id === id);
  if (!z) return null;

  const sorted = [...foods].sort((a, b) => a.sortOrder - b.sortOrder);
  const slotCount = Math.max(3, Math.ceil((Math.max(-1, ...sorted.map((f) => f.sortOrder)) + 1) / 3) * 3);
  const hasMatch = searchQuery.trim() !== "" &&
    foods.some((f) =>
      f.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
      f.memo.toLowerCase().includes(searchQuery.trim().toLowerCase())
    );

  return (
    <section
      className={`${className} fridge-zone ${
        hasMatch || (highlightFoodId && foods.some((f) => f.id === highlightFoodId))
          ? "search-zone-match"
          : ""
      }`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const foodId = e.dataTransfer.getData("text/plain");
        if (!foodId) return;

        const draggedFood = foods.find((f) => f.id === foodId);
        if (draggedFood) return;

        moveFood(foodId, id);
      }}
    >
      <div className="zone-heading">
        <button
          type="button"
          className="zone-head"
          onClick={() => onOpenZone(id)}
        >
          <span className="zone-title">{z.label}</span>
          <span className="zone-count">{foods.length}</span>
        </button>

        {!["top", "bottom", "freezer"].includes(id) && (
          <Button
            variant="ghost"
            size="icon"
            className="zone-delete"
            aria-label={`${z.label} 삭제`}
            title={`${z.label} 삭제`}
            onClick={() => {
              if (["top", "bottom", "door"].includes(id)) {
                window.alert("기본 수납공간은 삭제할 수 없습니다.");
                return;
              }
              onDelete(z);
            }}
          >
            <X />
          </Button>
        )}
      </div>

      <div className="zone-items">
        {Array.from({ length: slotCount }, (_, order) => {
          const food = sorted.find((f) => f.sortOrder === order);
          if (!food) {
            if (id === "door" || id.startsWith("door-")) return null;

            return (
              <div
                key={`empty-${order}`}
                className="zone-empty-slot"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();

                  const draggedId = e.dataTransfer.getData("text/plain");
                  if (!draggedId) return;

                  moveFoodToPosition(draggedId, id, order);
                }}
              />
            );
          }

          return (
            <FoodChip
              key={food.id}
              food={food}
              className={[
                highlightFoodId === food.id ? "selected-food-highlight" : "",
                !searchQuery.trim()
                  ? ""
                  : food.name.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
                    food.memo.toLowerCase().includes(searchQuery.trim().toLowerCase())
                    ? "search-food-match"
                    : "search-food-dim",
              ].filter(Boolean).join(" ")}
              today={today}
              draggable
              onDragStart={(e, foodId) => {
                e.dataTransfer.setData("text/plain", foodId);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e, targetId) => {
                e.preventDefault();
                e.stopPropagation();

                const draggedId = e.dataTransfer.getData("text/plain");
                if (!draggedId || draggedId === targetId) return;

                const draggedFood = foods.find((item) => item.id === draggedId);

                if (draggedFood) {
                  reorderFood(draggedId, targetId);
                } else {
                  moveFoodToPosition(draggedId, id, food.sortOrder);
                }
              }}
              onClick={() => onOpenFood(food)}
            />
          );
        })}
      </div>
    </section>
  );
}



export function FridgeView(props: {
  foods: Food[];
  today: string;
  onOpenZone: (z: ZoneId) => void;
  onOpenFood: (f: Food) => void;
  highlightFoodId: string | null;
}) {  
  const { zones, addDrawer, addDoorShelf, addShelf, removeZone } = useFoods();
  const [deleting, setDeleting] = useState<StorageZone | null>(null);
  const [destination, setDestination] = useState<ZoneId | "">("");
  const drawers = zones.filter((z) => z.id === "drawer" || z.id.startsWith("drawer-"));
  const doors = zones.filter((z) => z.id === "door" || z.id.startsWith("door-"));
  const by = (z: ZoneId) => props.foods.filter((f) => f.zone === z);
  const onDelete = (zone: StorageZone) => {
    if (!by(zone.id).length) { removeZone(zone.id); return; }
    setDestination("");
    setDeleting(zone);
  };
  const [searchQuery, setSearchQuery] = useState("");
  const common = {
    today: props.today,
    onOpenZone: props.onOpenZone,
    onOpenFood: props.onOpenFood,
    onDelete,
    searchQuery,
    highlightFoodId: props.highlightFoodId,
  };
  return (
  <div className="fridge">
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <input
        type="text"
        className="input min-w-0 flex-1"
        placeholder="🔍 냉장고 속 식품 검색"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
      />

      {searchQuery && (
        <Button variant="ghost" size="icon" onClick={() => setSearchQuery("")}>
          <X />
        </Button>
      )}

      <div className="flex gap-2">
        <Button variant="outline" className="text-secondary-foreground" onClick={addShelf}>
          <Plus /> 선반 추가
        </Button>
        <Button variant="outline" className="text-secondary-foreground" onClick={addDrawer}>
          <Plus /> 서랍 추가
        </Button>
        <Button variant="outline" className="text-secondary-foreground" onClick={addDoorShelf}>
          <Plus /> 문 선반 추가
        </Button>
      </div>
    </div>

    <div className="fridge-shell">
      <div className="fridge-top-cap" aria-hidden />
      <div className="fridge-inner">
        <div className="fridge-body">
          <div className="fridge-light" aria-hidden />
          <Zone id="freezer" foods={by("freezer")} className="freezer" {...common} />
          <Zone id="top" foods={by("top")} className="shelf" {...common} />
          <Zone id="middle" foods={by("middle")} className="shelf" {...common} />
          {zones.filter((z) => z.id.startsWith("shelf-")).map((z) => (
            <Zone key={z.id} id={z.id} foods={by(z.id)} className="shelf" {...common} />
          ))}
          <Zone id="bottom" foods={by("bottom")} className="shelf" {...common} />
          {drawers.map((z) => <Zone key={z.id} id={z.id} foods={by(z.id)} className="drawer" {...common} />)}
        </div>
        <div className="fridge-door">
          <div className="door-handle" aria-hidden />
          {doors.map((z) => <Zone key={z.id} id={z.id} foods={by(z.id)} className="door-bin" {...common} />)}
        </div>
      </div>
      <div className="fridge-feet" aria-hidden><span /><span /></div>
    </div>
      {deleting && <Modal title={`${deleting.label} 삭제`} onClose={() => setDeleting(null)}>
        <p className="mb-4 text-sm">식품 {by(deleting.id).length}개가 있어요. 이동할 칸을 선택하면 식품은 보관하고 칸만 삭제해요.</p>
        <fieldset className="grid grid-cols-2 gap-2">
          <legend className="field-label">식품 이동 위치</legend>
          {zones.filter((z) => z.id !== deleting.id).map((z) => <label key={z.id} className="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm">
            <input type="radio" name="destination" value={z.id} checked={destination === z.id} onChange={() => setDestination(z.id)} className="shrink-0 accent-primary" />
            <span className="break-words">{z.emoji} {z.label}</span>
          </label>)}
        </fieldset>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" onClick={() => setDeleting(null)}>취소</Button>
          <Button variant="destructive" disabled={!destination} onClick={() => { if (!destination) return; removeZone(deleting.id, destination); setDeleting(null); }}>이동 후 칸 삭제</Button>
        </div>
      </Modal>}
    </div>
  );
}

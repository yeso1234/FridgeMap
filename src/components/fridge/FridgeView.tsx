import { useState } from "react";
import { daysLeft, type Food, type ZoneId, type StorageZone } from "@/lib/fridge";
import { useFoods } from "@/hooks/use-foods";
import { Button } from "@/components/ui/button";
import { Plus, X } from "lucide-react";
import { FoodChip } from "./FoodChip";
import { Modal } from "./Modal";

const MAX_VISIBLE = 4;

function sortByExpiry(list: Food[], today: string) {
  return [...list].sort((a, b) => (daysLeft(a.expiresAt, today) ?? 1e9) - (daysLeft(b.expiresAt, today) ?? 1e9));
}

function Zone({ id, foods, today, onOpenZone, onOpenFood, onDelete, className }: {
  id: ZoneId; foods: Food[]; today: string; className: string;
  onOpenZone: (z: ZoneId) => void; onOpenFood: (f: Food) => void;
  onDelete: (z: StorageZone) => void;
}) {
  const { zones } = useFoods();
  const z = zones.find((x) => x.id === id);
  if (!z) return null;
  const sorted = sortByExpiry(foods, today);
  const more = sorted.length - MAX_VISIBLE;
  return (
    <section className={className}>
      <div className="zone-heading">
        <Button variant="ghost" className="zone-head h-auto min-w-0 whitespace-normal" onClick={() => onOpenZone(id)}>
          <span className="min-w-0 break-words text-left">{z.emoji} {z.label}</span>
          <span className="zone-count">{foods.length}</span>
        </Button>
        {id !== "freezer" && <Button variant="ghost" size="icon" className="zone-delete text-muted-foreground hover:bg-danger-soft hover:text-destructive" aria-label={`${z.label} 삭제`} title={`${z.label} 삭제`} onClick={() => onDelete(z)}><X /></Button>}
      </div>
      {foods.length === 0 ? (
        <p className="py-2 text-center text-xs text-muted-foreground">비어 있어요</p>
      ) : (
        <div className="zone-items">
          {sorted.slice(0, MAX_VISIBLE).map((f) => <FoodChip key={f.id} food={f} today={today} onClick={() => onOpenFood(f)} />)}
          {more > 0 && <Button variant="ghost" className="more-chip h-auto whitespace-normal" onClick={() => onOpenZone(id)}>+{more}개 더보기</Button>}
        </div>
      )}
    </section>
  );
}

export function FridgeView(props: { foods: Food[]; today: string; onOpenZone: (z: ZoneId) => void; onOpenFood: (f: Food) => void }) {
  const { zones, addDrawer, addDoorShelf, removeZone } = useFoods();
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
  const common = { today: props.today, onOpenZone: props.onOpenZone, onOpenFood: props.onOpenFood, onDelete };
  return (
    <div className="fridge">
      <div className="mb-3 flex flex-wrap justify-end gap-2">
        <Button variant="outline" className="text-secondary-foreground" onClick={addDrawer}><Plus /> 서랍 추가</Button>
        <Button variant="outline" className="text-secondary-foreground" onClick={addDoorShelf}><Plus /> 문 선반 추가</Button>
      </div>
      <div className="fridge-top-cap" aria-hidden />
      <div className="fridge-inner">
        <div className="fridge-body">
          <div className="fridge-light" aria-hidden />
          <Zone id="freezer" foods={by("freezer")} className="freezer" {...common} />
          <Zone id="top" foods={by("top")} className="shelf" {...common} />
          <Zone id="middle" foods={by("middle")} className="shelf" {...common} />
          <Zone id="bottom" foods={by("bottom")} className="shelf" {...common} />
          {drawers.map((z) => <Zone key={z.id} id={z.id} foods={by(z.id)} className="drawer" {...common} />)}
        </div>
        <div className="fridge-door">
          <div className="door-handle" aria-hidden />
          {doors.map((z) => <Zone key={z.id} id={z.id} foods={by(z.id)} className="door-bin" {...common} />)}
        </div>
      </div>
      <div className="fridge-feet" aria-hidden><span /><span /></div>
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

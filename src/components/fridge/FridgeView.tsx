import { daysLeft, type Food, type ZoneId } from "@/lib/fridge";
import { useFoods } from "@/hooks/use-foods";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { FoodChip } from "./FoodChip";

const MAX_VISIBLE = 4;

function sortByExpiry(list: Food[], today: string) {
  return [...list].sort((a, b) => (daysLeft(a.expiresAt, today) ?? 1e9) - (daysLeft(b.expiresAt, today) ?? 1e9));
}

function Zone({ id, foods, today, onOpenZone, onOpenFood, className }: {
  id: ZoneId; foods: Food[]; today: string; className: string;
  onOpenZone: (z: ZoneId) => void; onOpenFood: (f: Food) => void;
}) {
  const { zones } = useFoods();
  const z = zones.find((x) => x.id === id);
  if (!z) return null;
  const sorted = sortByExpiry(foods, today);
  const more = sorted.length - MAX_VISIBLE;
  return (
    <section className={className}>
      <Button variant="ghost" className="zone-head h-auto whitespace-normal" onClick={() => onOpenZone(id)}>
        <span>{z.emoji} {z.label}</span>
        <span className="zone-count">{foods.length}</span>
      </Button>
      {foods.length === 0 ? (
        <p className="py-2 text-center text-xs text-muted-foreground">비어 있어요</p>
      ) : (
        <div className="zone-items">
          {sorted.slice(0, MAX_VISIBLE).map((f) => <FoodChip key={f.id} food={f} today={today} onClick={() => onOpenFood(f)} />)}
          {more > 0 && <button className="more-chip" onClick={() => onOpenZone(id)}>+{more}개 더보기</button>}
        </div>
      )}
    </section>
  );
}

export function FridgeView(props: { foods: Food[]; today: string; onOpenZone: (z: ZoneId) => void; onOpenFood: (f: Food) => void }) {
  const { zones, addDrawer } = useFoods();
  const drawers = zones.filter((z) => z.id === "drawer" || z.id.startsWith("drawer-"));
  const by = (z: ZoneId) => props.foods.filter((f) => f.zone === z);
  const common = { today: props.today, onOpenZone: props.onOpenZone, onOpenFood: props.onOpenFood };
  return (
    <div className="fridge">
      <div className="mb-3 flex flex-wrap justify-end gap-2">
        <Button variant="outline" className="text-secondary-foreground" onClick={addDrawer}><Plus /> 서랍 추가</Button>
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
          <Zone id="door" foods={by("door")} className="door-bin" {...common} />
        </div>
      </div>
      <div className="fridge-feet" aria-hidden><span /><span /></div>
    </div>
  );
}

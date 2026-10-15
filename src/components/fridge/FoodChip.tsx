import { dLabel, expiryStatus, type Food } from "@/lib/fridge";

export function StatusBadge({ food, today }: { food: Food; today: string }) {
  const s = expiryStatus(food.expiresAt, today);
  return <span className={`badge badge-${s}`}>{s === "soon" && "⚠ "}{s === "expired" && "✕ "}{dLabel(food.expiresAt, today)}</span>;
}

export function FoodChip({ food, today, onClick }: { food: Food; today: string; onClick: () => void }) {
  const s = expiryStatus(food.expiresAt, today);
  return (
    <button onClick={onClick} className={`food-chip chip-${s}`} title={food.name}>
      <span className="truncate font-medium">{food.name}{food.quantity > 1 && <span className="text-muted-foreground"> ×{food.quantity}</span>}</span>
      <StatusBadge food={food} today={today} />
    </button>
  );
}

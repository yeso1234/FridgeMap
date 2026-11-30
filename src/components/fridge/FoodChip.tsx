import type { DragEvent } from "react";
import { addDaysToDateString, dLabel, expiryStatus, type Food } from "@/lib/fridge";

export function StatusBadge({ food, today }: { food: Food; today: string }) {
  const s = expiryStatus(food.expiresAt, today);
  return <span className={`badge badge-${s}`}>{s === "soon" && "⚠ "}{s === "expired" && "✕ "}{dLabel(food.expiresAt, today)}</span>;
}

export function FoodChip({
  food,
  today,
  onClick,
  draggable = false,
  onDragStart,
  onDragOver,
  onDrop,
  className = "",
}: {
  food: Food;
  today: string;
  onClick: () => void;
  draggable?: boolean;
  onDragStart?: (event: DragEvent<HTMLButtonElement>, id: string) => void;
  onDragOver?: (event: DragEvent<HTMLButtonElement>) => void;
  onDrop?: (event: DragEvent<HTMLButtonElement>, targetId: string) => void;
  className?: string;
}) {
  const s = expiryStatus(food.expiresAt, today);
  const consumeTarget = food.consumeWithinDays === null
    ? null
    : addDaysToDateString(food.registeredAt, food.consumeWithinDays);

  const consumeDaysLeft = consumeTarget
    ? Math.round(
        (new Date(`${consumeTarget}T00:00:00`).getTime() -
          new Date(`${today}T00:00:00`).getTime()) / 86400000
      )
    : null;

    return (
      <button
        draggable={draggable}
        onDragStart={(e) => onDragStart?.(e, food.id)}
        onDragOver={onDragOver}
        onDrop={(e) => onDrop?.(e, food.id)}
        onClick={onClick}
        className={`food-chip chip-${s} ${className}`}
        title={food.name}
      >
        <div className="food-chip-info">
          <div className="food-chip-name">
            <span>{food.name}</span>
            {food.quantity > 1 && (
              <span className="food-chip-quantity">×{food.quantity}</span>
            )}
          </div>
          {food.memo.trim() && (
            <span className="food-chip-memo">{food.memo}</span>
          )}
          {consumeDaysLeft !== null && (
            <span className="food-chip-consume">
              소비 예정 {consumeDaysLeft === 0
                ? "D-Day"
                : consumeDaysLeft > 0
                  ? `D-${consumeDaysLeft}`
                  : `D+${Math.abs(consumeDaysLeft)}`}
            </span>
          )}
        </div>
        <StatusBadge food={food} today={today} />
      </button>
    );
}

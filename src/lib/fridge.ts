// Food data model — kept flat & serializable so it can move to a server DB later.
export type ZoneId = "top" | "middle" | "bottom" | "drawer" | "door" | "freezer" | `drawer-${string}`;

export interface StorageZone { id: ZoneId; label: string; emoji: string }

export interface Food {
  id: string;
  name: string;
  zone: ZoneId;
  purchasedAt: string | null; // YYYY-MM-DD
  expiresAt: string | null; // YYYY-MM-DD
  quantity: number;
  memo: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
}

export type FoodInput = Omit<Food, "id" | "createdAt" | "updatedAt">;

export const ZONES: StorageZone[] = [
  { id: "top", label: "상단 선반", emoji: "🥛" },
  { id: "middle", label: "중간 선반", emoji: "🍱" },
  { id: "bottom", label: "하단 선반", emoji: "🥚" },
  { id: "drawer", label: "서랍", emoji: "🥬" },
  { id: "door", label: "문 수납칸", emoji: "🧃" },
  { id: "freezer", label: "냉동실", emoji: "❄️" },
];

export const zoneLabel = (z: ZoneId, zones: StorageZone[] = ZONES) => zones.find((x) => x.id === z)?.label ?? z;

export function createDrawer(zones: StorageZone[]): StorageZone {
  const count = zones.filter((z) => z.id === "drawer" || z.id.startsWith("drawer-")).length;
  return { id: `drawer-${newId()}`, label: `서랍 ${count + 1}`, emoji: "🥬" };
}

const DRAWERS_KEY = "fridge.drawers.v1";

export function loadDrawers(): StorageZone[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(DRAWERS_KEY) ?? "[]");
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed.filter((z): z is StorageZone => {
      if (!z || typeof z.id !== "string" || !z.id.startsWith("drawer-") || typeof z.label !== "string" || typeof z.emoji !== "string" || seen.has(z.id)) return false;
      seen.add(z.id);
      return true;
    });
  } catch {
    return [];
  }
}

export function saveDrawers(drawers: StorageZone[]) {
  localStorage.setItem(DRAWERS_KEY, JSON.stringify(drawers));
}

export type ExpiryStatus = "ok" | "soon" | "expired" | "none";
export const SOON_DAYS = 3;

/** Local date string YYYY-MM-DD for a Date. */
export function toDateString(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function dayNumber(s: string): number {
  const [y = NaN, m = NaN, d = NaN] = s.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

/** Calendar days from today until expiry (0 = today, negative = past). */
export function daysLeft(expiresAt: string | null, today: string): number | null {
  if (!expiresAt) return null;
  return dayNumber(expiresAt) - dayNumber(today);
}

export function expiryStatus(expiresAt: string | null, today: string): ExpiryStatus {
  const d = daysLeft(expiresAt, today);
  if (d === null) return "none";
  if (d < 0) return "expired";
  if (d <= SOON_DAYS) return "soon";
  return "ok";
}

export function dLabel(expiresAt: string | null, today: string): string {
  const d = daysLeft(expiresAt, today);
  if (d === null) return "기한 없음";
  if (d === 0) return "D-Day";
  return d > 0 ? `D-${d}` : `D+${-d}`;
}

const KEY = "fridge.foods.v1";

export function loadFoods(): Food[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFoods(foods: Food[]) {
  localStorage.setItem(KEY, JSON.stringify(foods));
}

export function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

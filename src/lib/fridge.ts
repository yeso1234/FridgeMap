// 식품 데이터 모델 — 추후 서버 데이터베이스로 이전하기 쉽도록 단순하고 직렬화 가능한 구조로 유지합니다.
export type ZoneId =
  | "top"
  | "middle"
  | "bottom"
  | "drawer"
  | "door"
  | "freezer"
  | `drawer-${string}`
  | `door-${string}`
  | `shelf-${string}`;

export interface StorageZone { id: ZoneId; label: string; emoji: string }

export interface Food {
  id: string;
  name: string;
  zone: ZoneId;
  purchasedAt: string | null; // YYYY-MM-DD
  expiresAt: string | null; // YYYY-MM-DD
  registeredAt: string;
  consumeWithinDays: number | null;
  quantity: number;
  memo: string;
  createdAt: string; // ISO
  updatedAt: string; // ISO
  sortOrder: number;
}

export type FoodInput = Omit<Food, "id" | "createdAt" | "updatedAt">;

export const ZONES: StorageZone[] = [
  { id: "top", label: "상단 선반", emoji: "" },
  { id: "middle", label: "중간 선반", emoji: "" },
  { id: "bottom", label: "하단 선반", emoji: "" },
  { id: "drawer", label: "서랍", emoji: "" },
  { id: "door", label: "문 선반", emoji: "" },
  { id: "freezer", label: "냉동실", emoji: "❄️" },
];

export const zoneLabel = (z: ZoneId, zones: StorageZone[] = ZONES) => zones.find((x) => x.id === z)?.label ?? z;

export function createDrawer(zones: StorageZone[]): StorageZone {
  return createCompartment(zones, "drawer", "서랍", "");
}

function createCompartment(zones: StorageZone[], kind: "drawer" | "door", label: string, emoji: string): StorageZone {
  const numbers = zones.filter((z) => z.id === kind || z.id.startsWith(`${kind}-`))
    .map((z) => Number(z.label.match(/\d+$/)?.[0] ?? 1));
  return { id: `${kind}-${newId()}`, label: `${label} ${Math.max(0, ...numbers) + 1}`, emoji };
}

export function createDoorShelf(zones: StorageZone[]): StorageZone {
  return createCompartment(zones, "door", "문 선반", "");
}

export function createShelf(zones: StorageZone[]): StorageZone {
  const numbers = zones
    .filter((z) => z.id.startsWith("shelf-"))
    .map((z) => Number(z.label.match(/\d+$/)?.[0] ?? 1));

  return {
    id: `shelf-${newId()}`,
    label: `선반 ${Math.max(1, ...numbers) + 1}`,
    emoji: "",
  };
}

const ZONES_KEY = "fridge.zones.v1";

export function loadZones(): StorageZone[] {
  try {
    const raw = localStorage.getItem(ZONES_KEY);
    if (raw === null) return [...ZONES, ...loadDrawers()];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [...ZONES, ...loadDrawers()];
    const seen = new Set<string>();
    const zones = parsed.filter((z): z is StorageZone => {
      if (!z || typeof z.id !== "string" || typeof z.label !== "string" || typeof z.emoji !== "string" || seen.has(z.id)) return false;
      if (!ZONES.some((base) => base.id === z.id) && !z.id.startsWith("drawer-") && !z.id.startsWith("door-")) return false;
      seen.add(z.id);
      return true;
    });
    const freezer = ZONES.find((z) => z.id === "freezer");
    return freezer && !seen.has("freezer") ? [...zones, freezer] : zones;
  } catch {
    return [...ZONES, ...loadDrawers()];
  }
}

export function saveZones(zones: StorageZone[]) {
  localStorage.setItem(ZONES_KEY, JSON.stringify(zones));
}

export function removeStorageZone(
  zones: StorageZone[],
  foods: Food[],
  id: ZoneId,
  destination?: ZoneId
) {
  if (id === "freezer" || !zones.some((z) => z.id === id)) {
    return { zones, foods };
  }

  const occupied = foods.some((f) => f.zone === id);

  if (
    occupied &&
    (!destination ||
      destination === id ||
      !zones.some((z) => z.id === destination))
  ) {
    return { zones, foods };
  }

  const destinationFoods = foods.filter((f) => f.zone === destination);
  let nextSortOrder =
    Math.max(0, ...destinationFoods.map((f) => f.sortOrder)) + 1;

  const nextZones = zones.filter((z) => z.id !== id);

  const hasDefaultDrawer = nextZones.some((z) => z.id === "drawer");
  let drawerNumber = hasDefaultDrawer ? 2 : 1;

  const renamedZones = nextZones.map((z) => {
    if (z.id === "drawer" || !z.id.startsWith("drawer-")) {
      return z;
    }

    const label = drawerNumber === 1 ? "서랍" : `서랍 ${drawerNumber}`;
    drawerNumber++;

    return { ...z, label };
  });

  return {
    zones: renamedZones,
    foods: foods.map((f) =>
      f.zone === id && destination
        ? { ...f, zone: destination, sortOrder: nextSortOrder++ }
        : f
    ),
  };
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


/** Add calendar days to a YYYY-MM-DD local date without timezone drift. */
export function addDaysToDateString(date: string, days: number): string {
  if (!date) return "";
  const [year, month, day] = date.split("-").map(Number);
  const value = new Date(year, month - 1, day + days);
  return toDateString(value);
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

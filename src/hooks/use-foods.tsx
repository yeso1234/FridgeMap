import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { createDrawer, createDoorShelf, createShelf, ZONES, removeStorageZone, newId, toDateString, type Food, type FoodInput, type StorageZone, type ZoneId } from "@/lib/fridge";
import { supabase } from "@/lib/supabase";

interface Ctx {
  foods: Food[]; zones: StorageZone[]; addDrawer: () => void; addDoorShelf: () => void; addShelf: () => void;
  removeZone: (id: ZoneId, destination?: ZoneId) => void; ready: boolean; today: string;
  add: (f: FoodInput) => void; update: (id: string, f: FoodInput) => void; remove: (id: string) => void;
  moveFood: (id: string, zone: ZoneId) => void;
  reorderFood: (draggedId: string, targetId: string) => void;
  moveFoodToPosition: (id: string, zone: ZoneId, targetOrder: number) => void;
}
const FoodsContext = createContext<Ctx | null>(null);
const DEFAULT_ZONES = [...ZONES];

export function FoodsProvider({ children, userId }: { children: ReactNode; userId: string }) {
  const [foods, setFoods] = useState<Food[]>([]);
  const reorderLock = useRef(false);
  const [zones, setZones] = useState<StorageZone[]>(DEFAULT_ZONES);
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState(toDateString(new Date()));

  const refresh = useCallback(async () => {
    if (!supabase) return;
    const [foodResult, zoneResult] = await Promise.all([
      supabase.from("foods").select("*").eq("user_id", userId).order("created_at", { ascending: false }),
      supabase.from("fridge_settings").select("zones").eq("user_id", userId).maybeSingle(),
    ]);
    if (foodResult.error) throw foodResult.error;
    if (zoneResult.error) throw zoneResult.error;
    const loadedFoods: Food[] = (foodResult.data ?? []).map((r: any) => ({
      id: r.id,
      name: r.name,
      zone: r.zone,
      purchasedAt: r.purchased_at,
      registeredAt: r.registered_at,
      consumeWithinDays: r.consume_within_days,
      expiresAt: r.expires_at,
      quantity: r.quantity,
      memo: r.memo ?? "",
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      sortOrder: r.sort_order ?? 0,
    }));

    const normalizedFoods = loadedFoods.sort(
      (a, b) => a.zone.localeCompare(b.zone) || a.sortOrder - b.sortOrder
    );

    setFoods(normalizedFoods);
    
    const savedZones = Array.isArray(zoneResult.data?.zones)
      ? zoneResult.data.zones
      : [];

    const mergedZones = zoneResult.data?.zones == null
      ? DEFAULT_ZONES
      : [
          ...DEFAULT_ZONES.filter((base) => base.id !== "drawer"),
          ...savedZones.filter(
            (saved) => !DEFAULT_ZONES.some((base) => base.id === saved.id)
          ),
          ...savedZones.filter((saved) => saved.id === "drawer"),
        ];

    setZones(mergedZones);
  }, [userId]);

  useEffect(() => {
    let active = true;
    (async () => {
      try { await refresh(); }
      catch (e) { console.error("냉장고 데이터를 불러오지 못했습니다.", e); }
      finally { if (active) setReady(true); }
    })();
    const t = setInterval(() => setToday(toDateString(new Date())), 60000);
    return () => { active = false; clearInterval(t); };
  }, [refresh]);

  const persistZones = useCallback(async (next: StorageZone[]) => {
    if (!supabase) return;
    const { error } = await supabase.from("fridge_settings").upsert({ user_id: userId, zones: next }, { onConflict: "user_id" });
    if (error) console.error("보관 공간 저장 실패", error);
  }, [userId]);

  const addDrawer = useCallback(() => setZones(p => { const n = [...p, createDrawer(p)]; void persistZones(n); return n; }), [persistZones]);
  const addDoorShelf = useCallback(() => setZones(p => { const n = [...p, createDoorShelf(p)]; void persistZones(n); return n; }), [persistZones]);
  const addShelf = useCallback(() => setZones(p => {
    const n = [...p, createShelf(p)];
    void persistZones(n);
    return n;
  }), [persistZones]);
  
const removeZone = useCallback(async (id: ZoneId, destination?: ZoneId) => {
  if (["top", "bottom", "door", "freezer"].includes(id)) {
    window.alert("기본 수납공간은 삭제할 수 없습니다.");
    return;
  }

  if (!supabase) return;

  const result = removeStorageZone(zones, foods, id, destination);
 
  let shelfNumber = 1;
  let drawerNumber = result.zones.some((zone) => zone.id === "drawer") ? 1 : 0;
  let doorNumber = 1;

  const normalizedZones = result.zones.map((zone) => {
    if (zone.id.startsWith("shelf-")) {
      return { ...zone, label: `선반 ${++shelfNumber}` };
    }

    if (zone.id.startsWith("drawer-")) {
      return { ...zone, label: `서랍 ${++drawerNumber}` };
    }

    if (zone.id.startsWith("door-")) {
      return { ...zone, label: `문 선반 ${++doorNumber}` };
    }

    return zone;
  });


  if (result.zones === zones) return;

  try {
    // 1. 기존 공간에 있던 식품의 위치를 먼저 DB에 저장
    const hasMovedFoods = foods.some((f) => f.zone === id);

    if (hasMovedFoods && destination) {
      const movedFoods = result.foods.filter((f) => f.zone === destination && foods.some((old) => old.id === f.id && old.zone === id));

      for (const food of movedFoods) {
        const { error } = await supabase
          .from("foods")
          .update({
            zone: destination,
            sort_order: food.sortOrder,
            updated_at: new Date().toISOString(),
          })
          .eq("id", food.id)
          .eq("user_id", userId);

        if (error) throw error;
      }
    }

    // 2. 변경된 보관 공간을 DB에 저장
    const { error: zoneError } = await supabase
      .from("fridge_settings")
      .upsert(
        { user_id: userId, zones: normalizedZones },
        { onConflict: "user_id" }
      );

    if (zoneError) throw zoneError;

    // 3. DB 저장이 모두 성공한 후 화면 상태 변경
    setFoods(result.foods);
    setZones(normalizedZones);
  } catch (error) {
    console.error("보관 공간 삭제 및 식품 이동 실패:", error);

    // DB와 화면 상태를 다시 동기화
    try {
      await refresh();
    } catch (refreshError) {
      console.error("냉장고 데이터 동기화 실패:", refreshError);
    }
  }
}, [foods, zones, userId, refresh]);


  const add = useCallback(async (f: FoodInput) => {
    if (!supabase) return;

    const id = newId();
    const now = new Date().toISOString();
    const sortOrder = foods.filter((item) => item.zone === f.zone).length;

    const row = {
      id,
      user_id: userId,
      name: f.name,
      zone: f.zone,
      purchased_at: f.purchasedAt,
      registered_at: f.registeredAt,
      consume_within_days: f.consumeWithinDays,
      expires_at: f.expiresAt,
      quantity: f.quantity,
      memo: f.memo,
      sort_order: sortOrder,
      created_at: now,
      updated_at: now,
    };

    const { error } = await supabase.from("foods").insert(row);

    if (error) {
      console.error(error);
      return;
    }

    await refresh();
  }, [foods, refresh, userId]);

  const update = useCallback(async (id: string, f: FoodInput) => {
    if (!supabase) return;

    const current = foods.find((food) => food.id === id);
    if (!current) return;

    const sortOrder = current.zone === f.zone
      ? current.sortOrder
      : foods.filter((food) => food.zone === f.zone).length;

    const row = {
      name: f.name,
      zone: f.zone,
      purchased_at: f.purchasedAt,
      registered_at: f.registeredAt,
      consume_within_days: f.consumeWithinDays,
      expires_at: f.expiresAt,
      quantity: f.quantity,
      memo: f.memo,
      sort_order: sortOrder,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("foods")
      .update(row)
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      console.error("식품 수정 실패:", error);
      return;
    }

    await refresh();
  }, [foods, refresh, userId]);

  const remove = useCallback((id: string) => {
    if (!supabase) return;
    void supabase.from("foods").delete().eq("id", id).eq("user_id", userId).then(({ error }) => error ? console.error(error) : refresh());
  }, [refresh, userId]);

  const moveFood = useCallback(async (id: string, zone: ZoneId) => {
    const food = foods.find((f) => f.id === id);
    if (!food || food.zone === zone) return;

    const usedOrders = new Set(
      foods.filter((f) => f.zone === zone && f.id !== id).map((f) => f.sortOrder)
    );
    let sortOrder = 0;
    while (usedOrders.has(sortOrder)) sortOrder++;

    setFoods((prev) =>
      prev.map((f) =>
        f.id === id ? { ...f, zone, sortOrder } : f
      )
    );

    if (!supabase) return;

    const { error } = await supabase
      .from("foods")
      .update({
        zone,
        sort_order: sortOrder,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      console.error(error);
      await refresh();
    }
  }, [foods, userId, refresh]);

 const moveFoodToPosition = useCallback(async (id: string, zone: ZoneId, targetOrder: number) => {
  if (reorderLock.current) return;

  const dragged = foods.find((f) => f.id === id);
  if (!dragged) return;

  const updates: Food[] = [];

  if (dragged.zone === zone) {
    updates.push({ ...dragged, sortOrder: targetOrder });
  } else {
    const sourceFoods = foods
      .filter((f) => f.zone === dragged.zone && f.id !== id)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const targetFoods = foods.filter((f) => f.zone === zone);
    const nextSourceOrder = sourceFoods.length;

    updates.push({ ...dragged, zone, sortOrder: targetOrder });

    const occupied = targetFoods.find((f) => f.sortOrder === targetOrder);

    if (occupied) {
      updates.push({ ...occupied, zone: dragged.zone, sortOrder: dragged.sortOrder });
    }
  }

  reorderLock.current = true;

  const updatedIds = new Set(updates.map((f) => f.id));

  setFoods((prev) => [
    ...prev.filter((f) => !updatedIds.has(f.id)),
    ...updates,
  ]);

  try {
    if (supabase) {
      const results = await Promise.all(
        updates.map((food) =>
          supabase.from("foods").update({
            zone: food.zone,
            sort_order: food.sortOrder,
            updated_at: new Date().toISOString(),
          }).eq("id", food.id).eq("user_id", userId)
        )
      );

      const failed = results.find((result) => result.error);
      if (failed?.error) throw failed.error;
    }
  } catch (error) {
    console.error("식품 위치 저장 실패:", error);
    await refresh();
  } finally {
    reorderLock.current = false;
  }
}, [foods, userId, refresh]);

  const reorderFood = useCallback(async (draggedId: string, targetId: string) => {
    if (reorderLock.current || draggedId === targetId || !supabase) return;

    const dragged = foods.find((f) => f.id === draggedId);
    const target = foods.find((f) => f.id === targetId);

    if (!dragged || !target || dragged.zone !== target.zone) return;

    reorderLock.current = true;

    const newDraggedOrder = target.sortOrder;
    const newTargetOrder = dragged.sortOrder;

    setFoods((prev) =>
      prev.map((f) => {
        if (f.id === draggedId) return { ...f, sortOrder: newDraggedOrder };
        if (f.id === targetId) return { ...f, sortOrder: newTargetOrder };
        return f;
      })
    );

    try {
      const results = await Promise.all([
        supabase.from("foods").update({
          sort_order: newDraggedOrder,
          updated_at: new Date().toISOString(),
        }).eq("id", draggedId).eq("user_id", userId),

        supabase.from("foods").update({
          sort_order: newTargetOrder,
          updated_at: new Date().toISOString(),
        }).eq("id", targetId).eq("user_id", userId),
      ]);

      const failed = results.find((result) => result.error);
      if (failed?.error) throw failed.error;
    } catch (error) {
      console.error("식품 순서 저장 실패:", error);
      await refresh();
    } finally {
      reorderLock.current = false;
    }
  }, [foods, userId, refresh]);

  return (
  <FoodsContext.Provider
    value={{
      foods,
      zones,
      addDrawer,
      addDoorShelf,
      addShelf,
      removeZone,
      ready,
      today,
      add,
      update,
      remove,
      moveFood,
      reorderFood,
      moveFoodToPosition,
    }}
  >
    {children}
  </FoodsContext.Provider>
);
}
export function useFoods() {
  const c = useContext(FoodsContext);
  if (!c) throw new Error("useFoods는 FoodsProvider 내부에서 사용해야 합니다.");
  return c;
}

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { createDrawer, createDoorShelf, loadZones, saveZones, removeStorageZone, loadFoods, newId, saveFoods, toDateString, type Food, type FoodInput, type StorageZone, type ZoneId } from "@/lib/fridge";

interface Ctx {
  foods: Food[];
  zones: StorageZone[];
  addDrawer: () => void;
  addDoorShelf: () => void;
  removeZone: (id: ZoneId, destination?: ZoneId) => void;
  ready: boolean;
  today: string;
  add: (f: FoodInput) => void;
  update: (id: string, f: FoodInput) => void;
  remove: (id: string) => void;
}

const FoodsContext = createContext<Ctx | null>(null);

export function FoodsProvider({ children }: { children: ReactNode }) {
  const [{ foods, zones }, setStorage] = useState<{ foods: Food[]; zones: StorageZone[] }>({ foods: [], zones: [] });
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState("");

  useEffect(() => {
    setStorage({ foods: loadFoods(), zones: loadZones() });
    setToday(toDateString(new Date()));
    setReady(true);
    const t = setInterval(() => setToday(toDateString(new Date())), 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (ready) saveFoods(foods);
  }, [foods, ready]);

  useEffect(() => {
    if (ready) saveZones(zones);
  }, [zones, ready]);

  const addDrawer = useCallback(() => {
    setStorage((previous) => ({ ...previous, zones: [...previous.zones, createDrawer(previous.zones)] }));
  }, []);
  const addDoorShelf = useCallback(() => {
    setStorage((previous) => ({ ...previous, zones: [...previous.zones, createDoorShelf(previous.zones)] }));
  }, []);
  const removeZone = useCallback((id: ZoneId, destination?: ZoneId) => {
    setStorage((previous) => removeStorageZone(previous.zones, previous.foods, id, destination));
  }, []);

  const add = useCallback((f: FoodInput) => {
    const now = new Date().toISOString();
    setStorage((p) => ({ ...p, foods: [...p.foods, { ...f, id: newId(), createdAt: now, updatedAt: now }] }));
  }, []);
  const update = useCallback((id: string, f: FoodInput) => {
    setStorage((p) => ({ ...p, foods: p.foods.map((x) => (x.id === id ? { ...x, ...f, updatedAt: new Date().toISOString() } : x)) }));
  }, []);
  const remove = useCallback((id: string) => setStorage((p) => ({ ...p, foods: p.foods.filter((x) => x.id !== id) })), []);

  return (
    <FoodsContext.Provider value={{ foods, zones, addDrawer, addDoorShelf, removeZone, ready, today, add, update, remove }}>{children}</FoodsContext.Provider>
  );
}

export function useFoods() {
  const c = useContext(FoodsContext);
  if (!c) throw new Error("useFoods must be inside FoodsProvider");
  return c;
}

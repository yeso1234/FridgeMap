import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { loadFoods, newId, saveFoods, toDateString, type Food, type FoodInput } from "@/lib/fridge";

interface Ctx {
  foods: Food[];
  ready: boolean;
  today: string;
  add: (f: FoodInput) => void;
  update: (id: string, f: FoodInput) => void;
  remove: (id: string) => void;
}

const FoodsContext = createContext<Ctx | null>(null);

export function FoodsProvider({ children }: { children: ReactNode }) {
  const [foods, setFoods] = useState<Food[]>([]);
  const [ready, setReady] = useState(false);
  const [today, setToday] = useState("");

  useEffect(() => {
    setFoods(loadFoods());
    setToday(toDateString(new Date()));
    setReady(true);
    const t = setInterval(() => setToday(toDateString(new Date())), 60000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (ready) saveFoods(foods);
  }, [foods, ready]);

  const add = useCallback((f: FoodInput) => {
    const now = new Date().toISOString();
    setFoods((p) => [...p, { ...f, id: newId(), createdAt: now, updatedAt: now }]);
  }, []);
  const update = useCallback((id: string, f: FoodInput) => {
    setFoods((p) => p.map((x) => (x.id === id ? { ...x, ...f, updatedAt: new Date().toISOString() } : x)));
  }, []);
  const remove = useCallback((id: string) => setFoods((p) => p.filter((x) => x.id !== id)), []);

  return (
    <FoodsContext.Provider value={{ foods, ready, today, add, update, remove }}>{children}</FoodsContext.Provider>
  );
}

export function useFoods() {
  const c = useContext(FoodsContext);
  if (!c) throw new Error("useFoods must be inside FoodsProvider");
  return c;
}

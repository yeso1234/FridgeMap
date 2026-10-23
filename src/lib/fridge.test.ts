import { describe, expect, it } from "vitest";
import { ZONES, createDrawer, loadDrawers, saveDrawers, saveFoods, loadFoods, daysLeft, expiryStatus, type StorageZone } from "./fridge";

describe("expiry status", () => {
  const today = "2026-10-16";
  it("expires within 3 days is soon", () => expect(expiryStatus("2026-10-19", today)).toBe("soon"));
  it("4 days left is ok", () => expect(expiryStatus("2026-10-20", today)).toBe("ok"));
  it("today counts as soon", () => expect(expiryStatus("2026-10-16", today)).toBe("soon"));
  it("yesterday is expired", () => expect(expiryStatus("2026-10-15", today)).toBe("expired"));
  it("no date stays none", () => expect(expiryStatus(null, today)).toBe("none"));
  it("crosses month/year boundaries", () => expect(daysLeft("2027-01-01", "2026-12-31")).toBe(1));
});

describe("storage locations", () => {
  it("allows arbitrary additional drawers with unique persistent locations", () => {
    const drawers: StorageZone[] = [];
    for (let i = 0; i < 100; i++) drawers.push(createDrawer([...ZONES, ...drawers]));
    expect(drawers).toHaveLength(100);
    expect(new Set(drawers.map((z) => z.id)).size).toBe(100);
    expect(drawers[99]?.label).toBe("서랍 101");
    saveDrawers(drawers);
    expect(loadDrawers()).toEqual(drawers);
    expect(ZONES.some((z) => z.id === "drawer")).toBe(true);
  });

  it("includes a freezer where foods can be saved without inventing an expiry", () => {
    expect(ZONES.find((z) => z.id === "freezer")?.label).toBe("냉동실");
    saveFoods([{ id: "frozen-food", name: "냉동 만두", zone: "freezer", purchasedAt: null, expiresAt: null, quantity: 1, memo: "", createdAt: "2026-10-23", updatedAt: "2026-10-23" }]);
    expect(loadFoods()[0]?.zone).toBe("freezer");
    expect(loadFoods()[0]?.expiresAt).toBeNull();
  });
});

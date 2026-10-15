import { describe, expect, it } from "vitest";
import { daysLeft, expiryStatus } from "./fridge";

describe("expiry status", () => {
  const today = "2026-10-16";
  it("expires within 3 days is soon", () => expect(expiryStatus("2026-10-19", today)).toBe("soon"));
  it("4 days left is ok", () => expect(expiryStatus("2026-10-20", today)).toBe("ok"));
  it("today counts as soon", () => expect(expiryStatus("2026-10-16", today)).toBe("soon"));
  it("yesterday is expired", () => expect(expiryStatus("2026-10-15", today)).toBe("expired"));
  it("no date stays none", () => expect(expiryStatus(null, today)).toBe("none"));
  it("crosses month/year boundaries", () => expect(daysLeft("2027-01-01", "2026-12-31")).toBe(1));
});

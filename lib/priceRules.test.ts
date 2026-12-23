import { describe, expect, it } from "vitest";
import { describeWhen, matchPriceRule, type PriceRuleData } from "./priceRules";
import { zonedTime } from "./timezone";

const TZ = "America/Chicago";
const dinner: PriceRuleData = { name: "Dinner rush", daysOfWeek: "5,6", date: null, startTime: "17:00", endTime: "21:00", percentChange: 10, sortOrder: 0 };
const holiday: PriceRuleData = { name: "Thanksgiving", daysOfWeek: null, date: "2026-11-27", startTime: null, endTime: null, percentChange: 20, sortOrder: 1 };
const rules = [dinner, holiday];

describe("matchPriceRule (by pickup time in the app's time zone)", () => {
  it("weekly rule inside its window", () => {
    expect(matchPriceRule(rules, zonedTime(2026, 11, 20, 18, 0, TZ), TZ)?.name).toBe("Dinner rush"); // Fri 6 PM
  });
  it("no rule outside the window or on other days; the end time isn't included", () => {
    expect(matchPriceRule(rules, zonedTime(2026, 11, 20, 12, 0, TZ), TZ)).toBeNull(); // Fri noon
    expect(matchPriceRule(rules, zonedTime(2026, 11, 20, 21, 0, TZ), TZ)).toBeNull(); // Fri 9 PM exactly
    expect(matchPriceRule(rules, zonedTime(2026, 11, 19, 18, 0, TZ), TZ)).toBeNull(); // Thu
  });
  it("a date rule beats a weekly rule on the same day", () => {
    expect(matchPriceRule(rules, zonedTime(2026, 11, 27, 18, 0, TZ), TZ)?.name).toBe("Thanksgiving"); // also a Friday
  });
  it("uses the restaurant's local date, not UTC", () => {
    // 11:30 PM Thu Nov 26 in Chicago is already Nov 27 in UTC — still not Thanksgiving-rule day there.
    expect(matchPriceRule([holiday], new Date("2026-11-27T05:30:00Z"), TZ)).toBeNull();
  });
  it("describes rules for customers", () => {
    expect(describeWhen(dinner)).toBe("Fri, Sat · 5:00 PM–9:00 PM");
    expect(describeWhen(holiday)).toBe("Nov 27, 2026, all day");
  });
});

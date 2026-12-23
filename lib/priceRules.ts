// Special prices by day/time or date (owner Pricing page). Which rule, if any,
// applies is decided by the order's PICKUP time, in the app's time zone.
import { appTimeZone, wallClock } from "@/lib/timezone";
import { DAY_NAMES, formatTime } from "@/lib/format";

export type PriceRuleData = {
  id?: string;
  name: string;
  daysOfWeek: string | null; // "5,6"
  date: string | null; // "2026-11-26"
  startTime: string | null; // "17:00"
  endTime: string | null; // "21:00"
  percentChange: number;
  sortOrder?: number;
};

const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
export const parseDays = (days: string | null) => (days ? days.split(",").filter(Boolean).map(Number) : []);

function inWindow(rule: PriceRuleData, minuteOfDay: number) {
  if (!rule.startTime || !rule.endTime) return true; // all day
  return minuteOfDay >= minutes(rule.startTime) && minuteOfDay < minutes(rule.endTime);
}

/** The rule that applies to a pickup at `time` (date rules beat weekly ones; then list order). */
export function matchPriceRule<R extends PriceRuleData>(rules: R[], time: Date, tz = appTimeZone()): R | null {
  const w = wallClock(time, tz);
  const ymd = `${w.year}-${String(w.month).padStart(2, "0")}-${String(w.day).padStart(2, "0")}`;
  const m = w.hour * 60 + w.minute;
  const ordered = [...rules].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  return (
    ordered.find((r) => r.date === ymd && inWindow(r, m)) ??
    ordered.find((r) => !r.date && parseDays(r.daysOfWeek).includes(w.weekday) && inWindow(r, m)) ??
    null
  );
}

/** "+10%" / "−15%" */
export const formatPercent = (p: number) => `${p > 0 ? "+" : "−"}${Math.abs(p)}%`;

/** "Fri, Sat 5:00 PM–9:00 PM" or "Nov 26, 2026 (all day)" */
export function describeWhen(rule: PriceRuleData): string {
  const hours = rule.startTime && rule.endTime ? `${formatTime(rule.startTime)}–${formatTime(rule.endTime)}` : "all day";
  if (rule.date) {
    const [y, mo, d] = rule.date.split("-").map(Number);
    const label = new Date(Date.UTC(y, mo - 1, d, 12)).toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" });
    return `${label}, ${hours}`;
  }
  return `${parseDays(rule.daysOfWeek).sort().map((d) => DAY_NAMES[d].slice(0, 3)).join(", ")} · ${hours}`;
}

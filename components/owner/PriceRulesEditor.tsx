"use client";

// "Special prices by day or time" on /owner/pricing: e.g. Dinner rush Fri–Sat 5–9 PM +10%,
// or a holiday date +20%. The parent form saves them with the rest of the pricing.
import { Card, Toggle, inputClass } from "@/components/owner/ui";
import { DAY_NAMES } from "@/lib/format";
import type { PriceRuleData } from "@/lib/priceRules";

/** The editor's state for one rule (text fields stay text while typing). */
export type RuleForm = {
  name: string;
  kind: "weekly" | "date";
  days: number[];
  date: string;
  allDay: boolean;
  start: string;
  end: string;
  percent: string;
};

export const toRuleForm = (r: PriceRuleData): RuleForm => ({
  name: r.name,
  kind: r.date ? "date" : "weekly",
  days: r.daysOfWeek ? r.daysOfWeek.split(",").map(Number) : [],
  date: r.date ?? "",
  allDay: !r.startTime,
  start: r.startTime ?? "17:00",
  end: r.endTime ?? "21:00",
  percent: String(r.percentChange),
});

/** Back to the shape the server expects (it validates everything again). */
export const fromRuleForm = (f: RuleForm): Omit<PriceRuleData, "id" | "sortOrder"> => ({
  name: f.name.trim(),
  daysOfWeek: f.kind === "weekly" ? [...f.days].sort().join(",") || null : null,
  date: f.kind === "date" ? f.date || null : null,
  startTime: f.allDay ? null : f.start,
  endTime: f.allDay ? null : f.end,
  percentChange: Number(f.percent),
});

const NEW_RULE: RuleForm = { name: "", kind: "weekly", days: [5, 6], date: "", allDay: false, start: "17:00", end: "21:00", percent: "10" };

export default function PriceRulesEditor({ rules, onChange }: { rules: RuleForm[]; onChange: (r: RuleForm[]) => void }) {
  const update = (i: number, patch: Partial<RuleForm>) => onChange(rules.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const small = "rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm";

  return (
    <Card title="Special prices by day or time (optional)">
      <p className="text-sm text-gray-500">
        Raise or lower <b>item prices</b> by a percent for certain days and hours (like a dinner rush) or a specific date (like a
        holiday). It&apos;s based on the order&apos;s <b>pickup time</b> and locked in when the order is sent. Options and fees don&apos;t
        change. If a date rule and a weekly rule both match, the date rule wins.
      </p>
      {rules.length === 0 && <p className="text-sm text-gray-500">No special prices — the menu prices always apply.</p>}
      <div className="space-y-3">
        {rules.map((r, i) => (
          <div key={i} className="space-y-2 rounded-lg border border-gray-200 p-3 text-sm" data-testid="price-rule-row">
            <div className="flex flex-wrap items-center gap-2">
              <input value={r.name} onChange={(e) => update(i, { name: e.target.value })} placeholder="Name, e.g. Dinner rush" aria-label="Special price name" maxLength={40} required className={`${inputClass} max-w-56`} />
              <input value={r.percent} onChange={(e) => update(i, { percent: e.target.value })} type="number" min={-90} max={200} required aria-label="Percent change" className={`${small} w-20`} />
              <span>% (use − for a discount)</span>
              <button type="button" onClick={() => onChange(rules.filter((_, j) => j !== i))} className="ml-auto text-red-600 hover:underline">Remove</button>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-1"><input type="radio" checked={r.kind === "weekly"} onChange={() => update(i, { kind: "weekly" })} className="accent-orange-600" /> Every week on</label>
              {r.kind === "weekly" &&
                DAY_NAMES.map((d, n) => (
                  <label key={d} className="flex items-center gap-1">
                    <input
                      type="checkbox"
                      checked={r.days.includes(n)}
                      onChange={(e) => update(i, { days: e.target.checked ? [...r.days, n] : r.days.filter((x) => x !== n) })}
                      aria-label={d}
                      className="accent-orange-600"
                    />
                    {d.slice(0, 3)}
                  </label>
                ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-1"><input type="radio" checked={r.kind === "date"} onChange={() => update(i, { kind: "date" })} className="accent-orange-600" /> One date</label>
              {r.kind === "date" && <input type="date" value={r.date} onChange={(e) => update(i, { date: e.target.value })} required aria-label="Date" className={small} />}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Toggle checked={r.allDay} onChange={(v) => update(i, { allDay: v })} label="All day" />
              {!r.allDay && (
                <>
                  <input type="time" value={r.start} onChange={(e) => update(i, { start: e.target.value })} required aria-label="From" className={small} />
                  <span>to</span>
                  <input type="time" value={r.end} onChange={(e) => update(i, { end: e.target.value })} required aria-label="Until" className={small} />
                </>
              )}
            </div>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => onChange([...rules, { ...NEW_RULE }])} className="text-sm font-medium text-orange-700 hover:underline">
        + Add special price
      </button>
    </Card>
  );
}

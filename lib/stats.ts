import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Comment, EmployeeStat, IndustryTemplate, LocationStat, MonthStat, Stat } from "@/lib/types";
import { monthStart } from "@/lib/format";

type Row = { n: number; overall: number | string | null; categories: Record<string, number | string> | null };

const norm = <T extends Row>(r: T) => ({
  ...r,
  n: Number(r.n),
  overall: r.overall == null ? null : Number(r.overall),
  categories: Object.fromEntries(Object.entries(r.categories ?? {}).map(([k, v]) => [k, Number(v)])),
});

async function rpc<T>(supabase: SupabaseClient, fn: string, args: Record<string, unknown>): Promise<T[]> {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw new Error(`${fn}: ${error.message}`);
  return (data ?? []) as T[];
}

export async function statsTotal(s: SupabaseClient, org: string, from: string, to: string, occasion?: string | null): Promise<Stat> {
  const rows = await rpc<Row>(s, "stats_total", { p_org: org, p_from: from, p_to: to, p_occasion: occasion ?? null });
  return rows[0] ? norm(rows[0]) : { n: 0, overall: null, categories: {} };
}

export async function statsByEmployee(s: SupabaseClient, org: string, from: string, to: string, occasion?: string | null) {
  const rows = await rpc<Row & { employee_id: string }>(s, "stats_by_employee", { p_org: org, p_from: from, p_to: to, p_occasion: occasion ?? null });
  return new Map<string, EmployeeStat>(rows.map((r) => [r.employee_id, norm(r)]));
}

export async function statsByLocation(s: SupabaseClient, org: string, from: string, to: string) {
  const rows = await rpc<Row & { location_id: string | null }>(s, "stats_by_location", { p_org: org, p_from: from, p_to: to });
  return rows.map((r) => norm(r)) as LocationStat[];
}

export async function statsByMonth(s: SupabaseClient, org: string, from: string, to: string, employee?: string | null) {
  const rows = await rpc<Row & { review_month: string }>(s, "stats_by_month", { p_org: org, p_from: from, p_to: to, p_employee: employee ?? null });
  return rows.map((r) => norm(r)) as MonthStat[];
}

export async function comments(
  s: SupabaseClient, org: string, from: string, to: string,
  opts: { employee?: string | null; min?: number; max?: number } = {},
) {
  return rpc<Comment>(s, "comments", {
    p_org: org, p_from: from, p_to: to, p_employee: opts.employee ?? null,
    p_min_overall: opts.min ?? 1, p_max_overall: opts.max ?? 5,
  });
}

/** Branchenschnitt, wenn mind. 10 Firmen genug Daten haben. Sonst die Richtwerte der Vorlage. */
export async function benchmark(s: SupabaseClient, tpl: IndustryTemplate) {
  const rows = await rpc<{ firms: number; categories: Record<string, number> | null; overall: number | null }>(s, "industry_benchmark", { p_industry: tpl.key });
  const b = rows[0];
  if (b?.categories) {
    return { real: true, firms: b.firms, categories: b.categories, overall: Number(b.overall) };
  }
  const vals = Object.values(tpl.guide_values);
  return { real: false, firms: b?.firms ?? 0, categories: tpl.guide_values, overall: vals.reduce((a, c) => a + c, 0) / (vals.length || 1) };
}

/** Schwächste Kategorie mit Wert */
export function weakest(stat: Stat | undefined, categories: string[]): { cat: string; v: number } | null {
  if (!stat || stat.overall == null) return null;
  let best: { cat: string; v: number } | null = null;
  for (const c of categories) {
    const v = stat.categories[c];
    if (v != null && (!best || v < best.v)) best = { cat: c, v };
  }
  return best;
}

export function strongest(stat: Stat | undefined, categories: string[]): { cat: string; v: number } | null {
  if (!stat || stat.overall == null) return null;
  let best: { cat: string; v: number } | null = null;
  for (const c of categories) {
    const v = stat.categories[c];
    if (v != null && (!best || v > best.v)) best = { cat: c, v };
  }
  return best;
}

export type Warning = { employee_id: string | null; cat: string; before: number; now: number };

/**
 * Frühwarnung: Kategorie in den letzten 3 Monaten mind. 0,4 Sterne schlechter als in den 3 Monaten davor.
 * Beide Zeiträume brauchen jeweils mind. 5 Bewertungen.
 */
export async function earlyWarnings(s: SupabaseClient, org: string, categories: string[]): Promise<Warning[]> {
  const [now, before] = await Promise.all([
    statsByEmployee(s, org, monthStart(2), monthStart(0)),
    statsByEmployee(s, org, monthStart(5), monthStart(3)),
  ]);
  const out: Warning[] = [];
  for (const [id, cur] of now) {
    const prev = before.get(id);
    if (!prev || cur.overall == null || prev.overall == null) continue;
    for (const c of categories) {
      const a = prev.categories[c], b = cur.categories[c];
      if (a != null && b != null && a - b >= 0.4) out.push({ employee_id: id, cat: c, before: a, now: b });
    }
  }
  return out.sort((x, y) => y.before - y.now - (x.before - x.now));
}

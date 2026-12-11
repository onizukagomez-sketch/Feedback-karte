import { getManager } from "@/lib/context";
import { f1, monthLabel, periodRange } from "@/lib/format";
import { comments, statsByEmployee } from "@/lib/stats";
import { Filters } from "@/components/Filters";
import type { Employee } from "@/lib/types";

export const metadata = { title: "Lob und Stimmen" };

export default async function Voices({ searchParams }: { searchParams: Promise<{ zeitraum?: string }> }) {
  const sp = await searchParams;
  const { supabase, org, tpl } = await getManager();
  const period = periodRange(sp.zeitraum);
  const [{ data: empsRaw }, byEmp, good, bad] = await Promise.all([
    supabase.from("employees").select("id, display_name, location_id, active"),
    statsByEmployee(supabase, org.id, period.from, period.to),
    comments(supabase, org.id, period.from, period.to, { min: 4 }),
    comments(supabase, org.id, period.from, period.to, { max: 3 }),
  ]);
  const name = new Map(((empsRaw ?? []) as Employee[]).map((e) => [e.id, e.display_name]));

  // Bester Mitarbeiter je Kategorie
  const tops = tpl.categories
    .map((c) => {
      let best: { id: string; v: number } | null = null;
      for (const [id, st] of byEmp) {
        const v = st.categories[c];
        if (v != null && st.overall != null && (!best || v > best.v)) best = { id, v };
      }
      return best && best.v >= 4 ? { c, ...best } : null;
    })
    .filter(Boolean) as { c: string; id: string; v: number }[];

  const Quote = ({ c }: { c: (typeof good)[number] }) => (
    <figure>
      <blockquote>„{c.comment}“</blockquote>
      <figcaption>{name.get(c.employee_id)} · {monthLabel(c.review_month)}{c.occasion ? ` · ${c.occasion}` : ""} · {c.overall} ★</figcaption>
    </figure>
  );

  return (
    <>
      <div className="dh">
        <div><h1>Lob und Stimmen</h1><p className="small">{period.label}. Kommentare nur mit Monat, nur bei mind. 5 Bewertungen je Mitarbeiter.</p></div>
        <Filters period={period.key} />
      </div>

      {tops.length > 0 && (
        <>
          <h2>Wer in welcher Kategorie überzeugt</h2>
          <div className="praise">
            {tops.map((t) => (
              <div className="pc" key={t.c}>
                <span className="lbl">{t.c}</span>
                <span className="big">{name.get(t.id)}</span>
                <span className="lbl">{f1(t.v)} ★ im Zeitraum</span>
              </div>
            ))}
          </div>
          <p className="small">Lob wirkt am stärksten, wenn es zeitnah und konkret im Team ausgesprochen wird.</p>
        </>
      )}

      <h2 style={{ marginTop: 30 }}>Was Kunden schätzen</h2>
      {good.length === 0 ? <p className="muted">Noch keine Kommentare.</p> : <div className="quotes">{good.slice(0, 40).map((c, i) => <Quote c={c} key={i} />)}</div>}

      <h2 style={{ marginTop: 30 }}>Was Kunden sich wünschen</h2>
      {bad.length === 0 ? <p className="muted">Keine kritischen Kommentare im Zeitraum.</p> : <div className="quotes">{bad.slice(0, 40).map((c, i) => <Quote c={c} key={i} />)}</div>}
    </>
  );
}

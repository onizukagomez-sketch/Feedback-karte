import { getManager } from "@/lib/context";
import { f1, periodRange } from "@/lib/format";
import { benchmark, statsByLocation } from "@/lib/stats";
import { Filters } from "@/components/Filters";
import type { Location } from "@/lib/types";

export const metadata = { title: "Vergleich" };

const COLORS = ["#2f5d62", "#a8874f", "#8c2f39", "#5b6b8c", "#6f9a9c", "#7a5c3e"];
const pos = (v: number) => Math.max(0, Math.min(100, ((v - 2) / 3) * 100));

export default async function Compare({ searchParams }: { searchParams: Promise<{ zeitraum?: string }> }) {
  const sp = await searchParams;
  const { supabase, org, tpl } = await getManager();
  const period = periodRange(sp.zeitraum);
  const [{ data: locsRaw }, byLoc, bench] = await Promise.all([
    supabase.from("locations").select("id, name").order("name"),
    statsByLocation(supabase, org.id, period.from, period.to),
    benchmark(supabase, tpl),
  ]);
  const locName = new Map(((locsRaw ?? []) as Location[]).map((l) => [l.id, l.name]));
  const rows = byLoc
    .filter((r) => r.overall != null)
    .map((r, i) => ({ ...r, label: r.location_id ? locName.get(r.location_id) ?? "Standort" : "Ohne Standort", color: COLORS[i % COLORS.length]! }));
  const hidden = byLoc.filter((r) => r.overall == null);
  const benchName = bench.real ? `Branche Ø (${bench.firms} Firmen)` : "Richtwert Branche";

  return (
    <>
      <div className="dh">
        <div><h1>Vergleich</h1><p className="small">Standorte untereinander und mit der Branche. {period.label}.</p></div>
        <Filters period={period.key} />
      </div>
      {!bench.real && <p className="info">Der echte Branchenschnitt erscheint, sobald mindestens 10 Firmen Ihrer Branche genug Bewertungen haben. Bis dahin zeigen wir Richtwerte.</p>}

      {rows.length === 0 ? <p className="muted">Noch keine Standorte mit mindestens 5 Bewertungen.</p> : (
        <section className="pan">
          <div className="key">{rows.map((r) => <span key={r.label}><i style={{ background: r.color }} />{r.label}</span>)}<span><i className="b" />{benchName}</span></div>
          <div className="dots">
            {["Gesamt", ...tpl.categories].map((c) => {
              const b = c === "Gesamt" ? bench.overall : bench.categories[c];
              return (
                <div className="r" key={c}>
                  <span>{c}</span>
                  <div>
                    <div className="scale">
                      <div className="tr" />
                      {b != null && <div className="bm" style={{ left: `${pos(b)}%` }} />}
                      {rows.map((r) => {
                        const v = c === "Gesamt" ? r.overall : r.categories[c];
                        return v == null ? null : <div key={r.label} className="dot" style={{ left: `${pos(v)}%`, background: r.color }} title={`${r.label}: ${f1(v)}`} />;
                      })}
                    </div>
                    <div className="ticks"><span>2</span><span>3</span><span>4</span><span>5</span></div>
                  </div>
                  <span className="vals">
                    {rows.map((r) => `${r.label} ${f1(c === "Gesamt" ? r.overall : r.categories[c])}`).join(" · ")}<br />
                    Branche {f1(b)}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}
      {hidden.length > 0 && <p className="small">Ausgeblendet (unter 5 Bewertungen): {hidden.map((h) => (h.location_id ? locName.get(h.location_id) : "Ohne Standort")).join(", ")}</p>}
    </>
  );
}

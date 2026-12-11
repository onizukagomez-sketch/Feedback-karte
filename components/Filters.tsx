import { PERIODS } from "@/lib/format";

/** Zeitraum und Anlass als einfaches GET-Formular (funktioniert auch ohne JavaScript). */
export function Filters({ period, occasion, occasions }: { period: string; occasion?: string; occasions?: string[] }) {
  return (
    <form method="get" className="noprint">
      <div className="field" style={{ margin: 0 }}>
        <label htmlFor="zeitraum">Zeitraum</label>
        <select id="zeitraum" name="zeitraum" defaultValue={period}>
          {PERIODS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
        </select>
      </div>
      {occasions && (
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="anlass">Anlass</label>
          <select id="anlass" name="anlass" defaultValue={occasion ?? ""}>
            <option value="">Alle Anlässe</option>
            {occasions.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      )}
      <button className="btn sec sm" type="submit">Anzeigen</button>
    </form>
  );
}

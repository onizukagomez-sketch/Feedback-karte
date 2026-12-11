"use client";

import { useState } from "react";
import { Star } from "@/components/icons";
import { initials } from "@/lib/format";

type Props = {
  token: string;
  formToken: string;
  employeeName: string;
  roleLabel: string;
  orgName: string;
  categories: string[];
  occasions: string[];
};

const WORDS = ["", "Sehr schlecht", "Eher schlecht", "In Ordnung", "Gut", "Sehr gut"];

function Stars({ value, onChange, label, big }: { value: number; onChange: (v: number) => void; label: string; big?: boolean }) {
  return (
    <div className={`stars${big ? " big" : ""}`} role="radiogroup" aria-label={label}>
      {[1, 2, 3, 4, 5].map((v) => (
        <button
          key={v}
          type="button"
          role="radio"
          aria-checked={value === v}
          aria-label={`${v} von 5 Sternen, ${WORDS[v]}`}
          className={v <= value ? "f" : ""}
          onClick={() => onChange(value === v && !big ? 0 : v)}
        >
          <Star />
        </button>
      ))}
    </div>
  );
}

export function ReviewForm(p: Props) {
  const [overall, setOverall] = useState(0);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [occasion, setOccasion] = useState<string | null>(null);
  const [comment, setComment] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");

  const answered = (overall ? 1 : 0) + Object.values(ratings).filter(Boolean).length + (occasion ? 1 : 0) + (comment.trim() ? 1 : 0);
  const total = 3 + p.categories.length;

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!overall) return;
    setState("sending");
    const hp = (new FormData(e.currentTarget).get("website") as string) || "";
    const clean = Object.fromEntries(Object.entries(ratings).filter(([, v]) => v > 0));
    try {
      const res = await fetch("/api/bewertung", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token: p.token, formToken: p.formToken, overall, ratings: clean, occasion, comment, website: hp }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) return setState("done");
      setError(body.message || "Das hat leider nicht geklappt. Bitte versuchen Sie es in einer Minute noch einmal.");
      setState("error");
    } catch {
      setError("Keine Verbindung. Bitte prüfen Sie Ihr Internet und versuchen Sie es noch einmal.");
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div className="thanks" role="status">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="none" stroke="var(--gold)" strokeWidth="1.2" /><path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="var(--gold)" strokeWidth="1.6" /></svg>
        <h2>Vielen Dank</h2>
        <p className="muted">Ihre Rückmeldung hilft {p.orgName}, die Beratung weiter zu verbessern. Sie können diese Seite jetzt schließen.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="agent">
        <div className="ava" aria-hidden="true">{initials(p.employeeName)}</div>
        <div>
          <b>{p.employeeName}</b>
          <small>{p.roleLabel} · {p.orgName}</small>
        </div>
      </div>
      <div className="prog">
        <div className="bar"><i style={{ width: `${Math.round((answered / total) * 100)}%` }} /></div>
        <p>Dauert unter 30 Sekunden. Anonym, ohne Anmeldung.</p>
      </div>

      <div className="q">
        <span className="ql" id="ov">Wie zufrieden waren Sie insgesamt? <span className="req" aria-hidden="true">*</span></span>
        <Stars big value={overall} onChange={setOverall} label="Gesamteindruck" />
        <p className="hint" aria-live="polite">{overall ? WORDS[overall] : "Bitte wählen Sie 1 bis 5 Sterne."}</p>
      </div>

      <details className="opt">
        <summary><span>Mehr sagen (freiwillig)<small>Anlass, einzelne Punkte, Kommentar</small></span></summary>
        <div className="q">
          <span className="ql">Anlass</span>
          <div className="ctx">
            {p.occasions.map((o) => (
              <button key={o} type="button" aria-pressed={occasion === o} onClick={() => setOccasion(occasion === o ? null : o)}>{o}</button>
            ))}
          </div>
        </div>
        {p.categories.map((c) => (
          <div className="q" key={c}>
            <span className="ql">{c}</span>
            <Stars value={ratings[c] ?? 0} onChange={(v) => setRatings({ ...ratings, [c]: v })} label={c} />
          </div>
        ))}
        <div className="q">
          <label htmlFor="cm">Was war gut, was können wir besser machen?</label>
          <textarea id="cm" maxLength={1000} value={comment} onChange={(e) => setComment(e.target.value)} />
          <p className="hint">Bitte keine Namen oder Kontaktdaten. {comment.length > 800 ? `${1000 - comment.length} Zeichen übrig.` : ""}</p>
        </div>
      </details>

      <div className="hp" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {state === "error" && <p className="msg err" role="alert">{error}</p>}
      <button className="btn full" type="submit" disabled={!overall || state === "sending"}>
        {state === "sending" ? "Wird gesendet …" : "Bewertung absenden"}
      </button>
      <p className="priv">
        Anonym: keine IP-Adresse, keine Uhrzeit, keine Cookies. Ihre Bewertung wird erst nach einigen Stunden und nur gemeinsam
        mit weiteren sichtbar. <a href="/datenschutz#bewertung" target="_blank">Datenschutz</a>
      </p>
    </form>
  );
}

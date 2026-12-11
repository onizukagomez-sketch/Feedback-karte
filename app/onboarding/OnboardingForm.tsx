"use client";

import { useActionState } from "react";
import { createOrganization } from "./actions";

export function OnboardingForm({ industries }: { industries: { key: string; name: string }[] }) {
  const [state, action, pending] = useActionState(createOrganization, undefined);
  return (
    <form action={action}>
      <div className="field"><label htmlFor="name">Firmenname</label><input id="name" name="name" required autoComplete="organization" /></div>
      <div className="field">
        <label htmlFor="industry">Branche</label>
        <select id="industry" name="industry">{industries.map((i) => <option key={i.key} value={i.key}>{i.name}</option>)}</select>
        <p className="hint">Bestimmt die Bewertungskategorien und Trainingstipps.</p>
      </div>
      <div className="field"><label htmlFor="location">Erster Standort</label><input id="location" name="location" placeholder="z. B. Wien" required /></div>
      {state?.error && <p className="msg err" role="alert">{state.error}</p>}
      <button className="btn full" disabled={pending}>Weiter</button>
    </form>
  );
}

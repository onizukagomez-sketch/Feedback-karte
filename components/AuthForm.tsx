"use client";

import { useActionState } from "react";
import type { FormState } from "@/app/(auth)/actions";

type Field = { name: string; label: string; type: string; autoComplete: string };

export function AuthForm({
  action,
  fields,
  submit,
  terms,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  fields: Field[];
  submit: string;
  terms?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  if (state?.ok) return <p className="msg ok" role="status">{state.ok}</p>;
  return (
    <form action={formAction}>
      {fields.map((f) => (
        <div className="field" key={f.name}>
          <label htmlFor={f.name}>{f.label}</label>
          <input id={f.name} name={f.name} type={f.type} autoComplete={f.autoComplete} required />
        </div>
      ))}
      {terms && (
        <p className="small">
          <label><input type="checkbox" name="terms" required /> Ich stimme den <a href="/agb" target="_blank">AGB</a> und dem
          Auftragsverarbeitungsvertrag zu und habe die <a href="/datenschutz" target="_blank">Datenschutzinformation</a> gelesen.</label>
        </p>
      )}
      {state?.error && <p className="msg err" role="alert">{state.error}</p>}
      <button className="btn full" disabled={pending}>{pending ? "Bitte warten …" : submit}</button>
    </form>
  );
}

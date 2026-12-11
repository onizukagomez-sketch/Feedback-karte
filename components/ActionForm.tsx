"use client";

import { useActionState } from "react";

type State = { error?: string; ok?: string } | undefined;

/** Formular mit Rückmeldung (gespeichert / Fehler) für Server-Aktionen. */
export function ActionForm({
  action, children, submit, className, encType,
}: {
  action: (s: State, fd: FormData) => Promise<State>;
  children: React.ReactNode;
  submit: string;
  className?: string;
  encType?: "multipart/form-data";
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className} encType={encType}>
      {children}
      <button className="btn sm" disabled={pending}>{pending ? "Bitte warten …" : submit}</button>
      {state?.error && <p className="msg err" role="alert">{state.error}</p>}
      {state?.ok && <p className="msg ok" role="status">{state.ok}</p>}
    </form>
  );
}

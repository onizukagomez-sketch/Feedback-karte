"use client";

export function PrintButton({ label = "Drucken oder als PDF speichern" }: { label?: string }) {
  return <button type="button" className="btn sec sm noprint" onClick={() => window.print()}>{label}</button>;
}

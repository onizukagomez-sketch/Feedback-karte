export function BrandMark() {
  return (
    <svg viewBox="0 0 30 22" aria-hidden="true">
      <rect x="1" y="1" width="28" height="20" rx="3" fill="none" stroke="var(--brand)" strokeWidth="1.2" />
      <path d="M17 7.5a5.5 5.5 0 0 1 0 7M20.5 5a9 9 0 0 1 0 12" stroke="var(--brand)" strokeWidth="1.8" fill="none" />
    </svg>
  );
}

export function Star() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.6 6 20.9l1.3-6.7-5-4.7 6.8-.8z" />
    </svg>
  );
}

export function NfcIcon({ className = "fi" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 8.5a5 5 0 0 1 0 7M9.5 6a8.5 8.5 0 0 1 0 12M13 3.5a12 12 0 0 1 0 17" />
    </svg>
  );
}

import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="foot band">
      <div className="wrap">
        <span>© {new Date().getFullYear()} Feedback-Karte</span>
        <Link href="/impressum">Impressum</Link>
        <Link href="/datenschutz">Datenschutz</Link>
        <Link href="/agb">AGB</Link>
      </div>
    </footer>
  );
}

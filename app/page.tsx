import Link from "next/link";
import { BrandMark } from "@/components/icons";
import { SiteFooter } from "@/components/SiteFooter";
import { PRODUCT_NAME } from "@/lib/brand";

export default function Home() {
  return (
    <>
      <header className="top">
        <div className="wrap">
          <Link className="brand" href="/"><BrandMark />{PRODUCT_NAME}</Link>
          <nav className="nav" aria-label="Hauptmenü">
            <Link href="/login">Anmelden</Link>
          </nav>
        </div>
      </header>
      <main>
        <section className="hero band">
          <div className="wrap">
            <h1>Ehrliches Kundenfeedback. Gezielte Entwicklung Ihres Teams.</h1>
            <p className="lead">
              Ihre Mitarbeiter halten nach jedem Termin eine Karte ans Handy des Kunden. Der Kunde bewertet in unter 30 Sekunden,
              anonym und ohne App. Sie sehen, wo Ihr Team stark ist und wo Training wirkt.
            </p>
            <p><Link className="btn" href="/registrieren">Zugang anlegen</Link></p>
          </div>
        </section>
        <section className="band">
          <div className="wrap feat">
            <div><h3>Entwicklung statt Kontrolle</h3><p className="muted">Auswertungen zeigen Stärken und Trainingsbedarf. Ergebnisse erst ab 5 Bewertungen, Kommentare nur mit Monat.</p></div>
            <div><h3>Wirklich anonym</h3><p className="muted">Keine IP-Adressen, keine Uhrzeit, kein Login für Kunden. Bewertungen erscheinen erst Stunden später.</p></div>
            <div><h3>Für Ihre Branche gemacht</h3><p className="muted">Fertige Vorlagen für Immobilienmakler und Versicherungsberatung, mit Trainingstipps und Impulsen für das Team-Meeting.</p></div>
            <div><h3>Daten in der EU</h3><p className="muted">Speicherung in Frankfurt, Auftragsverarbeitungsvertrag inklusive, keine Weitergabe an Bewertungsportale.</p></div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}

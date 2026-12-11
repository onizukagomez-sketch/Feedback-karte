# Fidara

Anonymes Kundenfeedback per NFC-Karte. Website: getfidara.com. Mitarbeiter halten nach dem Termin ihre Karte ans Handy des Kunden, der Kunde bewertet in unter 30 Sekunden. Führungskräfte sehen Stärken, Schwächen und Trainingsbedarf. **Entwicklungs-Tool, kein Kontroll-Tool.**

## Was die App kann

| Bereich | Inhalt |
|---|---|
| Bewertung (`/b/<karte>`) | Gesamtnote (Pflicht), optional Anlass, Sterne je Kategorie, Kommentar. Ohne App, ohne Login, ohne Cookies. |
| Übersicht | Kennzahlen, Heatmap Mitarbeiter × Kategorie, schwächste Kategorie markiert, Frühwarnung, Team-Schwerpunkt mit Meeting-Impuls. Filter nach Zeitraum und Anlass. |
| Mitarbeiter | Kategorien, 12-Monats-Verlauf, Kommentare, Trainingsplan mit einem Klick. |
| Lob und Stimmen | Wer in welcher Kategorie überzeugt, positive und kritische Kommentare. |
| Vergleich | Standorte untereinander und mit Branchenschnitt (echter Schnitt ab 10 Firmen, sonst Richtwert). |
| Training | Vorschläge, Pläne, Vorher/Nachher-Vergleich. |
| Bericht | Monatsbericht zum Drucken oder als PDF. |
| Team und Karten | Standorte, Mitarbeiter, Karten mit NFC-Link und QR-Code, Karten sperren. |
| Einstellungen | Firma, Branche, Farbe, Logo, Rechtsgrundlage, Abo (Stripe), weitere Führungskräfte. |

## Datenschutz, eingebaut

- Gespeichert wird **nur der Monat**, keine Uhrzeit, keine IP, kein Gerät, keine Karten-ID.
- Bewertungen werden **zufällig 3 bis 6 Stunden** später sichtbar.
- Ergebnisse und Kommentare erst **ab 5 Bewertungen** je Mitarbeiter, Standort oder Monat. Das erzwingt die Datenbank, nicht die Oberfläche.
- Manager können Bewertungen **nie direkt lesen**, nur über Auswertungsfunktionen.
- Karten nehmen erst Bewertungen an, wenn die Firma die **Betriebsvereinbarung bzw. Einzelzustimmung** bestätigt hat und ein Abo (oder Pilotstatus) hat.
- Strenge Zugriffsregeln (RLS): jede Firma sieht nur ihre eigenen Daten. Geprüft mit `npm run test:db`.
- Bot-Schutz: signierter Formular-Zeitstempel, Honigtopf-Feld, Bremse pro Absender (nur im Arbeitsspeicher) und pro Karte (8/Stunde, 30/Tag).
- Schriften werden selbst ausgeliefert, keine Verbindung zu Google.
- Zahlungsdaten liegen nur bei Stripe.

## Technik

Next.js 16 (TypeScript) · Supabase (Postgres, Login, Speicher) in Frankfurt · Stripe (Abo pro Mitarbeiter + Einrichtung, SEPA und Karte).

```
app/b/[token]        Bewertungsseite für Kunden
app/api/bewertung    nimmt Bewertungen an (Server, mit Missbrauchsschutz)
app/api/stripe       Stripe-Webhook
app/dashboard/...    Manager-Bereich
supabase/migrations  Datenbank, Zugriffsregeln, Branchenvorlagen
supabase/tests       Sicherheitstests der Datenbank
```

## Einrichtung

1. **Supabase**: neues Projekt in Region *Central EU (Frankfurt)*. Migrationen einspielen: `npx supabase link --project-ref <ref>` und `npx supabase db push`.
   Unter *Authentication → URL Configuration* die Website-Adresse als Site URL eintragen, `https://getfidara.com/auth/confirm` als Redirect-URL.
   Unter *Authentication → Emails* in den Vorlagen den Link auf `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=<typ>&next=<ziel>` umstellen (Registrierung: `type=email&next=/onboarding`, Passwort: `type=recovery&next=/passwort-neu`, Einladung: `type=invite&next=/passwort-neu`). Mindestlänge Passwort: 10. Eigenen SMTP-Versand (EU-Anbieter) einrichten.
   AVV (DPA) mit Supabase abschließen.
2. **Stripe**: Konto verifizieren, SEPA-Lastschrift und Karte aktivieren, Kundenportal aktivieren. Dann
   `STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-setup.mjs --url=https://getfidara.com` ausführen und die ausgegebenen Werte übernehmen. Preise stehen in `lib/pricing.ts` (Pakete bis 1/4/10/15 Mitarbeiter: 79/279/629/769 €, jeder weitere 45 €; Einrichtung 199 € bis 10, 399 € darüber).
3. **Hosting** in der EU: Vercel mit Region Frankfurt (`vercel.json`) oder eigener Server (`output: standalone`, z. B. Hetzner). Umgebungsvariablen aus `.env.example` eintragen.
4. **Pilotkunden** (kostenlos, ohne Abo): eigene E-Mail in `PLATFORM_ADMIN_EMAILS` eintragen, mit diesem Konto anmelden und unter `/admin` Firma anlegen und Geschäftsführung einladen, oder eine bestehende Firma zum Pilot machen. Andere Nutzer sehen dort nur „nicht gefunden“.

## Entwicklung

```bash
npm install
npx supabase start          # lokale Datenbank (Docker)
cp .env.example .env.local  # Werte aus "supabase start" eintragen
npm run dev
npm run test:db             # Sicherheitstests der Datenbank (braucht PostgreSQL 15+)
```

Neue Branche: eine Zeile in `supabase/migrations/..._industry_templates.sql` nach dem Muster ergänzen (als neue Migration).

## Vor dem Start offen

- Impressum, AGB, AVV und Datenschutz mit echten Daten füllen und anwaltlich prüfen lassen (Platzhalter sind markiert).
- Domain getfidara.com kaufen (steht dauerhaft auf den NFC-Karten, Links: https://getfidara.com/b/<karte>).

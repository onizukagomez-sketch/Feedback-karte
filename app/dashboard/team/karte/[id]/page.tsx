import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { getManager, logoUrl } from "@/lib/context";
import { publicEnv } from "@/lib/env";
import { BrandMark, NfcIcon } from "@/components/icons";
import { PRODUCT_NAME } from "@/lib/brand";
import { PrintButton } from "@/components/PrintButton";

export const metadata = { title: "Karte" };

export default async function CardPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, org, tpl } = await getManager();
  const { data: card } = await supabase.from("cards").select("id, token, active, employee_id, employees(display_name)").eq("id", id).maybeSingle();
  if (!card) notFound();
  const name = (card.employees as unknown as { display_name: string } | null)?.display_name ?? "";
  const url = `${publicEnv.siteUrl()}/b/${card.token}`;
  const svg = await QRCode.toString(url, { type: "svg", errorCorrectionLevel: "M", margin: 0, color: { dark: "#16181d", light: "#ffffff" } });
  const logo = logoUrl(org.logo_path);

  return (
    <div style={{ maxWidth: 720 }}>
      <p className="small noprint"><Link href="/dashboard/team">← Team und Karten</Link></p>
      <h1>Karte von {name}</h1>
      {!card.active && <p className="warn">Diese Karte ist gesperrt.</p>}
      <p className="muted">Im Vordergrund steht Ihr Logo, unseres nur klein in der Ecke. Dieser Link kommt auf den NFC-Chip. Der QR-Code auf der Rückseite führt zur selben Seite, für Handys ohne NFC.</p>
      <p className="url">{url}</p>
      <div className="cardpair" style={{ marginTop: 20 }}>
        <div className="face front">
          <div className="flogo">{logo ? <img src={logo} alt={org.name} /> : <span>{org.name}</span>}</div>
          <NfcIcon />
          <div className="fwho">
            <div className="fn">{name}</div>
            <div className="ff">{tpl.role_label}</div>
          </div>
          <div className="fmark"><BrandMark />{PRODUCT_NAME}</div>
        </div>
        <div className="face back">
          <div className="qr" dangerouslySetInnerHTML={{ __html: svg }} />
          <div><b>Wie war Ihr Termin?</b><span>Karte ans Handy halten oder QR-Code scannen. Anonym, unter 30 Sekunden.</span></div>
          <div className="fmark"><BrandMark />{PRODUCT_NAME}</div>
        </div>
      </div>
      <p className="noprint" style={{ marginTop: 18 }}><PrintButton label="Druckvorlage drucken" /></p>
    </div>
  );
}

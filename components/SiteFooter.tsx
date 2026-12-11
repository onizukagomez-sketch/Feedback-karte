import Link from "next/link";
import { PRODUCT_NAME } from "@/lib/brand";

export function SiteFooter() {
  return (
    <footer className="foot band">
      <div className="wrap">
        <span>© {new Date().getFullYear()} {PRODUCT_NAME}</span>
        <Link href="/impressum">Impressum</Link>
        <Link href="/datenschutz">Datenschutz</Link>
        <Link href="/agb">AGB</Link>
      </div>
    </footer>
  );
}

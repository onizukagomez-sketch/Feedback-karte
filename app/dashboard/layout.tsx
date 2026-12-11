import Link from "next/link";
import { getManager, logoUrl } from "@/lib/context";
import { BrandMark } from "@/components/icons";
import { NavLinks } from "@/components/NavLinks";
import { signOut } from "@/app/(auth)/actions";

export const metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { org } = await getManager();
  const logo = logoUrl(org.logo_path);
  return (
    <div style={{ ["--brand" as string]: org.brand_color }}>
      <header className="top">
        <div className="wrap">
          <Link className="brand" href="/dashboard">
            {logo ? <img src={logo} alt="" /> : <BrandMark />}
            {org.name}
          </Link>
          <NavLinks />
          <form action={signOut}><button type="submit">Abmelden</button></form>
        </div>
      </header>
      <main className="band"><div className="wrap">{children}</div></main>
    </div>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { issueFormToken } from "@/lib/formtoken";
import { logoUrl } from "@/lib/context";
import { ReviewForm } from "./ReviewForm";
import { BrandMark } from "@/components/icons";
import { PRODUCT_NAME } from "@/lib/brand";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Ihre Bewertung", robots: { index: false, follow: false } };

type Info = {
  org_name: string;
  logo_path: string | null;
  brand_color: string;
  employee_name: string;
  role_label: string;
  categories: string[];
  occasions: string[];
  can_collect: boolean;
};

export default async function ReviewPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-z0-9]{10,32}$/.test(token)) notFound();
  const { data } = await createAdminClient().rpc("card_public_info", { p_token: token });
  const info = (data as Info[] | null)?.[0];
  if (!info) notFound();

  const logo = logoUrl(info.logo_path);
  return (
    <main className="rv" style={{ ["--brand" as string]: info.brand_color }}>
      <div className="head">
        {logo ? <img src={logo} alt={info.org_name} /> : <span>{info.org_name}</span>}
      </div>
      {info.can_collect ? (
        <ReviewForm
          token={token}
          formToken={issueFormToken(token)}
          employeeName={info.employee_name}
          roleLabel={info.role_label}
          orgName={info.org_name}
          categories={info.categories}
          occasions={info.occasions}
        />
      ) : (
        <div className="thanks">
          <h2>Diese Karte ist derzeit nicht aktiv</h2>
          <p className="muted">Vielen Dank für Ihr Interesse. Bewertungen sind über diese Karte im Moment nicht möglich.</p>
        </div>
      )}
      <p className="powered"><BrandMark />{PRODUCT_NAME}</p>
    </main>
  );
}

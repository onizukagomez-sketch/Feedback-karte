export type Organization = {
  id: string;
  name: string;
  industry_key: string;
  logo_path: string | null;
  brand_color: string;
  consent_basis: "betriebsvereinbarung" | "einzelzustimmung" | null;
  consent_confirmed_at: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  subscription_status: string;
  current_period_end: string | null;
  is_pilot: boolean;
};

export type IndustryTemplate = {
  key: string;
  name: string;
  role_label: string;
  categories: string[];
  occasions: string[];
  tips: Record<string, string>;
  impulses: Record<string, [string, string]>;
  guide_values: Record<string, number>;
};

export type Location = { id: string; name: string };
export type Employee = { id: string; display_name: string; location_id: string | null; active: boolean };
export type Card = { id: string; employee_id: string; token: string; active: boolean; created_at: string };

export type Stat = { n: number; overall: number | null; categories: Record<string, number> };
export type EmployeeStat = Stat & { employee_id: string };
export type LocationStat = Stat & { location_id: string | null };
export type MonthStat = Stat & { review_month: string };
export type Comment = {
  employee_id: string;
  review_month: string;
  occasion: string | null;
  overall: number;
  comment: string;
};

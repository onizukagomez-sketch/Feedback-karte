-- Feedback-Karte: Grundschema
-- Mandantenfähig: eine Firma (organization) hat Standorte, Mitarbeiter, Karten und Bewertungen.
-- Grundsätze:
--   * Bewertungen sind anonym: keine IP, keine Uhrzeit, kein Gerät. Gespeichert wird nur der Monat.
--   * Manager lesen Bewertungen nie direkt, nur über Auswertungsfunktionen (ab 5 Bewertungen).
--   * Bewertungen werden erst 3 bis 6 Stunden (zufällig) nach dem Absenden sichtbar.
--   * Karten sind erst aktiv, wenn die Firma die Betriebsvereinbarung oder Einzelzustimmung bestätigt hat.

-- ---------------------------------------------------------------------------
-- Branchenvorlagen
-- ---------------------------------------------------------------------------
create table public.industry_templates (
  key          text primary key check (key ~ '^[a-z_]{2,32}$'),
  name         text not null,
  role_label   text not null,
  categories   text[] not null check (cardinality(categories) between 3 and 8),
  occasions    text[] not null check (cardinality(occasions) between 1 and 6),
  tips         jsonb not null default '{}'::jsonb,   -- Kategorie -> Trainingstipp
  impulses     jsonb not null default '{}'::jsonb,   -- Kategorie -> [Frage, Übung] für das Team-Meeting
  guide_values jsonb not null default '{}'::jsonb,   -- Kategorie -> Richtwert, bis ein echter Branchenschnitt existiert
  sort         int  not null default 0
);

-- ---------------------------------------------------------------------------
-- Firmen (Mandanten)
-- ---------------------------------------------------------------------------
create table public.organizations (
  id                     uuid primary key default gen_random_uuid(),
  name                   text not null check (char_length(name) between 2 and 120),
  industry_key           text not null references public.industry_templates(key),
  logo_path              text,
  brand_color            text not null default '#c9a96e' check (brand_color ~ '^#[0-9a-fA-F]{6}$'),
  -- Rechtsgrundlage für den Einsatz (Österreich: § 96 ArbVG bzw. § 10 AVRAG)
  consent_basis          text check (consent_basis in ('betriebsvereinbarung', 'einzelzustimmung')),
  consent_confirmed_at   timestamptz,
  consent_confirmed_by   uuid references auth.users(id) on delete set null,
  -- Abrechnung (nur der Server mit Secret Key schreibt diese Felder)
  stripe_customer_id     text unique,
  stripe_subscription_id text unique,
  stripe_seat_item_id    text,
  subscription_status    text not null default 'none',
  current_period_end     timestamptz,
  is_pilot               boolean not null default false,
  created_at             timestamptz not null default now()
);

create table public.memberships (
  org_id     uuid not null references public.organizations(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  role       text not null default 'manager' check (role in ('owner', 'manager')),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index memberships_user_idx on public.memberships(user_id);

create table public.locations (
  id         uuid primary key default gen_random_uuid(),
  org_id     uuid not null references public.organizations(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (id, org_id),
  unique (org_id, name)
);

create table public.employees (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.organizations(id) on delete cascade,
  location_id  uuid,
  display_name text not null check (char_length(display_name) between 2 and 80),
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  unique (id, org_id),
  -- Standort muss zur selben Firma gehören
  foreign key (location_id, org_id) references public.locations(id, org_id) on delete set null (location_id)
);
create index employees_org_idx on public.employees(org_id);

create table public.cards (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations(id) on delete cascade,
  employee_id uuid not null,
  token       text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 16)
              check (token ~ '^[a-z0-9]{10,32}$'),
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  foreign key (employee_id, org_id) references public.employees(id, org_id) on delete cascade
);
create index cards_employee_idx on public.cards(employee_id);

-- Bewertungen: bewusst ohne created_at, IP, User-Agent oder Karten-ID.
create table public.reviews (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references public.organizations(id) on delete cascade,
  employee_id   uuid not null,
  location_id   uuid,                          -- Standort zum Zeitpunkt der Bewertung
  occasion      text,
  overall       smallint not null check (overall between 1 and 5),
  ratings       jsonb not null default '{}'::jsonb check (jsonb_typeof(ratings) = 'object'),
  comment       text check (char_length(comment) <= 1000),
  review_month  date not null check (extract(day from review_month) = 1),
  visible_after timestamptz not null,
  foreign key (employee_id, org_id) references public.employees(id, org_id) on delete cascade
);
create index reviews_org_month_idx on public.reviews(org_id, review_month);
create index reviews_employee_idx on public.reviews(employee_id);

-- Zähler für die Missbrauchsbremse pro Karte (keine personenbezogenen Daten)
create table public.card_rate (
  card_id      uuid not null references public.cards(id) on delete cascade,
  window_start timestamptz not null,
  hits         int not null default 0,
  primary key (card_id, window_start)
);

-- Trainingspläne pro Mitarbeiter
create table public.training_plans (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations(id) on delete cascade,
  employee_id uuid not null,
  category    text not null check (char_length(category) between 1 and 80),
  started_on  date not null default current_date,
  note        text check (char_length(note) <= 2000),
  done        boolean not null default false,
  created_at  timestamptz not null default now(),
  foreign key (employee_id, org_id) references public.employees(id, org_id) on delete cascade
);
create index training_plans_org_idx on public.training_plans(org_id);

-- ---------------------------------------------------------------------------
-- Hilfsfunktionen für Zugriffsregeln
-- ---------------------------------------------------------------------------
create or replace function public.is_org_member(p_org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m
    where m.org_id = p_org and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_org_owner(p_org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.memberships m
    where m.org_id = p_org and m.user_id = (select auth.uid()) and m.role = 'owner'
  );
$$;

-- Ist die Firma berechtigt, Bewertungen zu sammeln?
create or replace function public.org_can_collect(p_org uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.organizations o
    where o.id = p_org
      and o.consent_confirmed_at is not null
      and (o.is_pilot or o.subscription_status in ('active', 'trialing', 'past_due'))
  );
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.industry_templates enable row level security;
alter table public.organizations      enable row level security;
alter table public.memberships        enable row level security;
alter table public.locations          enable row level security;
alter table public.employees          enable row level security;
alter table public.cards              enable row level security;
alter table public.reviews            enable row level security;
alter table public.card_rate          enable row level security;
alter table public.training_plans     enable row level security;

-- Grundrechte: anonyme Besucher dürfen nichts direkt. Alles Öffentliche läuft über den Server.
revoke all on all tables in schema public from anon, authenticated;

grant select on public.industry_templates to authenticated;
create policy templates_read on public.industry_templates for select to authenticated using (true);

grant select on public.organizations to authenticated;
grant update (name, industry_key, logo_path, brand_color) on public.organizations to authenticated;
create policy org_read on public.organizations for select to authenticated
  using ((select public.is_org_member(id)));
create policy org_update on public.organizations for update to authenticated
  using ((select public.is_org_owner(id))) with check ((select public.is_org_owner(id)));

grant select on public.memberships to authenticated;
create policy members_read on public.memberships for select to authenticated
  using ((select public.is_org_member(org_id)));

grant select, insert, update, delete on public.locations to authenticated;
create policy loc_all on public.locations for all to authenticated
  using ((select public.is_org_member(org_id))) with check ((select public.is_org_member(org_id)));

grant select, insert, delete on public.employees to authenticated;
grant update (location_id, display_name, active) on public.employees to authenticated;
create policy emp_all on public.employees for all to authenticated
  using ((select public.is_org_member(org_id))) with check ((select public.is_org_member(org_id)));

grant select, insert, delete on public.cards to authenticated;
grant update (active) on public.cards to authenticated;
create policy card_all on public.cards for all to authenticated
  using ((select public.is_org_member(org_id))) with check ((select public.is_org_member(org_id)));

grant select, insert, update, delete on public.training_plans to authenticated;
create policy plan_all on public.training_plans for all to authenticated
  using ((select public.is_org_member(org_id))) with check ((select public.is_org_member(org_id)));

-- reviews und card_rate: absichtlich KEINE Policy für anon/authenticated.


-- ---------------------------------------------------------------------------
-- Firma anlegen (Registrierung)
-- ---------------------------------------------------------------------------
create or replace function public.create_organization(p_name text, p_industry text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_org uuid;
begin
  if v_uid is null then raise exception 'not_authenticated'; end if;
  if (select count(*) from public.memberships where user_id = v_uid and role = 'owner') >= 3 then
    raise exception 'too_many_organizations';
  end if;
  insert into public.organizations(name, industry_key) values (trim(p_name), p_industry)
  returning id into v_org;
  insert into public.memberships(org_id, user_id, role) values (v_org, v_uid, 'owner');
  return v_org;
end $$;

-- Rechtsgrundlage bestätigen (nur Inhaber)
create or replace function public.confirm_consent(p_org uuid, p_basis text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_org_owner(p_org) then raise exception 'forbidden'; end if;
  if p_basis not in ('betriebsvereinbarung', 'einzelzustimmung') then raise exception 'invalid_basis'; end if;
  update public.organizations
     set consent_basis = p_basis, consent_confirmed_at = now(), consent_confirmed_by = auth.uid()
   where id = p_org;
end $$;

-- ---------------------------------------------------------------------------
-- Öffentliche Kartenseite (nur Server mit Secret Key)
-- ---------------------------------------------------------------------------
create or replace function public.card_public_info(p_token text)
returns table (
  org_name text, logo_path text, brand_color text, employee_name text,
  role_label text, categories text[], occasions text[], can_collect boolean
) language sql stable security definer set search_path = '' as $$
  select o.name, o.logo_path, o.brand_color, e.display_name,
         t.role_label, t.categories, t.occasions,
         (c.active and e.active and public.org_can_collect(o.id))
    from public.cards c
    join public.employees e on e.id = c.employee_id
    join public.organizations o on o.id = c.org_id
    join public.industry_templates t on t.key = o.industry_key
   where c.token = p_token;
$$;

-- Bewertung absenden (nur Server mit Secret Key, nach eigener Prüfung und IP-Bremse im Speicher)
create or replace function public.submit_review(
  p_token text, p_overall int, p_ratings jsonb, p_comment text, p_occasion text
) returns text language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_card     public.cards%rowtype;
  v_emp      public.employees%rowtype;
  v_cats     text[];
  v_occs     text[];
  v_key      text;
  v_val      jsonb;
  v_hour     int;
  v_day      int;
  v_window   timestamptz := date_trunc('hour', now());
  v_comment  text := nullif(trim(p_comment), '');
begin
  select * into v_card from public.cards where token = p_token;
  if not found or not v_card.active then return 'card_inactive'; end if;
  select * into v_emp from public.employees where id = v_card.employee_id;
  if not v_emp.active or not public.org_can_collect(v_card.org_id) then return 'card_inactive'; end if;

  if p_overall is null or p_overall < 1 or p_overall > 5 then return 'invalid'; end if;
  if v_comment is not null and char_length(v_comment) > 1000 then return 'invalid'; end if;

  select t.categories, t.occasions into v_cats, v_occs
    from public.organizations o join public.industry_templates t on t.key = o.industry_key
   where o.id = v_card.org_id;

  if p_occasion is not null and not (p_occasion = any(v_occs)) then return 'invalid'; end if;
  if p_ratings is null or jsonb_typeof(p_ratings) <> 'object' then return 'invalid'; end if;
  for v_key, v_val in select key, value from jsonb_each(p_ratings) loop
    if not (v_key = any(v_cats)) or jsonb_typeof(v_val) <> 'number'
       or (v_val::text)::numeric not in (1, 2, 3, 4, 5) then
      return 'invalid';
    end if;
  end loop;

  -- Missbrauchsbremse pro Karte: höchstens 8 pro Stunde und 30 pro Tag
  insert into public.card_rate(card_id, window_start, hits) values (v_card.id, v_window, 1)
  on conflict (card_id, window_start) do update set hits = public.card_rate.hits + 1
  returning hits into v_hour;
  select coalesce(sum(hits), 0) into v_day from public.card_rate
   where card_id = v_card.id and window_start > now() - interval '24 hours';
  if v_hour > 8 or v_day > 30 then return 'rate_limited'; end if;
  delete from public.card_rate where window_start < now() - interval '2 days';

  insert into public.reviews(org_id, employee_id, location_id, occasion, overall, ratings, comment,
                             review_month, visible_after)
  values (v_card.org_id, v_emp.id, v_emp.location_id, p_occasion, p_overall, p_ratings, v_comment,
          date_trunc('month', now() at time zone 'Europe/Vienna')::date,
          now() + interval '3 hours' + random() * interval '3 hours');
  return 'ok';
end $$;

-- ---------------------------------------------------------------------------
-- Auswertungen für Manager. Mindestens 5 Bewertungen, sonst keine Werte.
-- ---------------------------------------------------------------------------
create or replace function public.min_reviews() returns int language sql immutable as $$ select 5 $$;

-- Pro Mitarbeiter: Anzahl, Gesamtnote, Durchschnitt je Kategorie
create or replace function public.stats_by_employee(
  p_org uuid, p_from date, p_to date, p_occasion text default null
) returns table (
  employee_id uuid, n int, overall numeric, categories jsonb
) language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not public.is_org_member(p_org) then raise exception 'forbidden'; end if;
  return query
  with r as (
    select * from public.reviews
     where org_id = p_org and visible_after <= now()
       and review_month between p_from and p_to
       and (p_occasion is null or occasion = p_occasion)
  ), base as (
    select r.employee_id, count(*)::int as n, avg(r.overall) as overall from r group by r.employee_id
  ), cat as (
    select r.employee_id, j.key, avg((j.value::text)::numeric) as v
      from r, jsonb_each(r.ratings) j group by r.employee_id, j.key
  )
  select b.employee_id, b.n,
         case when b.n >= public.min_reviews() then round(b.overall, 2) end,
         case when b.n >= public.min_reviews()
              then coalesce((select jsonb_object_agg(c.key, round(c.v, 2)) from cat c
                              where c.employee_id = b.employee_id), '{}'::jsonb)
              else '{}'::jsonb end
    from base b;
end $$;

-- Firma gesamt im Zeitraum
create or replace function public.stats_total(
  p_org uuid, p_from date, p_to date, p_occasion text default null
) returns table (n int, overall numeric, categories jsonb)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not public.is_org_member(p_org) then raise exception 'forbidden'; end if;
  return query
  with r as (
    select * from public.reviews x
     where x.org_id = p_org and x.visible_after <= now() and x.review_month between p_from and p_to
       and (p_occasion is null or x.occasion = p_occasion)
  ), cat as (
    select j.key, avg((j.value::text)::numeric) as v from r, jsonb_each(r.ratings) j group by j.key
  ), base as (
    select count(*)::int as n, avg(r.overall) as overall from r
  )
  select b.n,
         case when b.n >= public.min_reviews() then round(b.overall, 2) end,
         case when b.n >= public.min_reviews()
              then coalesce((select jsonb_object_agg(cat.key, round(cat.v, 2)) from cat), '{}'::jsonb)
              else '{}'::jsonb end
    from base b;
end $$;

-- Pro Standort (über Standort zum Zeitpunkt der Bewertung)
create or replace function public.stats_by_location(
  p_org uuid, p_from date, p_to date
) returns table (location_id uuid, n int, overall numeric, categories jsonb)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not public.is_org_member(p_org) then raise exception 'forbidden'; end if;
  return query
  with r as (
    select * from public.reviews
     where org_id = p_org and visible_after <= now() and review_month between p_from and p_to
  ), base as (
    select r.location_id, count(*)::int as n, avg(r.overall) as overall from r group by r.location_id
  ), cat as (
    select r.location_id, j.key, avg((j.value::text)::numeric) as v
      from r, jsonb_each(r.ratings) j group by r.location_id, j.key
  )
  select b.location_id, b.n,
         case when b.n >= public.min_reviews() then round(b.overall, 2) end,
         case when b.n >= public.min_reviews()
              then coalesce((select jsonb_object_agg(c.key, round(c.v, 2)) from cat c
                              where c.location_id is not distinct from b.location_id), '{}'::jsonb)
              else '{}'::jsonb end
    from base b;
end $$;

-- Verlauf pro Monat (Firma gesamt oder ein Mitarbeiter)
create or replace function public.stats_by_month(
  p_org uuid, p_from date, p_to date, p_employee uuid default null
) returns table (review_month date, n int, overall numeric, categories jsonb)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not public.is_org_member(p_org) then raise exception 'forbidden'; end if;
  return query
  with r as (
    select * from public.reviews x
     where x.org_id = p_org and x.visible_after <= now() and x.review_month between p_from and p_to
       and (p_employee is null or x.employee_id = p_employee)
  ), base as (
    select r.review_month, count(*)::int as n, avg(r.overall) as overall from r group by r.review_month
  ), cat as (
    select r.review_month, j.key, avg((j.value::text)::numeric) as v
      from r, jsonb_each(r.ratings) j group by r.review_month, j.key
  )
  select b.review_month, b.n,
         case when b.n >= public.min_reviews() then round(b.overall, 2) end,
         case when b.n >= public.min_reviews()
              then coalesce((select jsonb_object_agg(c.key, round(c.v, 2)) from cat c
                              where c.review_month = b.review_month), '{}'::jsonb)
              else '{}'::jsonb end
    from base b order by b.review_month;
end $$;

-- Freitexte: nur Monat und Anlass, nur für Mitarbeiter mit mind. 5 Bewertungen im Zeitraum.
-- Sortierung nach Zufallsschlüssel innerhalb des Monats, damit keine Reihenfolge verrät, wann etwas kam.
create or replace function public.comments(
  p_org uuid, p_from date, p_to date, p_employee uuid default null,
  p_min_overall int default 1, p_max_overall int default 5
) returns table (employee_id uuid, review_month date, occasion text, overall smallint, comment text)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not public.is_org_member(p_org) then raise exception 'forbidden'; end if;
  return query
  with r as (
    select * from public.reviews x
     where x.org_id = p_org and x.visible_after <= now() and x.review_month between p_from and p_to
  ), ok as (
    select r.employee_id from r group by r.employee_id having count(*) >= public.min_reviews()
  )
  select r.employee_id, r.review_month, r.occasion, r.overall, r.comment
    from r join ok on ok.employee_id = r.employee_id
   where r.comment is not null
     and (p_employee is null or r.employee_id = p_employee)
     and r.overall between p_min_overall and p_max_overall
   order by r.review_month desc, md5(r.id::text);
end $$;

-- Branchenschnitt: nur wenn mindestens 10 Firmen der Branche genug Bewertungen haben.
create or replace function public.industry_benchmark(p_industry text)
returns table (firms int, categories jsonb, overall numeric)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if auth.uid() is null then raise exception 'forbidden'; end if;
  return query
  with r as (
    select x.* from public.reviews x join public.organizations o on o.id = x.org_id
     where o.industry_key = p_industry and x.visible_after <= now()
       and x.review_month >= (date_trunc('month', now()) - interval '12 months')::date
  ), firms as (
    select r.org_id from r group by r.org_id having count(*) >= 20
  ), rr as (
    select r.* from r join firms using (org_id)
  ), cat as (
    select j.key, avg((j.value::text)::numeric) as v from rr, jsonb_each(rr.ratings) j group by j.key
  )
  select (select count(*)::int from firms),
         case when (select count(*) from firms) >= 10
              then (select jsonb_object_agg(cat.key, round(cat.v, 2)) from cat) end,
         case when (select count(*) from firms) >= 10
              then (select round(avg(rr.overall), 2) from rr) end;
end $$;

-- Anzahl aktiver Mitarbeiter (für die Abrechnung pro Mitarbeiter)
create or replace function public.active_seat_count(p_org uuid)
returns int language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.employees where org_id = p_org and active;
$$;

-- Der Server (service_role) braucht vollen Zugriff für Stripe-Webhooks und Einladungen.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;

-- ---------------------------------------------------------------------------
-- Ausführungsrechte: zuerst allen entziehen (Supabase vergibt sie sonst automatisch), dann gezielt erlauben.
-- ---------------------------------------------------------------------------
revoke execute on all functions in schema public from public, anon, authenticated, service_role;
grant execute on function public.is_org_member(uuid) to authenticated;
grant execute on function public.is_org_owner(uuid) to authenticated;
grant execute on function public.create_organization(text, text) to authenticated;
grant execute on function public.confirm_consent(uuid, text) to authenticated;
grant execute on function public.card_public_info(text) to service_role;
grant execute on function public.submit_review(text, int, jsonb, text, text) to service_role;
grant execute on function public.min_reviews() to authenticated;
grant execute on function public.stats_by_employee(uuid, date, date, text) to authenticated;
grant execute on function public.stats_total(uuid, date, date, text) to authenticated;
grant execute on function public.stats_by_location(uuid, date, date) to authenticated;
grant execute on function public.stats_by_month(uuid, date, date, uuid) to authenticated;
grant execute on function public.comments(uuid, date, date, uuid, int, int) to authenticated;
grant execute on function public.industry_benchmark(text) to authenticated;
grant execute on function public.active_seat_count(uuid) to service_role;

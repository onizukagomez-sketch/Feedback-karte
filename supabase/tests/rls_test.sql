-- Sicherheits- und Funktionstests. Bricht beim ersten Fehler ab.
create schema test;
grant usage on schema test to public;
create function test.expect_error(p_sql text, p_label text) returns void language plpgsql as $$
begin
  begin execute p_sql; exception when others then raise notice 'OK (erwarteter Fehler): %', p_label; return; end;
  raise exception 'FEHLER: % hätte scheitern müssen', p_label;
end $$;
create function test.ok(p_cond boolean, p_label text) returns void language plpgsql as $$
begin
  if p_cond is distinct from true then raise exception 'FEHLER: %', p_label; end if;
  raise notice 'OK: %', p_label;
end $$;
grant execute on all functions in schema test to public;

insert into auth.users values ('00000000-0000-0000-0000-00000000000a', 'a@x'), ('00000000-0000-0000-0000-00000000000b', 'b@x');
create table test.ids (k text primary key, v uuid);
grant all on test.ids to public;

-- Firma A durch Nutzer A
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
insert into test.ids values ('orgA', public.create_organization('Muster Immobilien GmbH', 'immobilien'));
with x as (insert into public.locations(org_id, name) select v, 'Wien' from test.ids where k = 'orgA' returning id)
insert into test.ids select 'locA', id from x;
with x as (insert into public.employees(org_id, location_id, display_name)
  select o.v, l.v, 'Lena Huber' from test.ids o, test.ids l where o.k = 'orgA' and l.k = 'locA' returning id)
insert into test.ids select 'empA', id from x;
insert into public.cards(org_id, employee_id, token)
  select o.v, e.v, 'tokentesta1' from test.ids o, test.ids e where o.k = 'orgA' and e.k = 'empA';
select test.ok((select count(*) = 1 from public.organizations), 'A sieht nur die eigene Firma');
update public.organizations set brand_color = '#112233';
select test.ok((select brand_color = '#112233' from public.organizations), 'A darf Markenfarbe ändern');
select test.expect_error($$update public.organizations set subscription_status = 'active'$$, 'A darf Abo-Status nicht ändern');
select test.expect_error($$update public.organizations set is_pilot = true$$, 'A darf Pilot-Status nicht ändern');
select test.expect_error($$select * from public.reviews$$, 'A darf Bewertungen nicht direkt lesen');
select test.expect_error($$select public.submit_review('tokentesta1', 5, '{}', null, null)$$, 'A darf nicht selbst bewerten');
select test.expect_error($$select * from public.card_public_info('tokentesta1')$$, 'Kartendaten nur über Server');

-- Firma B durch Nutzer B, kein Zugriff auf A
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000b', false);
insert into test.ids values ('orgB', public.create_organization('Andere Versicherung', 'versicherung'));
select test.ok((select count(*) = 0 from public.employees), 'B sieht keine Mitarbeiter von A');
select test.ok((select count(*) = 0 from public.cards), 'B sieht keine Karten von A');
select test.expect_error($$insert into public.employees(org_id, display_name) select v, 'Fremd' from test.ids where k = 'orgA'$$, 'B kann bei A keine Mitarbeiter anlegen');
select test.expect_error($$select * from public.stats_by_employee((select v from test.ids where k = 'orgA'), '2000-01-01', '2100-01-01')$$, 'B kann Auswertung von A nicht abrufen');
select test.expect_error($$select public.confirm_consent((select v from test.ids where k = 'orgA'), 'betriebsvereinbarung')$$, 'B kann Zustimmung für A nicht bestätigen');
-- Mitarbeiter von B darf nicht mit Standort von A verknüpft werden
select test.expect_error($$insert into public.employees(org_id, location_id, display_name)
  select b.v, l.v, 'Quer' from test.ids b, test.ids l where b.k = 'orgB' and l.k = 'locA'$$, 'Standort einer fremden Firma');
update public.organizations set brand_color = '#000000' where id = (select v from test.ids where k = 'orgA');
reset role;
select test.ok((select brand_color = '#112233' from public.organizations where id = (select v from test.ids where k = 'orgA')), 'B konnte Farbe von A nicht ändern');

-- Anonym: gar nichts
set role anon;
select set_config('request.jwt.claim.sub', '', false);
select test.expect_error($$select * from public.organizations$$, 'anon liest keine Firmen');
select test.expect_error($$select public.submit_review('tokentesta1', 5, '{}', null, null)$$, 'anon kann nicht direkt bewerten');
select test.expect_error($$select public.create_organization('X', 'immobilien')$$, 'anon kann keine Firma anlegen');
reset role;

-- Server: Bewertungen absenden
set role service_role;
select test.ok((select can_collect = false from public.card_public_info('tokentesta1')), 'Karte inaktiv ohne Zustimmung und Abo');
select test.ok(public.submit_review('tokentesta1', 5, '{}', null, null) = 'card_inactive', 'Absenden ohne Zustimmung abgelehnt');
reset role;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
set role authenticated;
select public.confirm_consent((select v from test.ids where k = 'orgA'), 'betriebsvereinbarung');
reset role;
update public.organizations set is_pilot = true where id = (select v from test.ids where k = 'orgA');
set role service_role;
select test.ok((select can_collect from public.card_public_info('tokentesta1')), 'Karte aktiv nach Zustimmung (Pilot)');
select test.ok(public.submit_review('tokentesta1', 4, '{"Freundlichkeit": 5, "Erreichbarkeit": 2}', ' Sehr gut ', 'Besichtigung') = 'ok', 'Gültige Bewertung');
select test.ok(public.submit_review('tokentesta1', 4, '{"Erfunden": 5}', null, null) = 'invalid', 'Unbekannte Kategorie abgelehnt');
select test.ok(public.submit_review('tokentesta1', 4, '{"Freundlichkeit": 7}', null, null) = 'invalid', 'Wert außerhalb 1-5 abgelehnt');
select test.ok(public.submit_review('tokentesta1', 4, '{"Freundlichkeit": 4.5}', null, null) = 'invalid', 'Kommazahl abgelehnt');
select test.ok(public.submit_review('tokentesta1', 6, '{}', null, null) = 'invalid', 'Gesamtnote 6 abgelehnt');
select test.ok(public.submit_review('tokentesta1', 4, '{}', null, 'Schadensfall') = 'invalid', 'Anlass einer anderen Branche abgelehnt');
select test.ok(public.submit_review('falsch', 4, '{}', null, null) = 'card_inactive', 'Unbekannte Karte abgelehnt');
reset role;
select test.ok((select comment = 'Sehr gut' and extract(day from review_month) = 1
                  and visible_after between now() + interval '3 hours' and now() + interval '6 hours'
                from public.reviews), 'Gespeichert nur mit Monat, sichtbar nach 3 bis 6 Stunden');
select test.ok(not exists (select 1 from information_schema.columns where table_name = 'reviews'
                and column_name in ('created_at', 'ip', 'user_agent', 'card_id')), 'Keine Zeit, IP oder Karten-ID gespeichert');

-- Missbrauchsbremse: 8 pro Stunde
set role service_role;
do $$ declare i int; r text; begin
  for i in 1..7 loop r := public.submit_review('tokentesta1', 3, '{}', null, null); end loop;
  if r <> 'ok' then raise exception 'FEHLER: 8. Bewertung sollte durchgehen (%)', r; end if;
  if public.submit_review('tokentesta1', 3, '{}', null, null) <> 'rate_limited' then
    raise exception 'FEHLER: 9. Bewertung pro Stunde hätte gebremst werden müssen'; end if;
  raise notice 'OK: Missbrauchsbremse pro Karte';
end $$;
reset role;

-- Auswertung: noch nichts sichtbar (Verzögerung)
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000000a', false);
set role authenticated;
select test.ok((select count(*) = 0 from public.stats_by_employee((select v from test.ids where k = 'orgA'), '2000-01-01', '2100-01-01')), 'Frische Bewertungen noch unsichtbar');
reset role;
-- 4 sichtbar machen: unter der Mindestanzahl
update public.reviews set visible_after = now() - interval '1 minute'
 where id in (select id from public.reviews order by comment nulls last limit 4);
set role authenticated;
select test.ok((select n = 4 and overall is null and categories = '{}'::jsonb
                from public.stats_by_employee((select v from test.ids where k = 'orgA'), '2000-01-01', '2100-01-01')), 'Unter 5 Bewertungen keine Werte');
select test.ok((select count(*) = 0 from public.comments((select v from test.ids where k = 'orgA'), '2000-01-01', '2100-01-01')), 'Unter 5 Bewertungen keine Kommentare');
reset role;
update public.reviews set visible_after = now() - interval '1 minute';
set role authenticated;
select test.ok((select n = 8 and overall is not null and categories ? 'Freundlichkeit'
                from public.stats_by_employee((select v from test.ids where k = 'orgA'), '2000-01-01', '2100-01-01')), 'Ab 5 Bewertungen Werte sichtbar');
select test.ok((select count(*) = 1 from public.comments((select v from test.ids where k = 'orgA'), '2000-01-01', '2100-01-01')), 'Kommentar sichtbar');
select test.ok((select count(*) = 1 and min(n) = 8 from public.stats_by_location((select v from test.ids where k = 'orgA'), '2000-01-01', '2100-01-01')), 'Standort-Auswertung');
select test.ok((select n = 8 and overall is not null from public.stats_total((select v from test.ids where k = 'orgA'), '2000-01-01', '2100-01-01')), 'Firma gesamt');
select test.ok((select count(*) = 1 from public.stats_by_month((select v from test.ids where k = 'orgA'), '2000-01-01', '2100-01-01')), 'Monatsverlauf');
select test.ok((select firms = 0 and categories is null from public.industry_benchmark('immobilien')), 'Kein Branchenschnitt unter 10 Firmen');
reset role;

-- Logos: nur in den Ordner der eigenen Firma
set role authenticated;
select test.expect_error($$insert into storage.objects(bucket_id, name) select 'logos', v || '/logo.png' from test.ids where k = 'orgB'$$, 'Logo in fremden Firmenordner');
insert into storage.objects(bucket_id, name) select 'logos', v || '/logo.png' from test.ids where k = 'orgA';
reset role;
select 'Alle Tests bestanden' as ergebnis;

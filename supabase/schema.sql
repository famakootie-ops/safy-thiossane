-- SAFY THIOSSANE : base de données (à exécuter une fois dans Supabase > SQL Editor)

-- Personnes autorisées (propriétaire et gérante)
create table if not exists public.membres (
  email text primary key,
  role  text not null default 'gerante' check (role in ('proprio','gerante'))
);
alter table public.membres enable row level security;

create or replace function public.est_membre() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.membres m where lower(m.email) = lower(auth.jwt() ->> 'email'));
$$;

create policy "membres : lecture de sa ligne" on public.membres for select to authenticated
  using (lower(email) = lower(auth.jwt() ->> 'email'));

-- Données de l'atelier (un seul document)
create table if not exists public.etat (
  id         int primary key default 1 check (id = 1),
  data       jsonb not null,
  version    int not null default 1,
  updated_at timestamptz not null default now(),
  updated_by text
);
alter table public.etat enable row level security;
create policy "etat : lecture membres" on public.etat for select to authenticated using (public.est_membre());

-- Copies de sécurité automatiques (au plus une toutes les 6 heures, gardées 60 jours)
create table if not exists public.etat_historique (
  id         bigint generated always as identity primary key,
  data       jsonb not null,
  version    int not null,
  saved_at   timestamptz not null default now(),
  saved_by   text
);
alter table public.etat_historique enable row level security;
create policy "historique : lecture membres" on public.etat_historique for select to authenticated using (public.est_membre());

-- Enregistrement avec contrôle de version (évite d'écraser la saisie de l'autre utilisatrice)
create or replace function public.sauver_etat(p_data jsonb, p_version int) returns int
language plpgsql security definer set search_path = public as $$
declare v int; old public.etat%rowtype;
begin
  if not public.est_membre() then raise exception 'acces refuse'; end if;
  select * into old from public.etat where id = 1 for update;
  if not found then
    insert into public.etat(id, data, version, updated_by) values (1, p_data, 1, auth.jwt() ->> 'email');
    return 1;
  end if;
  if old.version <> p_version then return -1; end if;
  if not exists (select 1 from public.etat_historique where saved_at > now() - interval '6 hours') then
    insert into public.etat_historique(data, version, saved_by) values (old.data, old.version, old.updated_by);
    delete from public.etat_historique where saved_at < now() - interval '60 days';
  end if;
  update public.etat set data = p_data, version = old.version + 1, updated_at = now(), updated_by = auth.jwt() ->> 'email'
    where id = 1 returning version into v;
  return v;
end $$;

revoke all on function public.sauver_etat(jsonb, int) from public, anon;
grant execute on function public.sauver_etat(jsonb, int) to authenticated;
revoke all on function public.est_membre() from public, anon;
grant execute on function public.est_membre() to authenticated;

-- Accès API (le projet n'ouvre pas les nouvelles tables automatiquement)
grant usage on schema public to authenticated;
grant select on public.etat, public.etat_historique, public.membres to authenticated;

-- À COMPLÉTER : e-mails de la propriétaire et de la gérante
-- insert into public.membres(email, role) values ('proprietaire@exemple.com','proprio'), ('gerante@exemple.com','gerante');

-- Mot de passe provisoire : changement obligatoire à la première connexion
alter table public.membres add column if not exists doit_changer boolean not null default true;
create or replace function public.mdp_change() returns void
language sql security definer set search_path = public as $$
  update public.membres set doit_changer = false where lower(email) = lower(auth.jwt() ->> 'email');
$$;
revoke all on function public.mdp_change() from public, anon;
grant execute on function public.mdp_change() to authenticated;

-- Rôles : admin (Fama, vue complète), proprio (factures et suivi, sans comptabilité ni réglages), gerante
alter table public.membres drop constraint if exists membres_role_check;
alter table public.membres add constraint membres_role_check check (role in ('admin','proprio','gerante'));

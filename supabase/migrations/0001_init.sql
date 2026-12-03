-- Les Notes d'Émeraude — schéma initial.
-- À exécuter dans Supabase (SQL Editor) ou via `supabase db push`.
--
-- Principe de sécurité : le site lit et écrit depuis le serveur avec la clé
-- service-role, après avoir vérifié la session et la propriété des données.
-- Le RLS est activé partout ; les seules politiques ouvertes sont des lectures
-- « chacun voit sa famille », en défense supplémentaire.

create extension if not exists pgcrypto;

-- ------------------------------------------------------------------ profils
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role text not null default 'famille' check (role in ('famille', 'admin')),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id) values (new.id) on conflict do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------- familles
create table public.families (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  email text not null,
  prenom text,
  nom text,
  telephone text,
  adresse text,
  code_postal text,
  ville text,
  commune text,
  zone text check (zone in ('A', 'B', 'C', 'D')),
  -- Le bureau a validé le justificatif de domicile : exigé avant de valider une
  -- inscription au tarif d'une commune partenaire.
  domicile_valide boolean not null default false,
  parent2_nom text,
  parent2_telephone text,
  parent2_email text,
  quotient_familial integer,
  -- Le bureau a vu le courrier de la CAF : la réduction ne s'applique qu'ensuite.
  quotient_valide boolean not null default false,
  -- null = la famille n'a pas encore répondu (réponse obligatoire).
  allocation_rentree boolean,
  -- La famille remettra un Pass Culture de sa commune.
  pass_culture boolean not null default false,
  droit_image boolean not null default false,
  reglement_accepte_at timestamptz,
  stripe_customer_id text,
  stripe_payment_method_id text,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------- élèves
create table public.members (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  prenom text not null,
  nom text not null,
  date_naissance date not null,
  classe text,
  created_at timestamptz not null default now()
);
create index members_family_idx on public.members (family_id);

-- ------------------------------------------------------------- inscriptions
create table public.enrollments (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  member_id uuid not null references public.members (id) on delete cascade,
  saison text not null,
  activite text not null,
  instrument text,
  site text,
  voeu_2 text,
  voeu_3 text,
  nouvel_eleve boolean not null default true,
  commentaire text,
  statut text not null default 'en_attente'
    check (statut in ('en_attente', 'validee', 'liste_attente', 'refusee', 'annulee')),
  prix_force_cents integer check (prix_force_cents is null or prix_force_cents >= 0),
  professeur text,
  note_admin text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
create index enrollments_family_idx on public.enrollments (family_id, saison);
create index enrollments_statut_idx on public.enrollments (statut);

-- ----------------------------------------------- dossier (compte de saison)
-- Un dossier par famille et par saison : le montant dû, calculé à partir des
-- inscriptions validées, l'adhésion et la réduction accordée par le bureau.
create table public.dossiers (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  saison text not null,
  lignes jsonb not null default '[]',
  adhesion_cents integer not null default 0,
  reduction_cents integer not null default 0 check (reduction_cents >= 0),
  reduction_motif text,
  total_cents integer not null default 0,
  plan text check (plan in ('1x', '4x')),
  updated_at timestamptz not null default now(),
  unique (family_id, saison)
);

create table public.installments (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references public.dossiers (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  libelle text not null,
  due_date date not null,
  amount_cents integer not null check (amount_cents >= 0),
  statut text not null default 'a_payer' check (statut in ('a_payer', 'payee', 'annulee')),
  paid_at timestamptz,
  tentatives integer not null default 0,
  derniere_erreur text,
  created_at timestamptz not null default now()
);
create index installments_due_idx on public.installments (statut, due_date);
create index installments_dossier_idx on public.installments (dossier_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  dossier_id uuid not null references public.dossiers (id) on delete cascade,
  family_id uuid not null references public.families (id) on delete cascade,
  installment_id uuid references public.installments (id) on delete set null,
  amount_cents integer not null check (amount_cents > 0),
  methode text not null check (methode in
    ('carte', 'cheque', 'especes', 'pass_culture', 'pass_jeunes', 'cheques_vacances', 'virement', 'autre')),
  stripe_payment_intent_id text unique,
  note text,
  recorded_by uuid references auth.users (id) on delete set null,
  received_at timestamptz not null default now()
);
create index payments_dossier_idx on public.payments (dossier_id);

-- ------------------------------------------------------------------ e-mails
create table public.email_log (
  id uuid primary key default gen_random_uuid(),
  family_id uuid references public.families (id) on delete set null,
  to_email text not null,
  subject text not null,
  kind text not null,
  -- Clé d'unicité des relances : une même relance ne part jamais deux fois.
  dedupe_key text unique,
  provider text,
  statut text not null,
  erreur text,
  created_at timestamptz not null default now()
);
create index email_log_created_idx on public.email_log (created_at desc);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  nom text not null,
  email text not null,
  telephone text,
  message text not null,
  traite boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.families enable row level security;
alter table public.members enable row level security;
alter table public.enrollments enable row level security;
alter table public.dossiers enable row level security;
alter table public.installments enable row level security;
alter table public.payments enable row level security;
alter table public.email_log enable row level security;
alter table public.contact_messages enable row level security;

create policy "profil : lecture du sien" on public.profiles
  for select using (id = auth.uid());

create policy "famille : lecture de la sienne" on public.families
  for select using (user_id = auth.uid());

create policy "élèves : lecture des siens" on public.members
  for select using (family_id in (select id from public.families where user_id = auth.uid()));

create policy "inscriptions : lecture des siennes" on public.enrollments
  for select using (family_id in (select id from public.families where user_id = auth.uid()));

create policy "dossier : lecture du sien" on public.dossiers
  for select using (family_id in (select id from public.families where user_id = auth.uid()));

create policy "échéances : lecture des siennes" on public.installments
  for select using (family_id in (select id from public.families where user_id = auth.uid()));

create policy "paiements : lecture des siens" on public.payments
  for select using (family_id in (select id from public.families where user_id = auth.uid()));

-- ------------------------------------------------------------- justificatifs
-- Documents déposés par les familles (courrier CAF, attestation ARS,
-- justificatif de domicile, Pass Culture) et vérifiés par le bureau.
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families (id) on delete cascade,
  type text not null check (type in
    ('quotient_familial', 'allocation_rentree', 'domicile', 'pass_culture', 'autre')),
  nom_fichier text not null,
  chemin text not null unique,
  mime text not null,
  taille integer not null,
  commentaire text,
  statut text not null default 'a_verifier' check (statut in ('a_verifier', 'valide', 'refuse')),
  motif_refus text,
  decided_at timestamptz,
  decided_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index documents_family_idx on public.documents (family_id);
create index documents_statut_idx on public.documents (statut);

alter table public.documents enable row level security;
create policy "justificatifs : lecture des siens" on public.documents
  for select using (family_id in (select id from public.families where user_id = auth.uid()));

-- Fichiers : espace privé, sans aucune politique d'accès. Seul le serveur
-- (clé service-role) y lit et y écrit, puis délivre des liens valables 1 minute.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('justificatifs', 'justificatifs', false, 4194304,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

-- ------------------------------------------------------------------- droits
-- Les projets Supabase récents ne donnent plus de droits automatiques sur les
-- tables créées par SQL : sans ces lignes, « permission denied for table ».
grant usage on schema public to service_role, authenticated;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
grant select on all tables in schema public to authenticated;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;

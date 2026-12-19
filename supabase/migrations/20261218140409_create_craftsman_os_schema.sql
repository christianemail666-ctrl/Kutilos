/*
# All-in-One app pro řemeslníky a OSVČ — základní schéma

1. Nové tabulky (všechny v schema public, každá řada patří jednomu přihlášenému uživateli)
- `profiles` — profil řemeslníka/firmy (fakturační údaje, sazby, číslo účtu, patička faktur, právní doložka, číslovaná řada faktur, příznak zda proběhlo naplnění ukázkovými daty)
- `clients` — klienti (jméno/firma, kontakty, adresa, IČO/DIČ, interní poznámky)
- `catalog_items` — katalog prací/materiálu/dopravy (nákupní a prodejní cena, jednotka)
- `jobs` — zakázky (vstupy generátoru, stav, strategie, položky kalkulace jako JSONB blob, checklisty, dokumenty)
2. Bezpečnost
- Na všech tabulkách zapnuto RLS; politiky pouze pro roli `authenticated` s kontrolou vlastnictví přes auth.uid().
- Na `profiles` je vlastnictví řešeno přes id = auth.uid() (bez sloupce user_id).
- Na ostatních tabulkách je `user_id uuid NOT NULL DEFAULT auth.uid()`, aby insert z frontendu bez user_id prošel.
- GRANT SELECT/INSERT/UPDATE/DELETE pro `authenticated` na všech tabulkách.
3. Poznámky
- JSONB sloupce slouží pro generované balíčky (kalkulace, materiál, postup, nářadí) — mění se jen spolu se zakázkou.
- Sloupce is_sample značí ukázková data, která lze v Nastavení smazat.
- `profiles.seeded` chrání proti dvojímu naplnění ukázkovými daty (React StrictMode).
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company_name text NOT NULL DEFAULT '',
  contact_name text NOT NULL DEFAULT '',
  ico text NOT NULL DEFAULT '',
  dic text NOT NULL DEFAULT '',
  vat_payer boolean NOT NULL DEFAULT false,
  address text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  account_number text NOT NULL DEFAULT '',
  bank_code text NOT NULL DEFAULT '',
  iban text NOT NULL DEFAULT '',
  hourly_rate numeric NOT NULL DEFAULT 600,
  km_rate numeric NOT NULL DEFAULT 12,
  invoice_footer text NOT NULL DEFAULT 'Děkujeme za spolupráci.',
  legal_clause text NOT NULL DEFAULT 'Tato aplikace generuje vzorové podklady a nenahrazuje právní či daňové poradenství. Před podpisem si nechte dokumenty zkontrolovat odborníkem.',
  invoice_prefix text NOT NULL DEFAULT '2026',
  next_invoice_number integer NOT NULL DEFAULT 1,
  vat_rate numeric NOT NULL DEFAULT 21,
  seeded boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  ico text NOT NULL DEFAULT '',
  dic text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS catalog_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('material','labour','transport')),
  unit text NOT NULL DEFAULT 'ks',
  purchase_price numeric NOT NULL DEFAULT 0,
  sale_price numeric NOT NULL DEFAULT 0,
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
  title text NOT NULL,
  trade text NOT NULL DEFAULT 'vlastni',
  description text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  quantity numeric NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'm2',
  distance_km numeric NOT NULL DEFAULT 0,
  deadline date,
  status text NOT NULL DEFAULT 'koncept'
    CHECK (status IN ('koncept','odeslano','schvaleno','v_realizaci','fakturovano','archivovano')),
  strategy text NOT NULL DEFAULT 'fer' CHECK (strategy IN ('fer','max_zisk','usporne')),
  costs jsonb NOT NULL DEFAULT '[]'::jsonb,
  client_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  extras jsonb NOT NULL DEFAULT '[]'::jsonb,
  materials jsonb NOT NULL DEFAULT '[]'::jsonb,
  steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  tools jsonb NOT NULL DEFAULT '[]'::jsonb,
  deposit_amount numeric NOT NULL DEFAULT 0,
  variable_symbol text NOT NULL DEFAULT '',
  invoice_number text NOT NULL DEFAULT '',
  approved_at timestamptz,
  invoiced_at timestamptz,
  paid boolean NOT NULL DEFAULT false,
  is_sample boolean NOT NULL DEFAULT false,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS jobs_user_id_idx ON jobs (user_id);
CREATE INDEX IF NOT EXISTS jobs_client_id_idx ON jobs (client_id);
CREATE INDEX IF NOT EXISTS clients_user_id_idx ON clients (user_id);
CREATE INDEX IF NOT EXISTS catalog_items_user_id_idx ON catalog_items (user_id);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON clients TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON catalog_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON jobs TO authenticated;

DROP POLICY IF EXISTS "profiles_select_own" ON profiles;
CREATE POLICY "profiles_select_own" ON profiles FOR SELECT
TO authenticated USING (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_insert_own" ON profiles;
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT
TO authenticated WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_update_own" ON profiles;
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE
TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
DROP POLICY IF EXISTS "profiles_delete_own" ON profiles;
CREATE POLICY "profiles_delete_own" ON profiles FOR DELETE
TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "clients_select_own" ON clients;
CREATE POLICY "clients_select_own" ON clients FOR SELECT
TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "clients_insert_own" ON clients;
CREATE POLICY "clients_insert_own" ON clients FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "clients_update_own" ON clients;
CREATE POLICY "clients_update_own" ON clients FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "clients_delete_own" ON clients;
CREATE POLICY "clients_delete_own" ON clients FOR DELETE
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "catalog_items_select_own" ON catalog_items;
CREATE POLICY "catalog_items_select_own" ON catalog_items FOR SELECT
TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "catalog_items_insert_own" ON catalog_items;
CREATE POLICY "catalog_items_insert_own" ON catalog_items FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "catalog_items_update_own" ON catalog_items;
CREATE POLICY "catalog_items_update_own" ON catalog_items FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "catalog_items_delete_own" ON catalog_items;
CREATE POLICY "catalog_items_delete_own" ON catalog_items FOR DELETE
TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "jobs_select_own" ON jobs;
CREATE POLICY "jobs_select_own" ON jobs FOR SELECT
TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "jobs_insert_own" ON jobs;
CREATE POLICY "jobs_insert_own" ON jobs FOR INSERT
TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "jobs_update_own" ON jobs;
CREATE POLICY "jobs_update_own" ON jobs FOR UPDATE
TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "jobs_delete_own" ON jobs;
CREATE POLICY "jobs_delete_own" ON jobs FOR DELETE
TO authenticated USING (auth.uid() = user_id);
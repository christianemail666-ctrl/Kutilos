export type JobStatus =
  | 'koncept'
  | 'odeslano'
  | 'schvaleno'
  | 'v_realizaci'
  | 'fakturovano'
  | 'archivovano';

export type Strategy = 'fer' | 'max_zisk' | 'usporne';

export type ItemKind = 'material' | 'labour' | 'transport';

export interface Profile {
  company_name: string;
  contact_name: string;
  ico: string;
  dic: string;
  vat_payer: boolean;
  address: string;
  phone: string;
  email: string;
  account_number: string;
  bank_code: string;
  iban: string;
  hourly_rate: number;
  km_rate: number;
  invoice_footer: string;
  legal_clause: string;
  invoice_prefix: string;
  next_invoice_number: number;
  vat_rate: number;
  seeded: boolean;
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  email: string;
  address: string;
  ico: string;
  dic: string;
  notes: string;
  is_sample: boolean;
  created_at: string;
}

export interface CatalogItem {
  id: string;
  name: string;
  kind: ItemKind;
  unit: string;
  purchase_price: number;
  sale_price: number;
  is_sample: boolean;
}

export interface CostLine {
  name: string;
  amount: number;
}

export interface ClientLine {
  name: string;
  qty: number;
  unit: string;
  unit_price: number;
  total: number;
}

export interface MaterialLine {
  name: string;
  qty: number;
  unit: string;
  price: number;
  total: number;
  note: string;
  reserved: boolean;
  bought: boolean;
}

export interface ExtraLine {
  name: string;
  price: number;
}

export interface Job {
  id: string;
  client_id: string | null;
  title: string;
  trade: string;
  description: string;
  location: string;
  quantity: number;
  unit: string;
  distance_km: number;
  deadline: string | null;
  status: JobStatus;
  strategy: Strategy;
  costs: CostLine[];
  client_items: ClientLine[];
  extras: ExtraLine[];
  materials: MaterialLine[];
  steps: string[];
  tools: string[];
  deposit_amount: number;
  variable_symbol: string;
  invoice_number: string;
  approved_at: string | null;
  invoiced_at: string | null;
  paid: boolean;
  is_sample: boolean;
  notes: string;
  created_at: string;
  updated_at: string;
}

export const STATUS_LABELS: Record<JobStatus, string> = {
  koncept: 'Koncept',
  odeslano: 'Odesláno',
  schvaleno: 'Schváleno',
  v_realizaci: 'V realizaci',
  fakturovano: 'Fakturováno',
  archivovano: 'Archivováno',
};

export const STATUS_COLORS: Record<JobStatus, string> = {
  koncept: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  odeslano: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  schvaleno: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  v_realizaci: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  fakturovano: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  archivovano: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30',
};

export const STRATEGY_LABELS: Record<Strategy, string> = {
  fer: 'Fér / Reputace',
  max_zisk: 'Maximální zisk',
  usporne: 'Úsporný základ',
};

export const UNIT_OPTIONS = ['m2', 'm', 'bm', 'hod', 'ks', 'kg', 'sada'];

export function formatKc(value: number): string {
  return (
    new Intl.NumberFormat('cs-CZ', {
      style: 'currency',
      currency: 'CZK',
      maximumFractionDigits: 0,
    }).format(value || 0)
  );
}

export function formatDate(d: string | null | undefined): string {
  if (!d) return '—';
  const date = new Date(d);
  if (isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('cs-CZ');
}

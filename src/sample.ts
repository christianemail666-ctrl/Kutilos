import { generatePackage } from './engine';
import type { CatalogItem, Client, Job, Profile } from './types';

export const defaultProfile: Profile = {
  company_name: '',
  contact_name: '',
  ico: '',
  dic: '',
  vat_payer: false,
  address: '',
  phone: '',
  email: '',
  account_number: '',
  bank_code: '',
  iban: '',
  hourly_rate: 600,
  km_rate: 12,
  invoice_footer: 'Děkujeme za spolupráci. Fakturu prosím uhraděte do splatnosti uvedené výše.',
  legal_clause:
    'Tato aplikace generuje vzorové podklady a nenahrazuje právní či daňové poradenství. Před podpisem smlouvy a vystavením faktury si dokumenty nechte zkontrolovat odborníkem.',
  invoice_prefix: String(new Date().getFullYear()),
  next_invoice_number: 1,
  vat_rate: 21,
  seeded: false,
};

export const sampleClients: Omit<Client, 'id' | 'created_at'>[] = [
  {
    name: 'Jan Novák',
    phone: '+420 777 123 456',
    email: 'jan.novak@email.cz',
    address: 'Ostrovského 12, 150 00 Praha 5',
    ico: '',
    dic: '',
    notes: 'Byt 2+1, vždy doma po 17 h. Preferuje komunikaci telefonicky.',
    is_sample: true,
  },
  {
    name: 'Rekreační objekty Hory s.r.o.',
    phone: '+420 606 987 654',
    email: 'objednavky@hory.cz',
    address: 'Sokolovská 45, 186 00 Praha 8',
    ico: '12345678',
    dic: 'CZ12345678',
    notes: 'Spravují 5 apartmánů, větší zakázky pravidelně. Fakturovat na firmu.',
    is_sample: true,
  },
];

export const sampleCatalog: Omit<CatalogItem, 'id' | 'created_at'>[] = [
  { name: 'Vinyl/PVC podlaha kvalitní', kind: 'material', unit: 'm2', purchase_price: 450, sale_price: 620, is_sample: true },
  { name: 'Podkladová deska XPS', kind: 'material', unit: 'm2', purchase_price: 180, sale_price: 250, is_sample: true },
  { name: 'Lišty a profily', kind: 'material', unit: 'm', purchase_price: 90, sale_price: 130, is_sample: true },
  { name: 'Barva stěnová bílá 15 kg', kind: 'material', unit: 'ks', purchase_price: 480, sale_price: 680, is_sample: true },
  { name: 'Malířská páska a folie sada', kind: 'material', unit: 'sada', purchase_price: 220, sale_price: 320, is_sample: true },
  { name: 'Kabel CYKY 3×2,5', kind: 'material', unit: 'm', purchase_price: 55, sale_price: 80, is_sample: true },
  { name: 'Zásuvka / vypínač', kind: 'material', unit: 'ks', purchase_price: 220, sale_price: 310, is_sample: true },
  { name: 'Práce podlahář', kind: 'labour', unit: 'hod', purchase_price: 450, sale_price: 650, is_sample: true },
  { name: 'Práce malíř', kind: 'labour', unit: 'hod', purchase_price: 380, sale_price: 520, is_sample: true },
  { name: 'Práce elektro', kind: 'labour', unit: 'hod', purchase_price: 700, sale_price: 1000, is_sample: true },
  { name: 'Osobní auto', kind: 'transport', unit: 'km', purchase_price: 10, sale_price: 14, is_sample: true },
  { name: 'Dodávka', kind: 'transport', unit: 'km', purchase_price: 15, sale_price: 22, is_sample: true },
];

interface SampleJobDef {
  title: string;
  trade: string;
  description: string;
  location: string;
  quantity: number;
  unit: string;
  distance_km: number;
  status: Job['status'];
  strategy: Job['strategy'];
  paid: boolean;
}

const sampleJobDefs: SampleJobDef[] = [
  {
    title: 'Pokládka vinylové podlahy 45 m²',
    trade: 'podlahy',
    description: 'Položit vinylovou podlahu v obývacím pokoji a ložnici, podklad vyrovnaný, lišty v ceně.',
    location: 'Praha 5',
    quantity: 45,
    unit: 'm2',
    distance_km: 25,
    status: 'schvaleno',
    strategy: 'fer',
    paid: false,
  },
  {
    title: 'Malování bytu 2+1',
    trade: 'malovani',
    description: 'Natřít celý byt bílou barvou, dvě vrstvy, opravit díry po obrazech.',
    location: 'Praha 8',
    quantity: 160,
    unit: 'm2',
    distance_km: 15,
    status: 'koncept',
    strategy: 'max_zisk',
    paid: false,
  },
  {
    title: 'Výměna zásuvek a vypínačů',
    trade: 'elektro',
    description: 'Vyměnit 6 starých zásuvek a 3 vypínače za nové v bílém designu.',
    location: 'Praha 5',
    quantity: 9,
    unit: 'ks',
    distance_km: 25,
    status: 'fakturovano',
    strategy: 'usporne',
    paid: true,
  },
];

export function buildSampleJobs(
  clients: Client[],
  catalog: CatalogItem[],
  profile: Profile,
): Omit<Job, 'id' | 'created_at' | 'updated_at'>[] {
  const now = new Date().toISOString();
  const year = new Date().getFullYear();
  return sampleJobDefs.map((def, idx) => {
    const pkg = generatePackage(def.trade, def.quantity, def.unit, def.distance_km, def.strategy, profile, catalog);
    const subtotal = pkg.clientItems.reduce((s, c) => s + c.total, 0);
    return {
      client_id: clients[idx % Math.max(clients.length, 1)]?.id ?? null,
      title: def.title,
      trade: def.trade,
      description: def.description,
      location: def.location,
      quantity: def.quantity,
      unit: def.unit,
      distance_km: def.distance_km,
      deadline: null,
      status: def.status,
      strategy: def.strategy,
      costs: pkg.costs,
      client_items: pkg.clientItems,
      extras: [],
      materials: pkg.materials,
      steps: pkg.steps,
      tools: pkg.tools,
      deposit_amount: Math.round(subtotal * 0.4),
      variable_symbol: String(660001 + idx),
      invoice_number: def.status === 'fakturovano' ? `${year}0001` : '',
      approved_at: def.status === 'koncept' ? null : now,
      invoiced_at: def.status === 'fakturovano' ? now : null,
      paid: def.paid,
      is_sample: true,
      notes: '',
    };
  });
}

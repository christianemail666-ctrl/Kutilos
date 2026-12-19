import type {
  CatalogItem,
  ClientLine,
  CostLine,
  Job,
  MaterialLine,
  Profile,
  Strategy,
} from './types';

interface TradeTemplate {
  label: string;
  unit: string;
  labourPerUnit: number; // prodlená práce na jednotku (hod)
  labourPurchasePerUnit: number; // vnitřní náklad práce na jednotku (Kč/hod)
  labourSalePerUnit: number; // prodejní cena práce na jednotku (Kč)
  materials: { name: string; perUnit: number; unit: string; purchasePrice: number; markup: number; note: string }[];
  steps: string[];
  tools: string[];
}

export const TRADES: Record<string, TradeTemplate> = {
  podlahy: {
    label: 'Podlahy',
    unit: 'm2',
    labourPerUnit: 0.5,
    labourPurchasePerUnit: 450,
    labourSalePerUnit: 650,
    materials: [
      { name: 'Vinyl/PVC podlaha', perUnit: 1.1, unit: 'm2', purchasePrice: 450, markup: 1.35, note: 'S rezervou 10 % na prořez' },
      { name: 'Podkladová deska', perUnit: 1.05, unit: 'm2', purchasePrice: 180, markup: 1.3, note: '' },
      { name: 'Lišty a přechodové profily', perUnit: 0.35, unit: 'm', purchasePrice: 90, markup: 1.4, note: 'Podle obvodu místnosti' },
      { name: 'Lepidlo/podložka pod lišty', perUnit: 0.05, unit: 'sada', purchasePrice: 250, markup: 1.3, note: '' },
    ],
    steps: [
      'Zaměřit místnost a překontrolovat rovinnost podkladu',
      'Uklidit a vysavat podklad, případně vyrovnat stěrku',
      'Rozložit podkladovou desku (posun spár min. 30 cm)',
      'Příprava a řezání vinylu podle rozměrů, aklimatizace 24 h',
      'Položit podlahu od stěny, dodržet dilataci 8–10 mm',
      'Montáž lišt a přechodových profilů',
      'Úklid a kontrola spár, předání klientovi',
    ],
    tools: [
      'Svinovací laser / metr',
      'Řezačka na vinyl nebo úhlová bruska s jemným kotoučem',
      'Speciální lepidlo a váleček',
      'Vysavač',
      'Kotoučová pila na lišty',
      'Kolíčky a distanční klíny',
    ],
  },
  malovani: {
    label: 'Malování',
    unit: 'm2',
    labourPerUnit: 0.25,
    labourPurchasePerUnit: 380,
    labourSalePerUnit: 520,
    materials: [
      { name: 'Barva stěnová bílá', perUnit: 0.25, unit: 'kg', purchasePrice: 120, markup: 1.4, note: 'Krytí 4 m²/kg, 2 vrstvy' },
      { name: 'Barva stropní', perUnit: 0.2, unit: 'kg', purchasePrice: 110, markup: 1.4, note: '' },
      { name: 'Špaktle a tmel na opravy', perUnit: 0.1, unit: 'kg', purchasePrice: 90, markup: 1.35, note: '' },
      { name: 'Malířská páska a folie', perUnit: 0.15, unit: 'ks', purchasePrice: 45, markup: 1.5, note: 'Krytí oken a podlah' },
    ],
    steps: [
      'Zakrýt podlahy, okna a rámy fólií a páskou',
      'Vybrat hřebíky, opravit díry a praskliny špaktlí',
      'Přebrousit opravená místa',
      'Natřít rohy a okraje štětcem',
      'Natřít strop válečkem (1. vrstva)',
      'Natřít stěny válečkem (1. vrstva)',
      'Druhá vrstva stropu a stěn',
      'Úklid, odstranění pásky a folie, předání',
    ],
    tools: [
      'Válečky a štětce (různé šířky)',
      'Malířské kbelíky a mřížky',
      'Lešení nebo žebřík',
      'Fólie a malířská páska',
      'Špachtle a brusný blok',
      'Lampa na kontrolu krytí',
    ],
  },
  vyskove: {
    label: 'Výškové práce',
    unit: 'm2',
    labourPerUnit: 0.4,
    labourPurchasePerUnit: 600,
    labourSalePerUnit: 850,
    materials: [
      { name: 'Čisticí prostředek na fasády', perUnit: 0.1, unit: 'kg', purchasePrice: 150, markup: 1.4, note: 'Koncentrát' },
      { name: 'Silikon/akryl na spáry', perUnit: 0.08, unit: 'ks', purchasePrice: 180, markup: 1.5, note: '' },
      { name: 'Kotouče a kartáče na RZ', perUnit: 0.1, unit: 'ks', purchasePrice: 90, markup: 1.4, note: '' },
      { name: 'Kotva a uchycení pull-up stanice', perUnit: 0.02, unit: 'sada', purchasePrice: 1200, markup: 1.25, note: 'Opotřebení výstroje' },
    ],
    steps: [
      'Kontrola stanoviště a zajištění pull-up stanice (EN 795)',
      'Kontrola výstroje a záchranného plánu',
      'Sestup a zajištění pracovní pozice',
      'Kartáčování a odstranění nečistot/RZ',
      'Nanesení čisticího/konzervačního prostředku',
      'Výměna poškozených spár, dosilikonování',
      'Kontrola kvality, demontáž a úklid',
    ],
    tools: [
      'Pull-up stanice + kotvící sada',
      'Úvazové a záchranné zařízení (EN 361, EN 12841)',
      'Helma, postroj, karabiny',
      'Vysokotlaký čistič nebo kartáče',
      'Silikonová pistole',
      'Kotel na RZ, kartáče, kotouče',
    ],
  },
  montaze: {
    label: 'Montáže nábytku',
    unit: 'ks',
    labourPerUnit: 1.5,
    labourPurchasePerUnit: 450,
    labourSalePerUnit: 650,
    materials: [
      { name: 'Kotvící sada do stěny', perUnit: 1, unit: 'sada', purchasePrice: 150, markup: 1.5, note: 'Na každou skříň' },
      { name: 'Doplňkové šrouby a hmoždinky', perUnit: 0.5, unit: 'sada', purchasePrice: 80, markup: 1.5, note: '' },
      { name: 'Silikon / filcové podložky', perUnit: 0.2, unit: 'sada', purchasePrice: 60, markup: 1.5, note: '' },
    ],
    steps: [
      'Vybalit a zkontrolovat kompletnost dílců',
      'Sestavit korpus podle návodu',
      'Zkontrolovat vodorovnost a svislost',
      'Ukotvit nábytek do stěny',
      'Zavěsit dveře, nasadit závěsy, vysadit spáry',
      'Namontovat vnitřní vybavení a policie',
      'Vyčistit, odvézt obaly, předání klientovi',
    ],
    tools: [
      'Akumulátorový šroubovák',
      'Sada bitů a vrtáků',
      'Vodováha a svinovací metr',
      'Příklepová vrtačka do betonu',
      'Klíče a imbusy',
      'Sada šroubů a hmoždinek (rezerva)',
    ],
  },
  hodinovy: {
    label: 'Hodinový manžel',
    unit: 'hod',
    labourPerUnit: 1,
    labourPurchasePerUnit: 500,
    labourSalePerUnit: 700,
    materials: [
      { name: 'Spotřební materiál (šrouby, hmoždinky, tmel)', perUnit: 0.15, unit: 'sada', purchasePrice: 200, markup: 1.4, note: 'Orientačně, dle zadání' },
    ],
    steps: [
      'Kontrola zadaných úkolů a výpis materiálu',
      'Nákup případného materiálu',
      'Provedení drobných oprav',
      'Uklid pracoviště',
      'Kontrola s klientem',
    ],
    tools: [
      'Univerzální sada nářadí',
      'Akumulátorový šroubovák',
      'Vodováha, metr, tužka',
      'Tmel, silikon, lepidlo',
      'Sada hmoždinek a šroubů',
    ],
  },
  elektro: {
    label: 'Elektro',
    unit: 'ks',
    labourPerUnit: 1,
    labourPurchasePerUnit: 700,
    labourSalePerUnit: 1000,
    materials: [
      { name: 'Kabel CYKY 3×2,5', perUnit: 3, unit: 'm', purchasePrice: 55, markup: 1.35, note: 'Rezerva 10 %' },
      { name: 'Zásuvky a vypínače', perUnit: 1, unit: 'ks', purchasePrice: 220, markup: 1.4, note: '' },
      { name: 'Kryty a hmoždinky', perUnit: 1, unit: 'ks', purchasePrice: 40, markup: 1.4, note: '' },
    ],
    steps: [
      'Odpojit obvod a ověřit beznapětí',
      'Vyznačit trasy a pozice prvků',
      'Vyslat drážky (pokud nutné)',
      'Vložit kabely a rozvody',
      'Namontovat zásuvky a vypínače',
      'Zapojit do rozvaděče, označit jistič',
      'Změřit impedanci a otestovat funkci',
    ],
    tools: [
      'Testér beznapětí a multimetr',
      'Příklepová vrtačka a frézka na drážky',
      'Šroubováky izolované 1000 V',
      'Odizolovací kleště',
      'Vodováha a metr',
    ],
  },
  voda: {
    label: 'Voda / topení',
    unit: 'ks',
    labourPerUnit: 1.5,
    labourPurchasePerUnit: 700,
    labourSalePerUnit: 950,
    materials: [
      { name: 'Trubky a tvarovky', perUnit: 2, unit: 'sada', purchasePrice: 180, markup: 1.35, note: 'Dle rozvodu' },
      { name: 'Silikon a upevňovací sady', perUnit: 0.5, unit: 'sada', purchasePrice: 120, markup: 1.4, note: '' },
      { name: 'Kohouty a hadice', perUnit: 1, unit: 'ks', purchasePrice: 350, markup: 1.35, note: '' },
    ],
    steps: [
      'Uzavřít vodu a odvzdušnit systém',
      'Demontáž starých prvků',
      'Příprava trubek a tvarovek',
      'Montáž nových rozvodů',
      'Těsnostní zkouška (tlaková zkouška)',
      'Zapnutí vody a odvzdušnění',
      'Kontrola s klientem',
    ],
    tools: [
      'Kleště na tvarovky',
      'Klíče nastavitelné',
      'Vrták do dlažby',
      'Tlaková zkouška čerpadlo',
      'Vědro, hadry, fólie',
    ],
  },
  vlastni: {
    label: 'Vlastní / jiné',
    unit: 'hod',
    labourPerUnit: 1,
    labourPurchasePerUnit: 550,
    labourSalePerUnit: 750,
    materials: [
      { name: 'Materiál podle zadání', perUnit: 0.1, unit: 'sada', purchasePrice: 500, markup: 1.35, note: 'Doplň po zadání' },
    ],
    steps: [
      'Vyjasnit zadání s klientem',
      'Navrhnout postup a materiál',
      'Provést práce',
      'Úklid a předání',
    ],
    tools: ['Základní sada nářadí', 'Akumulátorový šroubovák', 'Metr a vodováha'],
  },
};

interface StrategyTuning {
  label: string;
  labourMultiplier: number; // přirážka na práci
  materialMarkup: number; // navíc k materiálu (nákup levněji → vyšší marže)
  transportMultiplier: number;
  overheadRate: number; // režie v % z materiálu
  summaryPro: string;
  summaryCon: string;
  offerIntro: string;
}

export const STRATEGY_TUNING: Record<Strategy, StrategyTuning> = {
  fer: {
    label: 'Fér / Dlouhodobá reputace',
    labourMultiplier: 1.0,
    materialMarkup: 1.0,
    transportMultiplier: 1.0,
    overheadRate: 0.08,
    summaryPro: 'Vyvážená cena, transparentní rozpis položek, kvalitní ověřený materiál. Klient vidí přesně, za co platí — staví na dlouhodobé reputaci a doporučeních.',
    summaryCon: 'Marže je nižší než u agresivní cenotvorby, zisk roste pomaleji.',
    offerIntro: 'Nabízíme vám korektní řešení s transparentním rozpisem jednotlivých položek. Použijeme kvalitní materiál, který vám vydrží. Nižší cena by znamenala kompromis v kvalitě nebo rozsahu.',
  },
  max_zisk: {
    label: 'Maximální zisk (legální optimalizace)',
    labourMultiplier: 1.25,
    materialMarkup: 1.18,
    transportMultiplier: 1.3,
    overheadRate: 0.15,
    summaryPro: 'Optimalizace nákupu (akce, velkoobchod, levnější ekvivalentní materiál), přirážka za organizaci a dovoz materiálu, zaokrouhlení balení ve váš prospěch. Vyšší marže na práci i materiálu — vše legálně a transparentně pouze pro vás, klient vidí jen finální cenu.',
    summaryCon: 'Vyšší cena může snížit šanci na získání zakázky u citlivých klientů.',
    offerIntro: 'Cena zahrnuje kompletní zajištění zakázky včetně organizace a dovozu materiálu, kvalifikovanou pracovní sílu, odpovědnost za správné provedení a úklid. Nezahrnuje práce a materiál nesouvisející s uvedeným rozsahem.',
  },
  usporne: {
    label: 'Úsporný / Rychlý základ',
    labourMultiplier: 0.9,
    materialMarkup: 0.95,
    transportMultiplier: 1.0,
    overheadRate: 0.05,
    summaryPro: 'Minimální nutný rozsah a nejlevnější funkční materiál. Rychlé uzavření zakázky, ideální pro klienty citlivé na cenu.',
    summaryCon: 'Nižší marže, základní materiál s kratší životností, možnost uplatnění víceprací později.',
    offerIntro: 'Nabídka zahrnuje minimální funkční rozsah prací se základním materiálem. Cílem je co nejefektivnější řešení pro vaše rozpočtové možnosti.',
  },
};

export interface GeneratedPackage {
  costs: CostLine[];
  clientItems: ClientLine[];
  materials: MaterialLine[];
  steps: string[];
  tools: string[];
  hours: number;
  days: number;
}

const ROUNDED = (n: number) => Math.round(n);

export function generatePackage(
  tradeKey: string,
  quantity: number,
  unit: string,
  distanceKm: number,
  strategy: Strategy,
  profile: Profile,
  catalog: CatalogItem[],
): GeneratedPackage {
  const trade = TRADES[tradeKey] ?? TRADES.vlastni;
  const tune = STRATEGY_TUNING[strategy];
  const qty = Math.max(quantity, 0);

  const materialLines: MaterialLine[] = trade.materials.map((m) => {
    //rezerva 10% na prořez/ztráty
    const qtyNeeded = m.perUnit * qty * 1.1;
    const matchingCatalog = catalog.find(
      (c) => c.kind === 'material' && c.name.toLowerCase().includes(m.name.split(' ')[0].toLowerCase()),
    );
    const purchase = matchingCatalog ? matchingCatalog.purchase_price : m.purchasePrice;
    const price = ROUNDED(purchase * Math.max(tune.materialMarkup, 1));
    return {
      name: m.name,
      qty: Math.ceil(qtyNeeded * 10) / 10,
      unit: m.unit,
      price,
      total: ROUNDED(Math.ceil(qtyNeeded) * price),
      note: m.note,
      reserved: false,
      bought: false,
    };
  });

  const materialCost = materialLines.reduce((s, l) => s + l.total, 0);

  const hours = trade.labourPerUnit * qty;
  const hoursWithReserve = hours * 1.2; // časová rezerva 20 %
  const labourCost = ROUNDED(hours * trade.labourPurchasePerUnit);
  const labourSale = ROUNDED(hours * trade.labourSalePerUnit * tune.labourMultiplier);

  const transportCost = ROUNDED(distanceKm * 2 * profile.km_rate);
  const transportSale = ROUNDED(distanceKm * 2 * profile.km_rate * tune.transportMultiplier);
  const overhead = ROUNDED(materialCost * tune.overheadRate);

  const costs: CostLine[] = [
    { name: 'Materiál (nákup)', amount: materialCost },
    { name: 'Práce (vnitřní náklad)', amount: labourCost },
    { name: 'Doprava', amount: transportCost },
    { name: 'Režie (vozidlo, nástroj, pojištění)', amount: overhead },
  ];
  const totalCost = costs.reduce((s, c) => s + c.amount, 0);

  const clientItems: ClientLine[] = [
    {
      name: `Práce – ${trade.label.toLowerCase()} (${qty} ${unit})`,
      qty: ROUNDED(hoursWithReserve * 10) / 10,
      unit: 'hod',
      unit_price: ROUNDED(labourSale / Math.max(hoursWithReserve, 0.1)),
      total: labourSale,
    },
    ...materialLines.map((l) => ({
      name: l.name,
      qty: l.qty,
      unit: l.unit,
      unit_price: l.price,
      total: l.total,
    })),
    ...(distanceKm > 0
      ? [{ name: `Doprava a organizace (${distanceKm} km)`, qty: 1, unit: 'sada', unit_price: transportSale, total: transportSale }]
      : []),
    { name: 'Režie a zajištění zakázky', qty: 1, unit: 'sada', unit_price: overhead, total: overhead },
  ];
  const totalSale = clientItems.reduce((s, c) => s + c.total, 0);

  return {
    costs,
    clientItems,
    materials: materialLines,
    steps: trade.steps,
    tools: trade.tools,
    hours: ROUNDED(hoursWithReserve * 10) / 10,
    days: Math.max(1, Math.ceil(hoursWithReserve / 8)),
  };
}

export function packageTotals(pkg: {
  costs: CostLine[];
  client_items?: ClientLine[];
  clientItems?: ClientLine[];
  extras?: { name: string; price: number }[];
}) {
  const items = pkg.client_items ?? pkg.clientItems ?? [];
  const totalCost = pkg.costs.reduce((s, c) => s + c.amount, 0);
  const extrasTotal = (pkg.extras ?? []).reduce((s, e) => s + e.price, 0);
  const subtotal = items.reduce((s, c) => s + c.total, 0) + extrasTotal;
  const profit = subtotal - totalCost;
  const marginPct = subtotal > 0 ? (profit / subtotal) * 100 : 0;
  return { totalCost, extrasTotal, subtotal, profit, marginPct };
}

export function strategyNote(strategy: Strategy): { pro: string; proti: string; intro: string } {
  const t = STRATEGY_TUNING[strategy];
  return { pro: t.summaryPro, proti: t.summaryCon, intro: t.offerIntro };
}

export function tradeLabel(key: string): string {
  return TRADES[key]?.label ?? key;
}



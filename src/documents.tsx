import { QRCodeSVG } from 'qrcode.react';
import { computeCzIban, buildSpdString } from './supabaseClient';
import { formatDate, formatKc, STRATEGY_LABELS, type Client, type Job, type Profile, type Strategy } from './types';
import { strategyNote, tradeLabel } from './engine';
import { LegalNote } from './ui';

function DocHeader({ profile, title }: { profile: Profile; title: string }) {
  return (
    <div className="border-b border-slate-300 dark:border-slate-700 pb-3 mb-4 flex justify-between items-start">
      <div>
        <div className="text-lg font-bold">{profile.company_name || profile.contact_name || 'Moje firma'}</div>
        <div className="text-xs text-slate-500 dark:text-slate-400 whitespace-pre-line">{profile.address}</div>
        <div className="text-xs text-slate-500 dark:text-slate-400">
          {profile.phone} {profile.email ? `· ${profile.email}` : ''}
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400">
          {profile.ico ? `IČO: ${profile.ico}` : ''} {profile.dic ? `DIČ: ${profile.dic}` : ''}{' '}
          {profile.vat_payer ? '· Plátce DPH' : '· Neplátce DPH'}
        </div>
      </div>
      <div className="text-right">
        <div className="text-sm font-bold uppercase tracking-wide">{title}</div>
        <div className="text-xs text-slate-500">Vygenerováno {formatDate(new Date().toISOString())}</div>
      </div>
    </div>
  );
}

function ItemTable({ job }: { job: Job }) {
  const extrasTotal = job.extras.reduce((s, e) => s + e.price, 0);
  const subtotal = job.client_items.reduce((s, c) => s + c.total, 0) + extrasTotal;
  return (
    <table className="w-full text-xs mt-2">
      <thead>
        <tr className="border-b border-slate-300 dark:border-slate-700 text-left text-slate-500">
          <th className="py-1.5 pr-2 font-medium">Položka</th>
          <th className="py-1.5 pr-2 font-medium text-right">Počet</th>
          <th className="py-1.5 pr-2 font-medium text-right">Cena/j.</th>
          <th className="py-1.5 font-medium text-right">Celkem</th>
        </tr>
      </thead>
      <tbody>
        {job.client_items.map((c, i) => (
          <tr key={i} className="border-b border-slate-200 dark:border-slate-800">
            <td className="py-1.5 pr-2">{c.name}</td>
            <td className="py-1.5 pr-2 text-right whitespace-nowrap">{c.qty} {c.unit}</td>
            <td className="py-1.5 pr-2 text-right whitespace-nowrap">{formatKc(c.unit_price)}</td>
            <td className="py-1.5 text-right whitespace-nowrap">{formatKc(c.total)}</td>
          </tr>
        ))}
        {job.extras.map((e, i) => (
          <tr key={`e${i}`} className="border-b border-slate-200 dark:border-slate-800">
            <td className="py-1.5 pr-2">{e.name} (vícepráce)</td>
            <td className="py-1.5 pr-2 text-right">1</td>
            <td className="py-1.5 pr-2 text-right">{formatKc(e.price)}</td>
            <td className="py-1.5 text-right">{formatKc(e.price)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <td colSpan={3} className="pt-2 text-right font-medium">Celkem bez DPH:</td>
          <td className="pt-2 text-right font-bold">{formatKc(subtotal)}</td>
        </tr>
      </tfoot>
    </table>
  );
}

export function offerText(job: Job, client: Client | null, profile: Profile): string {
  const note = strategyNote(job.strategy as Strategy);
  const total = job.client_items.reduce((s, c) => s + c.total, 0) + job.extras.reduce((s, e) => s + e.price, 0);
  const pkg = job.strategy === 'usporne'
    ? 'V ceně je pouze základní funkční rozsah. Co není v ceně: práce a materiál nesouvisející s uvedeným rozsahem, vyrovnání větších vad podkladu, odvoz stavebního odpadu nad rámec běžného úklidu.'
    : 'Co není v ceně: práce nesouvisející s uvedeným rozsahem. Případné další práce řešíme dohodou jako vícepráce.';
  return [
    `CENOVÁ NABÍDKA — ${job.title}`,
    '',
    `Dodavatel: ${profile.company_name || profile.contact_name}${profile.ico ? `, IČO ${profile.ico}` : ''}`,
    `Objednatel: ${client?.name ?? '—'}`,
    client?.address ? `Místo realizace: ${client.address}${job.location ? ` (${job.location})` : ''}` : '',
    `Strategie nabídky: ${STRATEGY_LABELS[job.strategy]}`,
    '',
    note.intro,
    '',
    'Položky:',
    ...job.client_items.map((c) => `• ${c.name} — ${c.qty} ${c.unit} × ${formatKc(c.unit_price)} = ${formatKc(c.total)}`),
    ...job.extras.map((e) => `• ${e.name} (vícepráce) — ${formatKc(e.price)}`),
    '',
    `Celkem: ${formatKc(total)}${profile.vat_payer ? ` + DPH ${profile.vat_rate} %` : ' (neplátce DPH)'}`,
    '',
    `Odhadovaná doba trvání: viz kalkulace, termín dodání: ${job.deadline ? formatDate(job.deadline) : 'dohodou'}.`,
    pkg,
    '',
    `Nabídka je platná 30 dní od data vygenerování. ${profile.legal_clause}`,
  ].filter(Boolean).join('\n');
}

export function contractText(job: Job, client: Client | null, profile: Profile): string {
  const total = job.client_items.reduce((s, c) => s + c.total, 0) + job.extras.reduce((s, e) => s + e.price, 0);
  return [
    'SMLAVA O DÍLO / OBJEDNÁVKA',
    '',
    `Dodavatel: ${profile.company_name || profile.contact_name}, ${profile.address}${profile.ico ? `, IČO ${profile.ico}` : ''}${profile.dic ? `, DIČ ${profile.dic}` : ''}`,
    `  tel: ${profile.phone}, e-mail: ${profile.email}`,
    `Objednatel: ${client?.name ?? '—'}, ${client?.address ?? ''}${client?.ico ? `, IČO ${client.ico}` : ''}`,
    `  tel: ${client?.phone ?? ''}, e-mail: ${client?.email ?? ''}`,
    '',
    `I. PŘEDMĚT DÍLA`,
    `${job.title} — ${job.description || tradeLabel(job.trade)}`,
    `Rozsah: ${job.quantity} ${job.unit}, místo realizace: ${client?.address ?? job.location}`,
    '',
    'II. CENA A PLATBA',
    `Celková cena díla: ${formatKc(total)}${profile.vat_payer ? ` + DPH ${profile.vat_rate} %` : ''}`,
    `Zálohová faktura: ${formatKc(job.deposit_amount)} (splná se po podpisu, zbytek po předání díla).`,
    `Platba převodem na účet ${profile.account_number}/${profile.bank_code}. Variabilní symbol: ${job.variable_symbol || 'bude sdělen na faktuře'}.`,
    '',
    'III. TERMÍN A PRŮBĚH',
    `Termín dokončení: ${job.deadline ? formatDate(job.deadline) : 'dohodnuto stranami'}. Odhadovaná doba: dle kalkulace.`,
    'Objednatel zajistí přístup na pracoviště a odbyt vody/elektřiny, pokud je potřeba.',
    '',
    'IV. PŘEVZETÍ DÍLA',
    'Dodavatel oznámí dokončení, objednatel provede kontrolu a převezme dílo podpisem předávacího protokolu. Vady zjevné hlásí neprodleně, nejpozději při převzetí.',
    '',
    'V. ZÁVĚREČNÁ USTANOVENÍ',
    'Smlouva je vypracována ve dvou stejnopisech, po jednom pro každou stranu. Strany se dohodly, že změny jsou platné jen písemně.',
    '',
    `Dodavatel: ______________________          Objednatel: ______________________`,
    `                                              Datum: ${formatDate(new Date().toISOString())}`,
    '',
    profile.legal_clause,
  ].join('\n');
}

export function protocolText(job: Job, client: Client | null, profile: Profile): string {
  return [
    'PŘEDÁVACÍ PROTOKOL',
    '',
    `Zakázka: ${job.title}`,
    `Dodavatel: ${profile.company_name || profile.contact_name}${profile.ico ? `, IČO ${profile.ico}` : ''}`,
    `Objednatel: ${client?.name ?? '—'}`,
    `Místo realizace: ${client?.address ?? job.location}`,
    `Datum předání: ______________`,
    '',
    'PROVEDENÉ PRÁCE:',
    ...job.steps.map((s, i) => `${i + 1}. [${' '}] ${s}`),
    '',
    'POUŽITÝ MATERIÁL:',
    ...job.materials.map((m) => `• ${m.name} — ${m.qty} ${m.unit}`),
    ...job.extras.map((e) => `• vícepráce: ${e.name} — ${formatKc(e.price)}`),
    '',
    'KVALITA A VADY:',
    'Zjevné vady při převzetí: ______________________',
    'Vady odstraněny do: ______________',
    '',
    'Předání díla potvrzují podpisy:',
    '',
    `Dodavatel: ______________________          Objednatel: ______________________`,
  ].join('\n');
}

export function InvoiceDoc({ job, client, profile, deposit }: { job: Job; client: Client | null; profile: Profile; deposit: boolean }) {
  const extrasTotal = job.extras.reduce((s, e) => s + e.price, 0);
  const subtotal = job.client_items.reduce((s, c) => s + c.total, 0) + extrasTotal;
  const vatAmount = profile.vat_payer ? Math.round(subtotal * (profile.vat_rate / 100)) : 0;
  const total = subtotal + vatAmount;
  const amount = deposit ? job.deposit_amount || Math.round(total * 0.4) : total;
  const depositVat = profile.vat_payer ? Math.round(amount / (1 + profile.vat_rate / 100)) : 0;

  const iban = profile.iban || computeCzIban(profile.account_number, profile.bank_code);
  const vs = job.variable_symbol || job.invoice_number.replace(/\D/g, '') || String(Date.now()).slice(-8);
  const spd = buildSpdString(iban, deposit ? amount : total, vs, job.title.slice(0, 30));

  const issued = new Date();
  const due = new Date(issued.getTime() + 14 * 24 * 3600 * 1000);

  return (
    <div className="bg-white text-slate-900 p-8 rounded-xl print:p-0 print:rounded-none">
      <DocHeader profile={profile} title={deposit ? 'Zálohová faktura' : 'Faktura — daňový doklad'} />
      <div className="grid grid-cols-2 gap-4 text-xs mb-4">
        <div>
          <div className="text-slate-500 mb-1">Dodavatel:</div>
          <div className="font-medium">{profile.company_name || profile.contact_name}</div>
          <div className="whitespace-pre-line text-slate-600">{profile.address}</div>
          {profile.ico && <div>IČO: {profile.ico}</div>}
          {profile.dic && <div>DIČ: {profile.dic}</div>}
          {profile.vat_payer && <div>Plátce DPH</div>}
        </div>
        <div>
          <div className="text-slate-500 mb-1">Objednatel:</div>
          <div className="font-medium">{client?.name ?? '—'}</div>
          <div className="whitespace-pre-line text-slate-600">{client?.address}</div>
          {client?.ico && <div>IČO: {client.ico}</div>}
          {client?.dic && <div>DIČ: {client.dic}</div>}
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2 text-xs border-y border-slate-300 py-2 mb-3">
        <div><div className="text-slate-500">Číslo dokladu</div><div className="font-medium">{job.invoice_number || '—'}</div></div>
        <div><div className="text-slate-500">Datum vystavení</div><div className="font-medium">{formatDate(issued.toISOString())}</div></div>
        <div><div className="text-slate-500">Splatnost</div><div className="font-medium">{formatDate(due.toISOString())}</div></div>
        <div><div className="text-slate-500">Forma úhrady</div><div className="font-medium">Převodem</div></div>
      </div>
      <div className="text-xs text-slate-600 mb-2">
        Zakázka: <span className="text-slate-900 font-medium">{job.title}</span>
        {job.description ? ` — ${job.description}` : ''}
      </div>
      {!deposit && <ItemTable job={job} />}
      <div className="mt-4 text-xs space-y-1 max-w-xs ml-auto">
        {deposit ? (
          <>
            <div className="flex justify-between"><span className="text-slate-500">Záloha na dílo:</span><span className="font-medium">{formatKc(amount)}</span></div>
            {profile.vat_payer && <div className="flex justify-between"><span className="text-slate-500">z toho DPH {profile.vat_rate} %:</span><span>{formatKc(amount - depositVat)}</span></div>}
            <div className="flex justify-between text-base font-bold border-t border-slate-300 pt-2"><span>K úhradě:</span><span>{formatKc(amount)}</span></div>
          </>
        ) : (
          <>
            <div className="flex justify-between"><span className="text-slate-500">Základ:</span><span>{formatKc(subtotal)}</span></div>
            {profile.vat_payer && <div className="flex justify-between"><span className="text-slate-500">DPH {profile.vat_rate} %:</span><span>{formatKc(vatAmount)}</span></div>}
            <div className="flex justify-between text-base font-bold border-t border-slate-300 pt-2"><span>K úhradě:</span><span>{formatKc(total)}</span></div>
          </>
        )}
      </div>
      <div className="mt-5 flex items-start gap-6 flex-wrap">
        {spd && (
          <div className="text-center">
            <QRCodeSVG value={spd} size={110} />
            <div className="text-[9px] text-slate-500 mt-1">SPD platba QR</div>
          </div>
        )}
        <div className="text-xs">
          <div className="text-slate-500 mb-1">Platební údaje:</div>
          <div className="font-medium">Účet: {profile.account_number}/{profile.bank_code}</div>
          {iban && <div>IBAN: {iban}</div>}
          <div>Variabilní symbol: {vs}</div>
          <div className="text-slate-500 mt-1">Zpráva pro příjemce: {job.title.slice(0, 40)}</div>
        </div>
      </div>
      <div className="text-xs text-slate-500 mt-4 whitespace-pre-line">{profile.invoice_footer}</div>
      <LegalNote />
    </div>
  );
}

export function InvoiceText(job: Job, client: Client | null, profile: Profile, deposit: boolean): string {
  const subtotal = job.client_items.reduce((s, c) => s + c.total, 0) + job.extras.reduce((s, e) => s + e.price, 0);
  const vatAmount = profile.vat_payer ? Math.round(subtotal * (profile.vat_rate / 100)) : 0;
  const total = subtotal + vatAmount;
  const amount = deposit ? job.deposit_amount || Math.round(total * 0.4) : total;
  const iban = profile.iban || computeCzIban(profile.account_number, profile.bank_code);
  const vs = job.variable_symbol || job.invoice_number.replace(/\D/g, '') || '—';
  return [
    deposit ? 'ZÁLOHOVÁ FAKTURA' : 'FAKTURA',
    `Číslo: ${job.invoice_number || '—'}`,
    `Dodavatel: ${profile.company_name || profile.contact_name}${profile.ico ? `, IČO ${profile.ico}` : ''}`,
    `Objednatel: ${client?.name ?? '—'}, ${client?.address ?? ''}`,
    `Zakázka: ${job.title}`,
    '',
    ...(deposit
      ? [`Záloha na dílo: ${formatKc(amount)}`]
      : [
          ...job.client_items.map((c) => `• ${c.name} — ${c.qty} ${c.unit} × ${formatKc(c.unit_price)} = ${formatKc(c.total)}`),
          ...job.extras.map((e) => `• ${e.name} (vícepráce) — ${formatKc(e.price)}`),
          `Základ: ${formatKc(subtotal)}`,
          profile.vat_payer ? `DPH ${profile.vat_rate} %: ${formatKc(vatAmount)}` : '(neplátce DPH)',
        ]),
    `K ÚHRADĚ: ${formatKc(amount)}`,
    `Splatnost: do 14 dnů`,
    `Účet: ${profile.account_number}/${profile.bank_code}${iban ? `, IBAN ${iban}` : ''}`,
    `Variabilní symbol: ${vs}`,
    '',
    profile.invoice_footer,
  ].join('\n');
}

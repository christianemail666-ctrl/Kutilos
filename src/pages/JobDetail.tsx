import { useMemo, useState } from 'react';
import {
  Calculator,
  ShoppingBasket,
  ListChecks,
  FileText,
  Trash2,
  ArrowLeft,
  Plus,
  CheckSquare,
  Square,
  Archive,
  Send,
  ThumbsUp,
  Hammer,
} from 'lucide-react';
import { useStore } from '../store';
import {
  formatKc,
  formatDate,
  STATUS_LABELS,
  STRATEGY_LABELS,
  type ExtraLine,
  type Job,
  type JobStatus,
  type Strategy,
} from '../types';
import { packageTotals, strategyNote, tradeLabel } from '../engine';
import { Card, Button, Field, StatusBadge, PrintButton, CopyTextButton, LegalNote } from '../ui';
import { InvoiceDoc, InvoiceText, offerText, contractText, protocolText } from '../documents';

type TabKey = 'kalkulace' | 'material' | 'postup' | 'dokumenty';

const NEXT_STATUS: Partial<Record<JobStatus, { status: JobStatus; label: string; icon: React.ElementType }>> = {
  koncept: { status: 'odeslano', label: 'Označit jako odesláno', icon: Send },
  odeslano: { status: 'schvaleno', label: 'Klient schválil — odemknout fakturaci', icon: ThumbsUp },
  schvaleno: { status: 'v_realizaci', label: 'Zahájit realizaci', icon: Hammer },
  v_realizaci: { status: 'fakturovano', label: 'Vystavit ostrou fakturu', icon: FileText },
};

export function JobDetailPage({ jobId, onBack }: { jobId: string; onBack: () => void }) {
  const { jobs, clients, profile, catalog, updateJob, deleteJob, setProfile } = useStore();
  const [tab, setTab] = useState<TabKey>('kalkulace');
  const [docView, setDocView] = useState<'nabidka' | 'smlouva' | 'protokol' | 'zaloha' | 'faktura' | null>(null);

  const job = jobs.find((j) => j.id === jobId);
  const client = clients.find((c) => c.id === job?.client_id) ?? null;
  const clientInfo = client ? { name: client.name, address: client.address, ico: client.ico } : null;

  if (!job) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={onBack}><ArrowLeft className="w-4 h-4" />Zpět</Button>
        <p className="text-slate-400">Zakázka nenalezena.</p>
      </div>
    );
  }

  const totals = useMemo(() => packageTotals(job), [job]);
  const note = strategyNote(job.strategy);

  const switchStrategy = async (s: Strategy) => {
    if (s === job.strategy) return;
    // přepočet z původních vstupů, ruční úpravy položek se obětují (jsou uloženy ve stavu před přepnutím)
    const qty = job.quantity;
    const { generatePackage } = await import('../engine');
    const pkg = generatePackage(job.trade, qty, job.unit, job.distance_km, s, profile, catalog);
    const subtotal = pkg.clientItems.reduce((x, c) => x + c.total, 0);
    await updateJob(job.id, {
      strategy: s,
      costs: pkg.costs,
      client_items: pkg.clientItems,
      materials: pkg.materials.map((m, i) => ({ ...m, reserved: job.materials[i]?.reserved ?? false, bought: job.materials[i]?.bought ?? false })),
      steps: pkg.steps,
      tools: pkg.tools,
      deposit_amount: job.deposit_amount > 0 ? job.deposit_amount : Math.round(subtotal * 0.4),
    });
  };

  const advance = async () => {
    const next = NEXT_STATUS[job.status];
    if (!next) return;
    const patch: Partial<Job> = { status: next.status };
    if (next.status === 'schvaleno') {
      patch.approved_at = new Date().toISOString();
    }
    if (next.status === 'fakturovano') {
      const num = `${profile.invoice_prefix}${String(profile.next_invoice_number).padStart(4, '0')}`;
      patch.invoice_number = job.invoice_number || num;
      patch.invoiced_at = new Date().toISOString();
      await updateJob(job.id, patch);
      if (!job.invoice_number) {
        await setProfile({ ...profile, next_invoice_number: profile.next_invoice_number + 1 });
      }
      return;
    }
    await updateJob(job.id, patch);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between print:hidden">
        <button onClick={onBack} className="text-sm text-amber-400 hover:underline flex items-center gap-1">
          <ArrowLeft className="w-4 h-4" /> Zpět
        </button>
        <div className="flex gap-2">
          {job.is_sample && <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">Ukázková data</span>}
          <StatusBadge status={job.status} labels={STATUS_LABELS} colors={{ koncept: 'bg-slate-500/15 text-slate-300 border-slate-500/30', odeslano: 'bg-amber-500/15 text-amber-300 border-amber-500/30', schvaleno: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30', v_realizaci: 'bg-sky-500/15 text-sky-300 border-sky-500/30', fakturovano: 'bg-teal-500/15 text-teal-300 border-teal-500/30', archivovano: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30' }} />
        </div>
      </div>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">{job.title}</h1>
            <div className="text-xs text-slate-400 mt-1">
              {client?.name ?? 'Bez klienta'} · {tradeLabel(job.trade)} · {job.quantity} {job.unit}
              {job.location ? ` · ${job.location}` : ''} · {formatDate(job.created_at)}
              {job.deadline ? ` · termín ${formatDate(job.deadline)}` : ''}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {NEXT_STATUS[job.status] && (
              <Button onClick={advance}>
                {(() => {
                  const Icon = NEXT_STATUS[job.status]!.icon;
                  return <Icon className="w-4 h-4" />;
                })()}
                {NEXT_STATUS[job.status]!.label}
              </Button>
            )}
            {(job.status === 'koncept' || job.status === 'odeslano') && (
              <>
                <Button
                  variant="danger"
                  onClick={async () => {
                    if (!confirm('Smazat tuto zakázku? Tato akce je nevratná.')) return;
                    await deleteJob(job.id);
                    onBack();
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                  Smazat
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => updateJob(job.id, { status: 'archivovano' })}
                >
                  <Archive className="w-4 h-4" />
                  Archivovat
                </Button>
              </>
            )}
          </div>
        </div>
      </Card>

      {!docView && (
        <>
          <div className="grid grid-cols-4 gap-1 print:hidden">
            {([
              ['kalkulace', 'Kalkulace', Calculator],
              ['material', 'Materiál', ShoppingBasket],
              ['postup', 'Postup', ListChecks],
              ['dokumenty', 'Dokumenty', FileText],
            ] as [TabKey, string, React.ElementType][]).map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={`flex flex-col sm:flex-row items-center justify-center gap-1.5 px-2 py-2.5 rounded-xl text-[11px] sm:text-sm font-medium transition-colors ${
                  tab === key ? 'bg-amber-500/15 text-amber-400' : 'text-slate-400 hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>

          {tab === 'kalkulace' && <CalcTab job={job} totals={totals} note={note} onSwitchStrategy={switchStrategy} onUpdate={updateJob} />}
          {tab === 'material' && <MaterialTab job={job} onUpdate={updateJob} />}
          {tab === 'postup' && <StepsTab job={job} onUpdate={updateJob} />}
          {tab === 'dokumenty' && <DocsTab job={job} client={clientInfo} onOpenDoc={(v) => setDocView(v)} />}
        </>
      )}

      {docView === 'nabidka' && <OfferDoc job={job} client={clientInfo} onBack={() => setDocView(null)} />}
      {docView === 'smlouva' && <ContractDoc job={job} client={clientInfo} onBack={() => setDocView(null)} />}
      {docView === 'protokol' && <ProtocolDoc job={job} client={clientInfo} onBack={() => setDocView(null)} />}
      {docView === 'zaloha' && (
        <InvoiceView job={job} client={clientInfo} deposit onBack={() => setDocView(null)} locked={false} />
      )}
      {docView === 'faktura' && (
        <InvoiceView
          job={job}
          client={clientInfo}
          deposit={false}
          onBack={() => setDocView(null)}
          locked={!['schvaleno', 'v_realizaci', 'fakturovano'].includes(job.status)}
        />
      )}
    </div>
  );
}

function CalcTab({
  job,
  totals,
  note,
  onSwitchStrategy,
  onUpdate,
}: {
  job: Job;
  totals: ReturnType<typeof packageTotals>;
  note: { pro: string; proti: string; intro: string };
  onSwitchStrategy: (s: Strategy) => void;
  onUpdate: (id: string, patch: Partial<Job>) => Promise<void>;
}) {
  const [extraName, setExtraName] = useState('');
  const [extraPrice, setExtraPrice] = useState('');

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="text-sm font-semibold mb-2">Strategie zakázky</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {(Object.keys(STRATEGY_LABELS) as Strategy[]).map((s) => (
            <button
              key={s}
              onClick={() => onSwitchStrategy(s)}
              className={`rounded-xl border px-3 py-3 text-left text-xs transition-colors ${
                job.strategy === s
                  ? 'border-amber-500/60 bg-amber-500/10 text-amber-300'
                  : 'border-slate-700 bg-slate-800/40 text-slate-300 hover:border-slate-500'
              }`}
            >
              <div className="font-semibold text-xs mb-1">{STRATEGY_LABELS[s]}</div>
              <div className="text-slate-400 leading-snug">{strategyNote(s).pro.split('.')[0]}.</div>
            </button>
          ))}
        </div>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-2.5 text-emerald-300">Pro: {note.pro}</div>
          <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-2.5 text-red-300">Proti: {note.proti}</div>
        </div>
        {job.strategy !== 'fer' && (
          <p className="text-[11px] text-slate-500 mt-2">
            Přepnutím strategie se položky přepočítají z původních vstupů zakázky — ruční úpravy z předchozího režimu se nahradí.
          </p>
        )}
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <h2 className="text-sm font-semibold mb-1 text-slate-400">Interní náklady (vidíte jen vy)</h2>
          <div className="space-y-1.5 text-sm">
            {job.costs.map((c, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  value={c.name}
                  onChange={(e) => {
                    const costs = [...job.costs];
                    costs[i] = { ...c, name: e.target.value };
                    onUpdate(job.id, { costs });
                  }}
                  className="flex-1 min-w-0 bg-transparent border-b border-transparent hover:border-slate-700 focus:border-amber-500 text-slate-300 text-sm py-1 focus:outline-none"
                />
                <input
                  type="number"
                  value={c.amount}
                  onChange={(e) => {
                    const costs = [...job.costs];
                    costs[i] = { ...c, amount: parseFloat(e.target.value) || 0 };
                    onUpdate(job.id, { costs });
                  }}
                  className="w-24 bg-slate-800/60 rounded px-2 py-1 text-right text-slate-100 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
                <span className="text-[11px] text-slate-500">Kč</span>
              </div>
            ))}
            <div className="flex justify-between border-t border-slate-700 pt-2 mt-2 font-semibold">
              <span className="text-slate-300">Celkem náklady</span>
              <span className="text-red-400">{formatKc(totals.totalCost)}</span>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold mb-1">Cena pro klienta</h2>
          <div className="space-y-2 text-sm">
            {job.client_items.map((c, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  value={c.name}
                  onChange={(e) => {
                    const items = [...job.client_items];
                    items[i] = { ...c, name: e.target.value };
                    onUpdate(job.id, { client_items: items });
                  }}
                  className="flex-1 min-w-0 bg-transparent border-b border-transparent hover:border-slate-700 focus:border-amber-500 text-slate-100 py-1 focus:outline-none text-sm"
                />
                <span className="text-[11px] text-slate-500 whitespace-nowrap">{c.qty} {c.unit}</span>
                <input
                  type="number"
                  value={c.unit_price}
                  onChange={(e) => {
                    const items = [...job.client_items];
                    const unit_price = parseFloat(e.target.value) || 0;
                    items[i] = { ...c, unit_price, total: Math.round(unit_price * c.qty) };
                    onUpdate(job.id, { client_items: items });
                  }}
                  className="w-20 bg-slate-800/60 rounded px-2 py-1 text-right text-slate-100 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
                <span className="w-20 text-right font-medium whitespace-nowrap">{formatKc(c.total)}</span>
              </div>
            ))}
            {job.extras.map((e, i) => (
              <div key={`x${i}`} className="flex items-center gap-2">
                <input
                  value={e.name}
                  onChange={(ev) => {
                    const extras = [...job.extras];
                    extras[i] = { ...e, name: ev.target.value };
                    onUpdate(job.id, { extras });
                  }}
                  className="flex-1 min-w-0 bg-transparent border-b border-transparent hover:border-slate-700 focus:border-amber-500 text-amber-300 py-1 focus:outline-none text-sm"
                />
                <input
                  type="number"
                  value={e.price}
                  onChange={(ev) => {
                    const extras = [...job.extras];
                    extras[i] = { ...e, price: parseFloat(ev.target.value) || 0 };
                    onUpdate(job.id, { extras });
                  }}
                  className="w-24 bg-slate-800/60 rounded px-2 py-1 text-right text-slate-100 text-sm focus:outline-none focus:ring-1 focus:ring-amber-500"
                />
                <button
                  onClick={() => onUpdate(job.id, { extras: job.extras.filter((_, x) => x !== i) })}
                  className="text-slate-500 hover:text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <div className="flex gap-2 pt-1">
              <input value={extraName} onChange={(e) => setExtraName(e.target.value)} placeholder="Vícepráce — popis" className="flex-1 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm focus:outline-none focus:border-amber-500" />
              <input value={extraPrice} onChange={(e) => setExtraPrice(e.target.value)} placeholder="Kč" type="number" className="w-24 rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-sm text-right focus:outline-none focus:border-amber-500" />
              <Button
                variant="secondary"
                onClick={() => {
                  if (!extraName.trim() || !parseFloat(extraPrice)) return;
                  const extras: ExtraLine[] = [...job.extras, { name: extraName.trim(), price: parseFloat(extraPrice) }];
                  onUpdate(job.id, { extras });
                  setExtraName('');
                  setExtraPrice('');
                }}
              >
                <Plus className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex justify-between border-t border-slate-700 pt-2 font-semibold">
              <span className="text-slate-300">Cena celkem (bez DPH)</span>
              <span className="text-emerald-400">{formatKc(totals.subtotal)}</span>
            </div>
          </div>
        </Card>
      </div>

      <Card className="border-emerald-500/30">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div>
            <div className="text-[11px] text-slate-400">Čistý zisk</div>
            <div className="text-xl font-bold text-emerald-400">{formatKc(totals.profit)}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Marže</div>
            <div className="text-xl font-bold text-emerald-400">{Math.round(totals.marginPct)} %</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Odhad času</div>
            <div className="text-xl font-bold text-slate-100">
              {(() => {
                const hours = job.client_items.find((c) => c.unit === 'hod')?.qty ?? 0;
                return `${hours} hod (~${Math.max(1, Math.ceil(hours / 8))} d)`;
              })()}
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}

function MaterialTab({ job, onUpdate }: { job: Job; onUpdate: (id: string, patch: Partial<Job>) => Promise<void> }) {
  return (
    <div className="space-y-4">
      <Card>
        <h2 className="text-sm font-semibold mb-3">Nákupní seznam (automaticky s rezervou 10 % na prořez)</h2>
        <div className="space-y-2">
          {job.materials.map((m, i) => (
            <div key={i} className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{m.name}</div>
                  <div className="text-xs text-slate-400">
                    {m.qty} {m.unit} × {formatKc(m.price)} = <span className="font-semibold text-slate-200">{formatKc(m.total)}</span>
                  </div>
                  {m.note && <div className="text-[11px] text-slate-500 mt-0.5">{m.note}</div>}
                </div>
              </div>
              <div className="flex gap-4 mt-2">
                <button
                  onClick={() => {
                    const materials = [...job.materials];
                    materials[i] = { ...m, reserved: !m.reserved };
                    onUpdate(job.id, { materials });
                  }}
                  className="flex items-center gap-1.5 text-xs text-slate-300"
                >
                  {m.reserved ? <CheckSquare className="w-4 h-4 text-amber-400" /> : <Square className="w-4 h-4 text-slate-500" />}
                  Rezervováno
                </button>
                <button
                  onClick={() => {
                    const materials = [...job.materials];
                    materials[i] = { ...m, bought: !m.bought };
                    onUpdate(job.id, { materials });
                  }}
                  className="flex items-center gap-1.5 text-xs text-slate-300"
                >
                  {m.bought ? <CheckSquare className="w-4 h-4 text-emerald-400" /> : <Square className="w-4 h-4 text-slate-500" />}
                  Koupeno
                </button>
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-between border-t border-slate-700 pt-3 mt-3 text-sm font-semibold">
          <span className="text-slate-300">Materiál celkem</span>
          <span>{formatKc(job.materials.reduce((s, m) => s + m.total, 0))}</span>
        </div>
        <p className="text-[11px] text-slate-500 mt-2">Ceny jsou orientační odhady dostupnosti — ověřte u dodavatele (např. Hornbach, DEK, Velkomoravský dřevozpracující dopravníak).</p>
      </Card>
    </div>
  );
}

function StepsTab({ job, onUpdate }: { job: Job; onUpdate: (id: string, patch: Partial<Job>) => Promise<void> }) {
  const [done, setDone] = useState<Record<number, boolean>>({});
  return (
    <div className="space-y-4">
      <Card>
        <h2 className="text-sm font-semibold mb-3">Pracovní postup krok za krokem</h2>
        <div className="space-y-1">
          {job.steps.map((s, i) => (
            <button
              key={i}
              onClick={() => setDone({ ...done, [i]: !done[i] })}
              className={`w-full flex items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${done[i] ? 'opacity-50' : 'hover:bg-slate-800/60'}`}
            >
              {done[i] ? <CheckSquare className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" /> : <Square className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />}
              <span className={`text-sm ${done[i] ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                <span className="text-amber-400 font-semibold mr-1.5">{i + 1}.</span>
                {s}
              </span>
            </button>
          ))}
        </div>
      </Card>
      <Card>
        <h2 className="text-sm font-semibold mb-3">Nářadí, které s sebou vzít</h2>
        <div className="flex flex-wrap gap-2">
          {job.tools.map((t, i) => (
            <span key={i} className="inline-flex items-center gap-1.5 rounded-full bg-slate-800/70 border border-slate-700 px-3 py-1.5 text-xs text-slate-200">
              <Hammer className="w-3.5 h-3.5 text-amber-400" />
              {t}
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}

type DocClient = { name: string; address: string; ico?: string } | null;

function DocsTab({ job, client, onOpenDoc }: { job: Job; client: DocClient; onOpenDoc: (v: 'nabidka' | 'smlouva' | 'protokol' | 'zaloha' | 'faktura') => void }) {
  const invoicingLocked = !['schvaleno', 'v_realizaci', 'fakturovano'].includes(job.status);
  const docs: { key: 'nabidka' | 'smlouva' | 'protokol' | 'zaloha' | 'faktura'; label: string; desc: string; locked?: boolean }[] = [
    { key: 'nabidka', label: 'Cenová nabídka pro klienta', desc: 'Bez interních marží a nákladů.' },
    { key: 'smlouva', label: 'Objednávka / Smlouva o dílo', desc: 'Základní vzor s doplněnými údaji obou stran.' },
    { key: 'protokol', label: 'Předávací protokol', desc: 'Seznam provedených prací a prostor pro potvrzení převzetí.' },
    { key: 'zaloha', label: 'Zálohová faktura', desc: 'Záloha na dílo s QR platbou.' },
    { key: 'faktura', label: 'Faktura (daňový doklad)', desc: 'Odemkne se po schválení zakázky klientem.', locked: invoicingLocked },
  ];
  return (
    <div className="space-y-2">
      {invoicingLocked && (
        <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-4 py-3 text-xs text-amber-300">
          Ostrá fakturace se odemkne po přepnutí zakázky do stavu „Schváleno“ (tlačítko nahoře). Tak se náklady zaevidují a nic se nepřepisuje ručně.
        </div>
      )}
      {docs.map((d) => (
        <button
          key={d.key}
          disabled={d.locked}
          onClick={() => !d.locked && onOpenDoc(d.key)}
          className={`w-full flex items-center justify-between gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors ${
            d.locked ? 'border-slate-800 bg-slate-900/40 opacity-50 cursor-not-allowed' : 'border-slate-800 bg-slate-900/60 hover:border-amber-500/50'
          }`}
        >
          <div>
            <div className="text-sm font-medium text-slate-100">{d.label}</div>
            <div className="text-xs text-slate-400">{d.desc}</div>
          </div>
          <FileText className="w-4 h-4 text-slate-500" />
        </button>
      ))}
      <p className="text-[11px] text-slate-500 pt-1">
        {client ? `Dokumenty se generují pro klienta ${client.name}.` : 'Zakázka nemá přiřazeného klienta — doplňte ho v CRM.'}
      </p>
    </div>
  );
}

function DocWrapper({ children, onBack, copyText, title }: { children: React.ReactNode; onBack: () => void; copyText: string; title: string }) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button variant="ghost" onClick={onBack}><ArrowLeft className="w-4 h-4" />Zpět na zakázku</Button>
        <PrintButton title={title} />
        <CopyTextButton text={copyText} label="Zkopírovat text pro e-mail/SMS/WhatsApp" />
      </div>
      <div className="print:shadow-none">{children}</div>
      <LegalNote />
    </div>
  );
}

function OfferDoc({ job, client, onBack }: { job: Job; client: DocClient; onBack: () => void }) {
  const { profile } = useStore();
  const note = strategyNote(job.strategy);
  const total = job.client_items.reduce((s, c) => s + c.total, 0) + job.extras.reduce((s, e) => s + e.price, 0);
  return (
    <DocWrapper onBack={onBack} copyText={offerText(job, client as never, profile)} title="nabídka">
      <div className="bg-white text-slate-900 p-8 rounded-xl print:p-0 print:rounded-none">
        <div className="border-b border-slate-300 pb-3 mb-4 flex justify-between items-start">
          <div>
            <div className="text-lg font-bold">{profile.company_name || profile.contact_name || 'Moje firma'}</div>
            <div className="text-xs text-slate-500 whitespace-pre-line">{profile.address}</div>
            <div className="text-xs text-slate-500">{profile.phone} {profile.email ? `· ${profile.email}` : ''}</div>
            <div className="text-xs text-slate-500">{profile.ico ? `IČO: ${profile.ico}` : ''} {profile.vat_payer ? '· Plátce DPH' : '· Neplátce DPH'}</div>
          </div>
          <div className="text-right">
            <div className="text-sm font-bold uppercase tracking-wide">Cenová nabídka</div>
            <div className="text-xs text-slate-500">Vygenerováno {formatDate(new Date().toISOString())}</div>
          </div>
        </div>
        <div className="text-xs mb-4">
          <div className="text-slate-500">Objednatel:</div>
          <div className="font-medium">{client?.name ?? '—'}</div>
          {client?.address && <div className="text-slate-600">{client.address}</div>}
        </div>
        <h2 className="text-base font-bold mb-1">{job.title}</h2>
        <p className="text-xs text-slate-600 mb-3 whitespace-pre-line">{job.description}</p>
        <p className="text-xs text-slate-700 mb-2">{note.intro}</p>
        <table className="w-full text-xs mt-2">
          <thead>
            <tr className="border-b border-slate-300 text-left text-slate-500">
              <th className="py-1.5 pr-2 font-medium">Položka</th>
              <th className="py-1.5 pr-2 font-medium text-right">Počet</th>
              <th className="py-1.5 pr-2 font-medium text-right">Cena/j.</th>
              <th className="py-1.5 font-medium text-right">Celkem</th>
            </tr>
          </thead>
          <tbody>
            {job.client_items.map((c, i) => (
              <tr key={i} className="border-b border-slate-200">
                <td className="py-1.5 pr-2">{c.name}</td>
                <td className="py-1.5 pr-2 text-right whitespace-nowrap">{c.qty} {c.unit}</td>
                <td className="py-1.5 pr-2 text-right whitespace-nowrap">{formatKc(c.unit_price)}</td>
                <td className="py-1.5 text-right whitespace-nowrap">{formatKc(c.total)}</td>
              </tr>
            ))}
            {job.extras.map((e, i) => (
              <tr key={`x${i}`} className="border-b border-slate-200">
                <td className="py-1.5 pr-2">{e.name} (vícepráce)</td>
                <td className="py-1.5 pr-2 text-right">1</td>
                <td className="py-1.5 pr-2 text-right">{formatKc(e.price)}</td>
                <td className="py-1.5 text-right">{formatKc(e.price)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td colSpan={3} className="pt-2 text-right font-medium">Celkem{profile.vat_payer ? ' bez DPH' : ''}:</td>
              <td className="pt-2 text-right font-bold text-sm">{formatKc(total)}</td>
            </tr>
            {profile.vat_payer && (
              <tr>
                <td colSpan={3} className="text-right">DPH {profile.vat_rate} %:</td>
                <td className="text-right">{formatKc(Math.round(total * (profile.vat_rate / 100)))}</td>
              </tr>
            )}
          </tfoot>
        </table>
        <div className="text-xs mt-4 space-y-1 text-slate-700">
          <div><span className="font-medium">Termín:</span> {job.deadline ? formatDate(job.deadline) : 'dohodou'} · odhadovaná doba prací viz rozpis.</div>
          <div><span className="font-medium">Nabídka neobsahuje:</span> {job.strategy === 'usporne' ? 'práce a materiál nesouvisející s uvedeným rozsahem, vyrovnání větších vad podkladu, odvoz stavebního odpadu nad rámec běžného úklidu.' : 'práce nesouvisející s uvedeným rozsahem — případné další práce řešíme dohodou jako vícepráce.'}</div>
          <div><span className="font-medium">Platnost nabídky:</span> 30 dní od data vygenerování.</div>
        </div>
        <div className="text-xs text-slate-500 mt-4">{profile.invoice_footer}</div>
      </div>
    </DocWrapper>
  );
}

function ContractDoc({ job, client, onBack }: { job: Job; client: DocClient; onBack: () => void }) {
  const { profile } = useStore();
  return (
    <DocWrapper onBack={onBack} copyText={contractText(job, client as never, profile)} title="smlouva">
      <div className="bg-white text-slate-900 p-8 rounded-xl print:p-0 print:rounded-none text-xs leading-relaxed">
        <h1 className="text-center font-bold text-base mb-4">SMLAVA O DÍLO / OBJEDNÁVKA</h1>
        <div className="space-y-1 mb-4">
          <div><span className="font-semibold">Dodavatel:</span> {profile.company_name || profile.contact_name}, {profile.address}{profile.ico ? `, IČO ${profile.ico}` : ''}{profile.dic ? `, DIČ ${profile.dic}` : ''}</div>
          <div>tel: {profile.phone}{profile.email ? `, e-mail: ${profile.email}` : ''}</div>
          <div className="mt-2"><span className="font-semibold">Objednatel:</span> {client?.name ?? '—'}{client?.address ? `, ${client.address}` : ''}{client?.ico ? `, IČO ${client.ico}` : ''}</div>
        </div>
        <p className="font-semibold mt-3">I. Předmět díla</p>
        <p>{job.title} — {job.description} ({tradeLabel(job.trade)}). Rozsah: {job.quantity} {job.unit}. Místo realizace: {(client?.address ?? job.location) || 'Nedohodnuto'}</p>
        
          
        <p className="font-semibold mt-3">II. Cena a platba</p>
        <p>
          Celková cena díla: {formatKc(job.client_items.reduce((s, c) => s + c.total, 0) + job.extras.reduce((s, e) => s + e.price, 0))}
          {profile.vat_payer ? ` + DPH ${profile.vat_rate} %` : ''}. Záloha: {formatKc(job.deposit_amount)} splatná po podpisu, zbytek po předání díla. Platba převodem na účet {profile.account_number}/{profile.bank_code}, variabilní symbol {job.variable_symbol || 'bude sdělen na faktuře'}.
        </p>
        <p className="font-semibold mt-3">III. Termín a průběh</p>
        <p>Termín dokončení: {job.deadline ? formatDate(job.deadline) : 'dohodnuto stranami'}. Objednatel zajistí přístup na pracoviště a připojení vody/elektřiny, pokud je potřeba.</p>
        <p className="font-semibold mt-3">IV. Převzetí díla</p>
        <p>Dodavatel oznámí dokončení, objednatel provede kontrolu a převezme dílo podpisem předávacího protokolu. Zjevné vady hlásí neprodleně, nejpozději při převzetí.</p>
        <p className="font-semibold mt-3">V. Závěrečná ustanovení</p>
        <p>Smlouva je vypracována ve dvou stejnopisech, po jednom pro každou stranu. Změny jsou platné jen písemně.</p>
        <div className="grid grid-cols-2 gap-8 mt-10 text-center">
          <div>
            <div className="border-t border-slate-400 pt-1">Dodavatel</div>
          </div>
          <div>
            <div className="border-t border-slate-400 pt-1">Objednatel</div>
          </div>
        </div>
        <div className="text-slate-500 mt-6">{profile.legal_clause}</div>
      </div>
    </DocWrapper>
  );
}

function ProtocolDoc({ job, client, onBack }: { job: Job; client: DocClient; onBack: () => void }) {
  const { profile } = useStore();
  return (
    <DocWrapper onBack={onBack} copyText={protocolText(job, client as never, profile)} title="protokol">
      <div className="bg-white text-slate-900 p-8 rounded-xl print:p-0 print:rounded-none text-xs leading-relaxed">
        <h1 className="text-center font-bold text-base mb-4">PŘEDÁVACÍ PROTOKOL</h1>
        <div className="space-y-1 mb-4">
          <div><span className="font-semibold">Zakázka:</span> {job.title}</div>
          <div><span className="font-semibold">Dodavatel:</span> {profile.company_name || profile.contact_name}{profile.ico ? `, IČO ${profile.ico}` : ''}</div>
          <div><span className="font-semibold">Objednatel:</span> {client?.name ?? '—'}</div>
          <div><span className="font-semibold">Místo realizace:</span> {client?.address ?? job.location}</div>
          <div><span className="font-semibold">Datum předání:</span> ____________________</div>
        </div>
        <p className="font-semibold mt-3">Provedené práce:</p>
        <ol className="list-decimal ml-5 space-y-0.5">
          {job.steps.map((s, i) => <li key={i}>{s}</li>)}
        </ol>
        {job.extras.length > 0 && (
          <>
            <p className="font-semibold mt-3">Vícepráce:</p>
            <ul className="list-disc ml-5">
              {job.extras.map((e, i) => <li key={i}>{e.name} — {formatKc(e.price)}</li>)}
            </ul>
          </>
        )}
        <p className="font-semibold mt-3">Použitý materiál:</p>
        <ul className="list-disc ml-5">
          {job.materials.map((m, i) => <li key={i}>{m.name} — {m.qty} {m.unit}</li>)}
        </ul>
        <p className="font-semibold mt-3">Zjištěné vady při převzetí:</p>
        <p className="border border-slate-300 rounded p-3 min-h-16">________________________________________________________________</p>
        <div className="grid grid-cols-2 gap-8 mt-10 text-center">
          <div>
            <div className="border-t border-slate-400 pt-1">Dodavatel</div>
          </div>
          <div>
            <div className="border-t border-slate-400 pt-1">Objednatel (převzetí)</div>
          </div>
        </div>
      </div>
    </DocWrapper>
  );
}

function InvoiceView({ job, client, deposit, onBack, locked }: { job: Job; client: DocClient; deposit: boolean; onBack: () => void; locked: boolean }) {
  const { profile } = useStore();
  if (locked) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" onClick={onBack}><ArrowLeft className="w-4 h-4" />Zpět</Button>
        <Card>
          <p className="text-sm text-slate-300">Ostrá fakturace je zamčená. Odemkne se automaticky, jakmile klient zakázku schválí (stav „Schváleno“).</p>
        </Card>
      </div>
    );
  }
  return (
    <DocWrapper onBack={onBack} copyText={InvoiceText(job, client as never, profile, deposit)} title={deposit ? 'zálohová faktura' : 'faktura'}>
      <InvoiceDoc job={job} client={client as never} profile={profile} deposit={deposit} />
    </DocWrapper>
  );
}
export default JobDetailPage;

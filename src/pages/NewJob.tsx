import { useMemo, useState } from 'react';
import { useStore } from '../store';
import { TRADES, generatePackage, packageTotals, STRATEGY_TUNING } from '../engine';
import { UNIT_OPTIONS, formatKc, STRATEGY_LABELS, type Client, type Job, type Strategy } from '../types';
import { Card, Field, TextArea, Button, Select } from '../ui';

export function NewJobPage({ onOpenJob, onNavigate }: { onOpenJob: (id: string) => void; onNavigate: (p: string) => void }) {
  const { clients, profile, catalog, addClient, addJob } = useStore();

  const [mode, setMode] = useState<'existing' | 'new'>('existing');
  const [clientId, setClientId] = useState('');
  const [newClient, setNewClient] = useState({ name: '', phone: '', email: '', address: '', ico: '', dic: '' });
  const [trade, setTrade] = useState('podlahy');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unit, setUnit] = useState('m2');
  const [distanceKm, setDistanceKm] = useState('');
  const [location, setLocation] = useState('');
  const [deadline, setDeadline] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const preview = useMemo(() => {
    const qty = parseFloat(quantity) || 0;
    const km = parseFloat(distanceKm) || 0;
    if (qty <= 0) return null;
    const pkg = generatePackage(trade, qty, unit, km, 'fer', profile, catalog);
    const totals = packageTotals(pkg);
    return { pkg, totals };
  }, [quantity, distanceKm, trade, unit, profile, catalog]);

  const tradeObj = TRADES[trade] ?? TRADES.vlastni;

  const submit = async () => {
    setError(null);
    const qty = parseFloat(quantity);
    if (!qty || qty <= 0) {
      setError('Zadejte plochu nebo množství větší než nula.');
      return;
    }
    if (mode === 'new' && !newClient.name.trim()) {
      setError('Zadejte jméno nebo firmu klienta.');
      return;
    }
    if (mode === 'existing' && !clientId) {
      setError('Vyberte klienta nebo přepněte na „Nový klient“.');
      return;
    }
    setSaving(true);
    try {
      let cId = clientId;
      if (mode === 'new') {
        const c = await addClient({ ...newClient, is_sample: false, notes: '' });
        if (!c) throw new Error('Klienta se nepodařilo uložit.');
        cId = c.id;
      }
      const pkg = generatePackage(trade, qty, unit, parseFloat(distanceKm) || 0, 'fer', profile, catalog);
      const subtotal = pkg.clientItems.reduce((s, c) => s + c.total, 0);
      const job = await addJob({
        client_id: cId,
        title: title.trim() || `${TRADES[trade]?.label ?? 'Zakázka'} — ${qty} ${unit}`,
        trade,
        description,
        location,
        quantity: qty,
        unit,
        distance_km: parseFloat(distanceKm) || 0,
        deadline: deadline || null,
        status: 'koncept',
        strategy: 'fer',
        costs: pkg.costs,
        client_items: pkg.clientItems,
        extras: [],
        materials: pkg.materials,
        steps: pkg.steps,
        tools: pkg.tools,
        deposit_amount: Math.round(subtotal * 0.4),
        variable_symbol: String(Math.floor(100000 + Math.random() * 899999)),
        invoice_number: '',
        approved_at: null,
        invoiced_at: null,
        paid: false,
        is_sample: false,
        notes: '',
      });
      if (!job) throw new Error('Zakázku se nepodařilo uložit.');
      onOpenJob(job.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Nastala chyba při ukládání.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Nová zakázka</h1>

      <Card>
        <h2 className="text-sm font-semibold mb-3">1. Klient</h2>
        <div className="flex gap-2 mb-3">
          <button
            onClick={() => setMode('existing')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${mode === 'existing' ? 'bg-amber-500/15 text-amber-400' : 'bg-slate-800 text-slate-400'}`}
          >
            Existující klient
          </button>
          <button
            onClick={() => setMode('new')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${mode === 'new' ? 'bg-amber-500/15 text-amber-400' : 'bg-slate-800 text-slate-400'}`}
          >
            Nový klient
          </button>
        </div>
        {mode === 'existing' ? (
          clients.length === 0 ? (
            <p className="text-sm text-slate-400">
              Nemáte zatím žádné klienty. <button className="text-amber-400 underline" onClick={() => setMode('new')}>Přidejte nového</button> nebo je spravujte v sekci Zakázky & CRM.
            </p>
          ) : (
            <Select label="Vyberte klienta" value={clientId} onChange={setClientId}>
              <option value="">— vyberte —</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
          )
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Jméno / firma *" value={newClient.name} onChange={(v) => setNewClient({ ...newClient, name: v })} />
            <Field label="Telefon" value={newClient.phone} onChange={(v) => setNewClient({ ...newClient, phone: v })} />
            <Field label="E-mail" value={newClient.email} onChange={(v) => setNewClient({ ...newClient, email: v })} />
            <Field label="Adresa realizace" value={newClient.address} onChange={(v) => setNewClient({ ...newClient, address: v })} />
            <Field label="IČO (volitelné)" value={newClient.ico} onChange={(v) => setNewClient({ ...newClient, ico: v })} />
            <Field label="DIČ (volitelné)" value={newClient.dic} onChange={(v) => setNewClient({ ...newClient, dic: v })} />
          </div>
        )}
      </Card>

      <Card>
        <h2 className="text-sm font-semibold mb-3">2. Obor a zadání</h2>
        <div className="flex flex-wrap gap-2 mb-3">
          {Object.entries(TRADES).map(([key, t]) => (
            <button
              key={key}
              onClick={() => {
                setTrade(key);
                setUnit(t.unit);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                trade === key ? 'bg-amber-500/15 text-amber-400 border-amber-500/40' : 'bg-slate-800/60 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="space-y-3">
          <Field label="Název zakázky (volitelné — vygeneruje se automaticky)" value={title} onChange={setTitle} placeholder={`${tradeObj.label} — ${quantity || '…'} ${unit}`} />
          <TextArea label="Popis zadání / poznámka" value={description} onChange={setDescription} placeholder="Např.: pokládka vinylové podlahy v obývacím pokoji, podklad je vyrovnaný…" />
        </div>
      </Card>

      <Card>
        <h2 className="text-sm font-semibold mb-3">3. Parametry</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label={`Rozsah (${unit}) *`} value={quantity} onChange={setQuantity} type="number" placeholder="např. 45" />
          <Select label="Jednotka" value={unit} onChange={setUnit}>
            {UNIT_OPTIONS.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </Select>
          <Field label="Vzdálenost dopravy (km tam i zpět se počítá samo)" value={distanceKm} onChange={setDistanceKm} type="number" placeholder="např. 25" />
          <Field label="Místo realizace / lokalita" value={location} onChange={setLocation} placeholder="např. Praha 5" />
          <Field label="Požadovaný termín" value={deadline} onChange={setDeadline} type="date" />
        </div>
      </Card>

      {preview && (
        <Card className="border-amber-500/30">
          <h2 className="text-sm font-semibold mb-1 text-amber-400">Náhled kalkulace (režim Fér)</h2>
          <p className="text-xs text-slate-400 mb-3">
            Po vygenerování okamžitě přepnete mezi režimy Fér / Max zisk / Úsporný přímo v detailu zakázky.
          </p>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-lg bg-slate-800/60 p-2">
              <div className="text-slate-400">Materiál</div>
              <div className="font-bold text-sm">{formatKc(preview.pkg.costs[0].amount)}</div>
            </div>
            <div className="rounded-lg bg-slate-800/60 p-2">
              <div className="text-slate-400">Cena pro klienta</div>
              <div className="font-bold text-sm">{formatKc(preview.totals.subtotal)}</div>
            </div>
            <div className="rounded-lg bg-slate-800/60 p-2">
              <div className="text-slate-400">Čistý zisk</div>
              <div className="font-bold text-sm text-emerald-400">{formatKc(preview.totals.profit)} ({Math.round(preview.totals.marginPct)} %)</div>
            </div>
          </div>
          <div className="text-xs text-slate-400 mt-3">
            Odhad: {preview.pkg.hours} hod (~{preview.pkg.days} den/dní) včetně časové rezervy. Materiál s rezervou 10 % na prořez.
          </div>
        </Card>
      )}

      {error && (
        <div className="rounded-xl bg-red-900/30 border border-red-800/60 px-4 py-3 text-sm text-red-300">{error}</div>
      )}

      <Button onClick={submit} disabled={saving} className="w-full sm:w-auto">
        {saving ? 'Generuji…' : 'Vygenerovat kompletní balíček zakázky'}
      </Button>
    </div>
  );
}

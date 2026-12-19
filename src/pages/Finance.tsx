import { useMemo, useState } from 'react';
import { Download, Wallet, TrendingUp, Settings, Trash2, AlertTriangle } from 'lucide-react';
import { useStore } from '../store';
import { formatKc, formatDate, type Job } from '../types';
import { Button, Card, Field, TextArea } from '../ui';
import { packageTotals } from '../engine';

const MONTHS = ['Led', 'Úno', 'Bře', 'Dub', 'Kvě', 'Čer', 'Čvc', 'Srp', 'Zář', 'Říj', 'Lis', 'Pro'];

const COUNTED: Job['status'][] = ['schvaleno', 'v_realizaci', 'fakturovano'];

function jobRevenue(j: Job) {
  return j.client_items.reduce((s, c) => s + c.total, 0) + j.extras.reduce((s, e) => s + e.price, 0);
}
function jobCost(j: Job) {
  return j.costs.reduce((s, c) => s + c.amount, 0);
}

export function FinancePage() {
  const { jobs, profile, setProfile, deleteSampleData, clients, catalog } = useStore();
  const [draft, setDraft] = useState(profile);
  const [saved, setSaved] = useState(false);

  const monthly = useMemo(() => {
    const rows: { month: string; revenue: number; cost: number; profit: number }[] = [];
    for (let m = 0; m < 12; m++) rows.push({ month: MONTHS[m], revenue: 0, cost: 0, profit: 0 });
    const year = new Date().getFullYear();
    jobs
      .filter((j) => COUNTED.includes(j.status))
      .forEach((j) => {
        const d = new Date(j.approved_at ?? j.created_at);
        if (d.getFullYear() !== year) return;
        rows[d.getMonth()].revenue += jobRevenue(j);
        rows[d.getMonth()].cost += jobCost(j);
      });
    rows.forEach((r) => (r.profit = r.revenue - r.cost));
    return rows;
  }, [jobs]);

  const totals = useMemo(
    () =>
      monthly.reduce(
        (acc, r) => ({ revenue: acc.revenue + r.revenue, cost: acc.cost + r.cost, profit: acc.profit + r.profit }),
        { revenue: 0, cost: 0, profit: 0 },
      ),
    [monthly],
  );

  const exportCsv = () => {
    const lines: string[] = [];
    lines.push('Zakazka;Klient;Stav;Vystaveno;Trzba;Naklady;Zisk;Zaplaceno');
    jobs
      .filter((j) => COUNTED.includes(j.status))
      .forEach((j) => {
        const client = clients.find((c) => c.id === j.client_id)?.name ?? '';
        const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
        lines.push(
          [
            esc(j.title),
            esc(client),
            esc(j.status),
            esc(formatDate(j.invoiced_at ?? j.approved_at)),
            jobRevenue(j),
            jobCost(j),
            jobRevenue(j) - jobCost(j),
            j.paid ? 'ano' : 'ne',
          ].join(';'),
        );
      });
    lines.push('');
    lines.push('Mesic;Trzby;Naklady;Zisk');
    monthly.forEach((r) => lines.push([r.month, r.revenue, r.cost, r.profit].join(';')));
    lines.push(`CELKEM;${totals.revenue};${totals.cost};${totals.profit}`);
    const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `uctovnictvi_${new Date().getFullYear()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveProfile = async () => {
    await setProfile({
      ...draft,
      hourly_rate: parseFloat(String(draft.hourly_rate)) || 0,
      km_rate: parseFloat(String(draft.km_rate)) || 0,
      vat_rate: parseFloat(String(draft.vat_rate)) || 0,
      next_invoice_number: parseInt(String(draft.next_invoice_number), 10) || 1,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const maxBar = Math.max(...monthly.map((r) => Math.max(r.revenue, r.cost)), 1);
  const hasSamples = jobs.some((j) => j.is_sample) || clients.some((c) => c.is_sample) || catalog.some((c) => c.is_sample);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Finance & Nastavení</h1>

      <div className="grid grid-cols-3 gap-3">
        <Card className="text-center">
          <Wallet className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
          <div className="text-base sm:text-lg font-bold">{formatKc(totals.revenue)}</div>
          <div className="text-[11px] text-slate-400">Tržby {new Date().getFullYear()}</div>
        </Card>
        <Card className="text-center">
          <Download className="w-5 h-5 text-red-400 mx-auto mb-1" />
          <div className="text-base sm:text-lg font-bold">{formatKc(totals.cost)}</div>
          <div className="text-[11px] text-slate-400">Náklady</div>
        </Card>
        <Card className="text-center">
          <TrendingUp className="w-5 h-5 text-amber-400 mx-auto mb-1" />
          <div className="text-base sm:text-lg font-bold text-emerald-400">{formatKc(totals.profit)}</div>
          <div className="text-[11px] text-slate-400">Čistý zisk</div>
        </Card>
      </div>

      <Card>
        <div className="flex items-center justify-between mb-3 gap-2">
          <h2 className="text-sm font-semibold">Přehled po měsících</h2>
          <Button variant="secondary" onClick={exportCsv}>
            <Download className="w-4 h-4" />
            Export CSV
          </Button>
        </div>
        <div className="space-y-2">
          {monthly.map((r) => (
            <div key={r.month} className="grid grid-cols-[3rem_1fr_auto] items-center gap-2 text-xs">
              <span className="text-slate-400">{r.month}</span>
              <div className="h-2.5 rounded-full bg-slate-800 overflow-hidden flex">
                <div className="h-full bg-emerald-500 transition-all" style={{ width: `${(r.revenue / maxBar) * 100}%` }} />
                <div className="h-full bg-red-500/70 transition-all" style={{ width: `${(r.cost / maxBar) * 100}%` }} />
              </div>
              <span className={r.profit >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                {r.revenue || r.cost ? formatKc(r.profit) : '—'}
              </span>
            </div>
          ))}
        </div>
        <div className="flex gap-4 text-[11px] text-slate-400 mt-2">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Tržby</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500/70 inline-block" /> Náklady</span>
        </div>
      </Card>

      <Card>
        <h2 className="text-sm font-semibold mb-3 flex items-center gap-2">
          <Settings className="w-4 h-4 text-amber-400" />
          Profil řemeslníka (předvyplňuje dokumenty a faktury)
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Jméno / Firma" value={draft.company_name} onChange={(v) => setDraft({ ...draft, company_name: v })} />
          <Field label="Kontaktní jméno" value={draft.contact_name} onChange={(v) => setDraft({ ...draft, contact_name: v })} />
          <Field label="IČO" value={draft.ico} onChange={(v) => setDraft({ ...draft, ico: v })} />
          <Field label="DIČ" value={draft.dic} onChange={(v) => setDraft({ ...draft, dic: v })} />
          <Field label="Sídlo / adresa" value={draft.address} onChange={(v) => setDraft({ ...draft, address: v })} />
          <Field label="Telefon" value={draft.phone} onChange={(v) => setDraft({ ...draft, phone: v })} />
          <Field label="E-mail" value={draft.email} onChange={(v) => setDraft({ ...draft, email: v })} />
          <label className="flex items-end gap-2 text-sm pb-2.5">
            <input
              type="checkbox"
              checked={draft.vat_payer}
              onChange={(e) => setDraft({ ...draft, vat_payer: e.target.checked })}
              className="w-4 h-4 accent-amber-500"
            />
            Jsem plátce DPH
          </label>
          <Field label="Číslo účtu" value={draft.account_number} onChange={(v) => setDraft({ ...draft, account_number: v })} placeholder="123456789" />
          <Field label="Kód banky" value={draft.bank_code} onChange={(v) => setDraft({ ...draft, bank_code: v })} placeholder="0800" />
          <Field label="IBAN (volitelné — vygeneruje se samo)" value={draft.iban} onChange={(v) => setDraft({ ...draft, iban: v })} />
          <Field label="Výchozí hodinová sazba (Kč)" value={draft.hourly_rate} onChange={(v) => setDraft({ ...draft, hourly_rate: parseFloat(v) || 0 })} type="number" />
          <Field label="Sazba za km (Kč)" value={draft.km_rate} onChange={(v) => setDraft({ ...draft, km_rate: parseFloat(v) || 0 })} type="number" />
          <Field label="Sazba DPH (%)" value={draft.vat_rate} onChange={(v) => setDraft({ ...draft, vat_rate: parseFloat(v) || 0 })} type="number" />
          <Field label="Předčíslí faktur" value={draft.invoice_prefix} onChange={(v) => setDraft({ ...draft, invoice_prefix: v })} />
          <Field label="Další číslo faktury" value={draft.next_invoice_number} onChange={(v) => setDraft({ ...draft, next_invoice_number: parseInt(v, 10) || 1 })} type="number" />
        </div>
        <div className="mt-3 space-y-3">
          <TextArea label="Text v patičce faktur" value={draft.invoice_footer} onChange={(v) => setDraft({ ...draft, invoice_footer: v })} rows={2} />
          <TextArea label="Právní doložka / vyloučení odpovědnosti" value={draft.legal_clause} onChange={(v) => setDraft({ ...draft, legal_clause: v })} rows={3} />
        </div>
        <div className="flex items-center gap-3 mt-3">
          <Button onClick={saveProfile}>Uložit nastavení</Button>
          {saved && <span className="text-sm text-emerald-400">Uloženo</span>}
        </div>
      </Card>

      <Card className="border-red-900/40">
        <h2 className="text-sm font-semibold mb-2 flex items-center gap-2 text-red-300">
          <AlertTriangle className="w-4 h-4" />
          Ukázková data
        </h2>
        <p className="text-xs text-slate-400 mb-3">
          {hasSamples
            ? 'Aplikace obsahuje ukázkové klienty, zakázky a katalog, abyste okamžitě viděli, jak systém funguje.'
            : 'Ukázková data jsou smazaná — aplikace obsahuje jen vaše vlastní záznamy.'}
        </p>
        <Button
          variant="danger"
          disabled={!hasSamples}
          onClick={() => {
            if (confirm('Odstranit všechny ukázkové klienty, zakázky a položky katalogu?')) deleteSampleData();
          }}
        >
          <Trash2 className="w-4 h-4" />
          Vymazat ukázková data
        </Button>
      </Card>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        Právní doložka: aplikace generuje vzorové podklady (nabídky, smlouvy, protokoly, faktury) a nenahrazuje
        právní či daňové poradenství. Před použitím si dokumenty nechte zkontrolovat odborníkem.
      </p>
    </div>
  );
}

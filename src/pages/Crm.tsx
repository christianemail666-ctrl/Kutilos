import { useMemo, useState } from 'react';
import { Search, Briefcase, Plus, Trash2, Phone, Mail, MapPin, Building2, ChevronRight, Users } from 'lucide-react';
import { useStore } from '../store';
import { formatKc, formatDate, STATUS_COLORS, STATUS_LABELS } from '../types';
import { Card, Button, EmptyState, TextArea, Field, StatusBadge } from '../ui';
import { tradeLabel } from '../engine';

export function CrmPage({ onOpenJob, onNavigate }: { onOpenJob: (id: string) => void; onNavigate: (p: string) => void }) {
  const { clients, jobs, addClient, updateClient, deleteClient } = useStore();
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [newClient, setNewClient] = useState({ name: '', phone: '', email: '', address: '', ico: '', dic: '', notes: '' });
  const [notesDraft, setNotesDraft] = useState('');

  const filtered = useMemo(
    () => clients.filter((c) => c.name.toLowerCase().includes(query.toLowerCase()) || c.address.toLowerCase().includes(query.toLowerCase())),
    [clients, query],
  );

  const clientJobs = (id: string) => jobs.filter((j) => j.client_id === id);
  const clientSpend = (id: string) =>
    jobs
      .filter((j) => j.client_id === id && ['schvaleno', 'v_realizaci', 'fakturovano'].includes(j.status))
      .reduce((s, j) => s + j.client_items.reduce((x, c) => x + c.total, 0) + j.extras.reduce((x, e) => x + e.price, 0), 0);

  const open = clients.find((c) => c.id === openId) ?? null;

  if (open) {
    const cj = clientJobs(open.id);
    return (
      <div className="space-y-4">
        <button onClick={() => setOpenId(null)} className="text-sm text-amber-400 hover:underline print:hidden">← Zpět na seznam klientů</button>
        <Card>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-xl font-bold">{open.name}</h1>
              <div className="text-xs text-slate-400 mt-1">
                {formatDate(open.created_at)} · Celková utracená částka: <span className="text-emerald-400 font-semibold">{formatKc(clientSpend(open.id))}</span>
              </div>
            </div>
            <Button
              variant="danger"
              onClick={async () => {
                if (cj.length > 0 && !confirm('Klient má přiřazené zakázky. Při smazání klienta se zakázky zachovají, ale ztratí vazbu. Pokračovat?')) return;
                await deleteClient(open.id);
                setOpenId(null);
              }}
            >
              <Trash2 className="w-4 h-4" />
              Smazat
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4 text-sm text-slate-300">
            {open.phone && <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-slate-500" />{open.phone}</div>}
            {open.email && <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-slate-500" />{open.email}</div>}
            {open.address && <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-slate-500" />{open.address}</div>}
            {open.ico && <div className="flex items-center gap-2"><Building2 className="w-4 h-4 text-slate-500" />IČO: {open.ico}{open.dic ? `, DIČ: ${open.dic}` : ''}</div>}
          </div>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold mb-3">Historie zakázek ({cj.length})</h2>
          {cj.length === 0 ? (
            <p className="text-sm text-slate-400">Zatím žádné zakázky.</p>
          ) : (
            <div className="space-y-2">
              {cj.map((j) => (
                <button key={j.id} onClick={() => onOpenJob(j.id)} className="w-full flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 hover:border-slate-600 transition-colors text-left">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate">{j.title}</div>
                    <div className="text-xs text-slate-400">{formatDate(j.created_at)} · {tradeLabel(j.trade)}</div>
                  </div>
                  <StatusBadge status={j.status} labels={STATUS_LABELS} colors={STATUS_COLORS} />
                  <ChevronRight className="w-4 h-4 text-slate-500" />
                </button>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="text-sm font-semibold mb-2">Interní poznámky (vidíte jen vy)</h2>
          <TextArea label="Interní poznámka" value={notesDraft || open.notes} onChange={setNotesDraft} rows={3} placeholder="Např. vždy doma po 17 h, preferuje telefon…" />
          <Button
            className="mt-2"
            variant="secondary"
            onClick={async () => {
              await updateClient(open.id, { notes: notesDraft || open.notes });
              setNotesDraft('');
            }}
          >
            Uložit poznámku
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Zakázky & CRM</h1>
        <Button onClick={() => setAdding(!adding)} variant={adding ? 'secondary' : 'primary'}>
          <Plus className="w-4 h-4" />
          Nový klient
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Hledat klienta podle jména nebo adresy…"
          className="w-full rounded-xl bg-slate-900 border border-slate-700 pl-10 pr-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
        />
      </div>

      {adding && (
        <Card>
          <h2 className="text-sm font-semibold mb-3">Nový klient</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Jméno / firma *" value={newClient.name} onChange={(v) => setNewClient({ ...newClient, name: v })} />
            <Field label="Telefon" value={newClient.phone} onChange={(v) => setNewClient({ ...newClient, phone: v })} />
            <Field label="E-mail" value={newClient.email} onChange={(v) => setNewClient({ ...newClient, email: v })} />
            <Field label="Adresa" value={newClient.address} onChange={(v) => setNewClient({ ...newClient, address: v })} />
            <Field label="IČO" value={newClient.ico} onChange={(v) => setNewClient({ ...newClient, ico: v })} />
            <Field label="DIČ" value={newClient.dic} onChange={(v) => setNewClient({ ...newClient, dic: v })} />
          </div>
          <Button
            className="mt-3"
            onClick={async () => {
              if (!newClient.name.trim()) return;
              const c = await addClient({ ...newClient, is_sample: false, notes: '' });
              if (c) setOpenId(c.id);
              setAdding(false);
              setNewClient({ name: '', phone: '', email: '', address: '', ico: '', dic: '', notes: '' });
            }}
          >
            Uložit klienta
          </Button>
        </Card>
      )}

      {filtered.length === 0 ? (
        <EmptyState icon={clients.length === 0 ? Users : Search} title={clients.length === 0 ? 'Žádní klienti' : 'Nic nenalezeno'} hint={clients.length === 0 ? 'Přidejte prvního klienta tlačítkem „Nový klient“.' : 'Zkuste jiné hledané slovo.'} />
      ) : (
        <div className="space-y-2">
          {filtered.map((c) => {
            const cj = clientJobs(c.id);
            return (
              <button key={c.id} onClick={() => setOpenId(c.id)} className="w-full rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 hover:border-slate-600 transition-colors text-left">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm">{c.name}</div>
                    <div className="text-xs text-slate-400 mt-0.5 truncate">{c.address || c.phone || c.email}</div>
                    <div className="text-xs mt-1">
                      <span className="text-slate-400">{cj.length} zakázek · utraceno </span>
                      <span className="text-emerald-400 font-medium">{formatKc(clientSpend(c.id))}</span>
                    </div>
                  </div>
                  <Briefcase className="w-4 h-4 text-slate-500 shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

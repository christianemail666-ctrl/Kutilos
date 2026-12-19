import { useState } from 'react';
import { Package, Plus, Pencil, Trash2, Search } from 'lucide-react';
import { useStore } from '../store';
import { formatKc, type CatalogItem, type ItemKind } from '../types';
import { Button, Card, EmptyState, Field } from '../ui';

const KIND_LABELS: Record<ItemKind, string> = {
  material: 'Materiál',
  labour: 'Práce',
  transport: 'Doprava',
};

const emptyItem = { name: '', kind: 'material' as ItemKind, unit: 'ks', purchase_price: '', sale_price: '' };

export function CatalogPage() {
  const { catalog, addCatalogItem, updateCatalogItem, deleteCatalogItem } = useStore();
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<typeof emptyItem>(emptyItem);
  const [adding, setAdding] = useState(false);

  const filtered = catalog.filter((c) => c.name.toLowerCase().includes(query.toLowerCase()));

  const startEdit = (item: CatalogItem) => {
    setEditingId(item.id);
    setDraft({
      name: item.name,
      kind: item.kind,
      unit: item.unit,
      purchase_price: String(item.purchase_price),
      sale_price: String(item.sale_price),
    });
  };

  const reset = () => {
    setAdding(false);
    setEditingId(null);
    setDraft(emptyItem);
  };

  const itemForm = (onSave: () => void) => (
    <Card>
      <h2 className="text-sm font-semibold mb-3">{adding ? 'Nová položka' : 'Úprava položky'}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label="Název *" value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} />
        <label className="block">
          <span className="block text-xs font-medium text-slate-400 mb-1">Typ</span>
          <select
            value={draft.kind}
            onChange={(e) => setDraft({ ...draft, kind: e.target.value as ItemKind })}
            className="w-full rounded-lg bg-slate-900 border border-slate-700 px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
          >
            <option value="material">Materiál</option>
            <option value="labour">Práce</option>
            <option value="transport">Doprava</option>
          </select>
        </label>
        <Field label="Jednotka (m2, hod, ks…)" value={draft.unit} onChange={(v) => setDraft({ ...draft, unit: v })} />
        <Field label="Nákupní cena (Kč)" value={draft.purchase_price} onChange={(v) => setDraft({ ...draft, purchase_price: v })} type="number" />
        <Field label="Prodejní cena (Kč)" value={draft.sale_price} onChange={(v) => setDraft({ ...draft, sale_price: v })} type="number" />
      </div>
      <div className="flex gap-2 mt-3">
        <Button onClick={onSave}>Uložit</Button>
        <Button variant="secondary" onClick={reset}>Zrušit</Button>
      </div>
    </Card>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Materiál & Ceník</h1>
        <Button onClick={() => { reset(); setAdding(true); }} variant="primary">
          <Plus className="w-4 h-4" />
          Přidat
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Hledat v katalogu…"
          className="w-full rounded-xl bg-slate-900 border border-slate-700 pl-10 pr-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors"
        />
      </div>

      {adding && itemForm(saveNew)}

      {editingId && !adding && itemForm(saveEdit)}

      {filtered.length === 0 ? (
        <EmptyState
          icon={Package}
          title={catalog.length === 0 ? 'Katalog je prázdný' : 'Nic nenalezeno'}
          hint={catalog.length === 0 ? 'Přidejte první položku — materiál, práci nebo dopravu s cenami.' : undefined}
        />
      ) : (
        <div className="space-y-2">
          {filtered.map((item) => (
            <Card key={item.id} className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-sm font-medium">{item.name}</div>
                <div className="text-xs text-slate-400 mt-0.5">
                  {KIND_LABELS[item.kind]} · {item.unit} · nákup {formatKc(item.purchase_price)} → prodej{' '}
                  <span className="text-emerald-400 font-medium">{formatKc(item.sale_price)}</span>
                  {item.sale_price > 0 && item.purchase_price > 0 && (
                    <span className="text-slate-500"> · marže {Math.round(((item.sale_price - item.purchase_price) / item.sale_price) * 100)} %</span>
                  )}
                </div>
              </div>
              <div className="flex gap-1 shrink-0">
                <button onClick={() => startEdit(item)} className="p-2 rounded-lg text-slate-400 hover:text-amber-400 hover:bg-slate-800">
                  <Pencil className="w-4 h-4" />
                </button>
                <button onClick={() => deleteCatalogItem(item.id)} className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );

  async function saveEdit() {
    if (!editingId || !draft.name.trim()) return;
    await updateCatalogItem(editingId, {
      name: draft.name.trim(),
      kind: draft.kind,
      unit: draft.unit,
      purchase_price: parseFloat(draft.purchase_price) || 0,
      sale_price: parseFloat(draft.sale_price) || 0,
    });
    reset();
  }

  async function saveNew() {
    if (!draft.name.trim()) return;
    await addCatalogItem({
      name: draft.name.trim(),
      kind: draft.kind,
      unit: draft.unit,
      purchase_price: parseFloat(draft.purchase_price) || 0,
      sale_price: parseFloat(draft.sale_price) || 0,
      is_sample: false,
    });
    reset();
  }
}

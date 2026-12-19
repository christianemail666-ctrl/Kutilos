import { useMemo } from 'react';
import {
  Briefcase,
  Clock,
  TrendingUp,
  Wallet,
  Plus,
  ChevronRight,
} from 'lucide-react';
import { useStore } from '../store';
import { formatKc, formatDate, STATUS_COLORS, STATUS_LABELS, type JobStatus } from '../types';
import { StatusBadge, Card, Button, EmptyState } from '../ui';

export function DashboardPage({ onNavigate, onOpenJob }: { onNavigate: (p: string) => void; onOpenJob: (id: string) => void }) {
  const { jobs } = useStore();

  const stats = useMemo(() => {
    const active = jobs.filter((j) => ['schvaleno', 'v_realizaci'].includes(j.status));
    const pending = jobs.filter((j) => ['koncept', 'odeslano'].includes(j.status));
    const jobTotal = (j: (typeof jobs)[number]) =>
      j.client_items.reduce((s, c) => s + c.total, 0) + j.extras.reduce((s, e) => s + e.price, 0);
    const jobCost = (j: (typeof jobs)[number]) => j.costs.reduce((s, c) => s + c.amount, 0);

    const month = new Date().getMonth();
    const year = new Date().getFullYear();
    const expectedProfit = active
      .concat(jobs.filter((j) => j.status === 'fakturovano'))
      .filter((j) => {
        const d = new Date(j.approved_at ?? j.created_at);
        return d.getMonth() === month && d.getFullYear() === year;
      })
      .reduce((s, j) => s + (jobTotal(j) - jobCost(j)), 0);

    const revenue = jobs
      .filter((j) => ['schvaleno', 'v_realizaci', 'fakturovano'].includes(j.status))
      .reduce((s, j) => s + jobTotal(j), 0);
    const costs = jobs
      .filter((j) => ['schvaleno', 'v_realizaci', 'fakturovano'].includes(j.status))
      .reduce((s, j) => s + jobCost(j), 0);

    return { activeCount: active.length, pendingCount: pending.length, expectedProfit, revenue, costs };
  }, [jobs]);

  const recent = jobs.slice(0, 6);
  const maxBar = Math.max(stats.revenue, stats.costs, 1);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold print:hidden">Přehled</h1>
        <Button onClick={() => onNavigate('nova')} className="print:hidden">
          <Plus className="w-4 h-4" />
          Nová zakázka
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 print:hidden">
        <Card className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 flex items-center justify-center shrink-0">
            <Briefcase className="w-5 h-5 text-sky-400" />
          </div>
          <div>
            <div className="text-2xl font-bold leading-none">{stats.activeCount}</div>
            <div className="text-[11px] text-slate-400 mt-1">Aktivní zakázky</div>
          </div>
        </Card>
        <Card className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <div className="text-2xl font-bold leading-none">{stats.pendingCount}</div>
            <div className="text-[11px] text-slate-400 mt-1">Čeká na schválení</div>
          </div>
        </Card>
        <Card className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <div className="text-lg font-bold leading-none">{formatKc(stats.expectedProfit)}</div>
            <div className="text-[11px] text-slate-400 mt-1">Očekávaný zisk tento měsíc</div>
          </div>
        </Card>
        <Card className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-500/15 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5 text-teal-400" />
          </div>
          <div>
            <div className="text-lg font-bold leading-none">{formatKc(stats.revenue - stats.costs)}</div>
            <div className="text-[11px] text-slate-400 mt-1">Čistý zisk (tržby − náklady)</div>
          </div>
        </Card>
      </div>

      <Card className="print:hidden">
        <h2 className="text-sm font-semibold mb-3">Tržby vs. náklady (schválené a realizované zakázky)</h2>
        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-400">Tržby</span>
              <span className="font-medium">{formatKc(stats.revenue)}</span>
            </div>
            <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${(stats.revenue / maxBar) * 100}%` }} />
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-400">Náklady (interní)</span>
              <span className="font-medium">{formatKc(stats.costs)}</span>
            </div>
            <div className="h-3 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full rounded-full bg-red-500/80 transition-all" style={{ width: `${(stats.costs / maxBar) * 100}%` }} />
            </div>
          </div>
        </div>
      </Card>

      <div>
        <h2 className="text-sm font-semibold mb-3 print:hidden">Poslední zakázky</h2>
        {recent.length === 0 ? (
          <EmptyState icon={Briefcase} title="Zatím žádné zakázky" hint="Vytvořte první zakázku tlačítkem „Nová zakázka“ — aplikace vám automaticky připraví kalkulaci, materiál i dokumenty." />
        ) : (
          <div className="space-y-2">
            {recent.map((j) => (
              <button
                key={j.id}
                onClick={() => onOpenJob(j.id)}
                className="w-full flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-4 py-3 hover:border-slate-600 transition-colors text-left"
              >
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-sm truncate">{j.title}</div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {formatDate(j.created_at)} · {j.quantity} {j.unit}
                  </div>
                </div>
                <StatusBadge status={j.status} labels={STATUS_LABELS} colors={STATUS_COLORS} />
                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

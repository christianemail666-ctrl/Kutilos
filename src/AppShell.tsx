import { useState } from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  Briefcase,
  Package,
  Wallet,
  Sun,
  Moon,
  LogOut,
  Menu,
  X,
  Hammer,
} from 'lucide-react';
import { useStore } from './store';

export type PageKey =
  | 'dashboard'
  | 'nova'
  | 'zakazky'
  | 'katalog'
  | 'finance';

interface NavProps {
  page: PageKey;
  onNavigate: (p: PageKey) => void;
  onOpenJob: (id: string) => void;
}

const NAV_ITEMS: { key: PageKey; label: string; icon: React.ElementType }[] = [
  { key: 'dashboard', label: 'Přehled', icon: LayoutDashboard },
  { key: 'nova', label: 'Nová zakázka', icon: PlusCircle },
  { key: 'zakazky', label: 'Zakázky & CRM', icon: Briefcase },
  { key: 'katalog', label: 'Materiál & Ceník', icon: Package },
  { key: 'finance', label: 'Finance & Nastavení', icon: Wallet },
];

export function AppShell({
  page,
  onNavigate,
  children,
}: {
  page: PageKey;
  onNavigate: (p: PageKey) => void;
  children: React.ReactNode;
}) {
  const { theme, setTheme, signOut } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);

  const navBtn = (item: (typeof NAV_ITEMS)[number], mobile: boolean) => {
    const Icon = item.icon;
    const active = page === item.key;
    return (
      <button
        key={item.key}
        onClick={() => {
          onNavigate(item.key);
          setMenuOpen(false);
        }}
        className={
          mobile
            ? `flex flex-col items-center gap-0.5 py-2 px-1 rounded-lg text-[10px] font-medium transition-colors ${
                active ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
              }`
            : `flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                active
                  ? 'bg-amber-500/15 text-amber-400'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
              }`
        }
      >
        <Icon className="w-5 h-5" />
        {item.label}
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 w-64 flex-col border-r border-slate-800 bg-slate-900/60 px-3 py-4">
        <div className="flex items-center gap-2 px-3 pb-6">
          <div className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center">
            <Hammer className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <div className="font-bold text-sm leading-tight">KutilOS</div>
            <div className="text-[11px] text-slate-400">Řemeslo v jednom</div>
          </div>
        </div>
        <nav className="flex flex-col gap-1 flex-1">{NAV_ITEMS.map((i) => navBtn(i, false))}</nav>
        <div className="pt-3 border-t border-slate-800 flex flex-col gap-1">
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 transition-colors"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            {theme === 'dark' ? 'Světlý režim' : 'Tmavý režim'}
          </button>
          <button
            onClick={() => signOut()}
            className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-slate-400 hover:bg-slate-800/60 hover:text-slate-200 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Odhlásit se
          </button>
        </div>
      </aside>

      {/* Mobile header */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between px-4 h-14 bg-slate-950/90 backdrop-blur border-b border-slate-800 print:hidden">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500 flex items-center justify-center">
            <Hammer className="w-4 h-4 text-slate-950" />
          </div>
          <span className="font-bold text-sm">KutilOS</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-200"
          >
            {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-200"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {menuOpen && (
        <div className="md:hidden fixed inset-0 z-20 bg-slate-950/95 pt-14 px-4 print:hidden">
          <nav className="flex flex-col gap-1 mt-4">
            {NAV_ITEMS.map((i) => {
              const Icon = i.icon;
              const active = page === i.key;
              return (
                <button
                  key={i.key}
                  onClick={() => {
                    onNavigate(i.key);
                    setMenuOpen(false);
                  }}
                  className={`flex items-center gap-3 px-4 py-4 rounded-xl text-base ${
                    active ? 'bg-amber-500/15 text-amber-400' : 'text-slate-300'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  {i.label}
                </button>
              );
            })}
            <button
              onClick={() => signOut()}
              className="flex items-center gap-3 px-4 py-4 rounded-xl text-base text-slate-400"
            >
              <LogOut className="w-5 h-5" />
              Odhlásit se
            </button>
          </nav>
        </div>
      )}

      {/* Bottom mobile nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 grid grid-cols-5 border-t border-slate-800 bg-slate-900/95 backdrop-blur print:hidden">
        {NAV_ITEMS.map((i) => navBtn(i, true))}
      </nav>

      <main className="md:pl-64 pb-20 md:pb-8 print:!pl-0">
        <div className="max-w-5xl mx-auto px-4 py-6 print:p-0 print:max-w-none">{children}</div>
      </main>
    </div>
  );
}

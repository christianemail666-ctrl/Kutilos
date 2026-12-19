import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { StoreProvider, useStore } from './store';
import { AppShell, type PageKey } from './AppShell';
import { AuthScreen } from './AuthScreen';
import { DashboardPage } from './pages/Dashboard';
import { NewJobPage } from './pages/NewJob';
import { CrmPage } from './pages/Crm';
import { JobDetailPage } from './pages/JobDetail';
import { CatalogPage } from './pages/Catalog';
import { FinancePage } from './pages/Finance';

function Shell() {
  const { signedIn, authReady, offline } = useStore();
  const [page, setPage] = useState<PageKey>('dashboard');
  const [openJobId, setOpenJobId] = useState<string | null>(null);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
      </div>
    );
  }

  if (!signedIn) return <AuthScreen />;

  const navigate = (p: string) => {
    setOpenJobId(null);
    setPage(p as PageKey);
  };

  if (openJobId) {
    return (
      <AppShell page={page} onNavigate={navigate}>
        <JobDetailPage jobId={openJobId} onBack={() => setOpenJobId(null)} />
      </AppShell>
    );
  }

  return (
    <AppShell page={page} onNavigate={navigate}>
      {page === 'dashboard' && <DashboardPage onNavigate={navigate} onOpenJob={setOpenJobId} />}
      {page === 'nova' && <NewJobPage onOpenJob={setOpenJobId} onNavigate={navigate} />}
      {page === 'zakazky' && <CrmPage onOpenJob={setOpenJobId} onNavigate={navigate} />}
      {page === 'katalog' && <CatalogPage />}
      {page === 'finance' && <FinancePage />}
      {offline && (
        <p className="text-center text-[11px] text-slate-500 mt-6 print:hidden">
          Offline režim — data se ukládají do tohoto zařízení.
        </p>
      )}
    </AppShell>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}

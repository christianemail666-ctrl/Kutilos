import { useState } from 'react';
import { Hammer, LogIn, UserPlus } from 'lucide-react';
import { useStore } from './store';
import { Button, Field } from './ui';

export function AuthScreen() {
  const { signIn, signUp, theme, setTheme } = useStore();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Zadejte e-mail a heslo.');
      return;
    }
    setBusy(true);
    const err = mode === 'signin' ? await signIn(email.trim(), password) : await signUp(email.trim(), password);
    if (err) setError(err);
    setBusy(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center px-4 relative">
      <button
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        className="absolute top-4 right-4 text-xs text-slate-400 hover:text-slate-200 border border-slate-700 rounded-lg px-3 py-2 transition-colors"
      >
        {theme === 'dark' ? 'Světlý režim' : 'Tmavý režim'}
      </button>
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-amber-500 flex items-center justify-center mb-3">
            <Hammer className="w-7 h-7 text-slate-950" />
          </div>
          <h1 className="text-2xl font-bold">KutilOS</h1>
          <p className="text-sm text-slate-400 mt-1">All-in-One pro řemeslníky a OSVČ</p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-3">
          <div className="flex gap-2">
            <button
              onClick={() => setMode('signin')}
              className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${mode === 'signin' ? 'bg-amber-500/15 text-amber-400' : 'bg-slate-800 text-slate-400'}`}
            >
              Přihlášení
            </button>
            <button
              onClick={() => setMode('signup')}
              className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${mode === 'signup' ? 'bg-amber-500/15 text-amber-400' : 'bg-slate-800 text-slate-400'}`}
            >
              Registrace
            </button>
          </div>
          <Field label="E-mail" value={email} onChange={setEmail} type="email" placeholder="vas@email.cz" />
          <Field label="Heslo" value={password} onChange={setPassword} type="password" placeholder="min. 6 znaků" />
          {error && <p className="text-sm text-red-400">{error}</p>}
          <Button onClick={submit} disabled={busy} className="w-full">
            {busy ? (
              'Počkejte…'
            ) : mode === 'signin' ? (
              <>
                <LogIn className="w-4 h-4" /> Přihlásit se
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" /> Vytvořit účet
              </>
            )}
          </Button>
        </div>
        <p className="text-[11px] text-slate-500 text-center mt-4">
          Vaše data se ukládají do bezpečné databáze — na každém zařízení vidíte totéž.
        </p>
      </div>
    </div>
  );
}

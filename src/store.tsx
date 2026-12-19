import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { CatalogItem, Client, Job, Profile } from './types';
import { defaultProfile, buildSampleJobs, sampleCatalog, sampleClients } from './sample';
import { supabase, supabaseEnabled } from './supabaseClient';

const uid = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

const LS = {
  profile: 'kutilos_profile',
  clients: 'kutilos_clients',
  catalog: 'kutilos_catalog',
  jobs: 'kutilos_jobs',
  seeded: 'kutilos_seeded',
};

function lsGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function lsSet(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // úložiště nedostupné — data zůstanou jen v paměti do reloadu
  }
}

interface Store {
  authReady: boolean;
  signedIn: boolean;
  offline: boolean;
  profile: Profile;
  clients: Client[];
  catalog: CatalogItem[];
  jobs: Job[];
  theme: 'dark' | 'light';
  setTheme: (t: 'dark' | 'light') => void;
  setProfile: (p: Profile) => Promise<void>;
  addClient: (c: Partial<Client>) => Promise<Client | null>;
  updateClient: (id: string, patch: Partial<Client>) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;
  addCatalogItem: (c: Partial<CatalogItem>) => Promise<void>;
  updateCatalogItem: (id: string, patch: Partial<CatalogItem>) => Promise<void>;
  deleteCatalogItem: (id: string) => Promise<void>;
  addJob: (j: Partial<Job>) => Promise<Job | null>;
  updateJob: (id: string, patch: Partial<Job>) => Promise<void>;
  deleteJob: (id: string) => Promise<void>;
  deleteSampleData: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string) => Promise<string | null>;
  signOut: () => Promise<void>;
}

const StoreContext = createContext<Store | null>(null);

export function useStore(): Store {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('StoreContext missing');
  return ctx;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [authReady, setAuthReady] = useState(!supabaseEnabled);
  const [signedIn, setSignedIn] = useState(false);
  const [profile, setProfileState] = useState<Profile>(defaultProfile);
  const [clients, setClients] = useState<Client[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [dataLoaded, setDataLoaded] = useState(false);

  const setTheme = (t: 'dark' | 'light') => {
    setThemeState(t);
    try {
      localStorage.setItem('theme', t);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Offline režim (bez Supabase proměnných): načti z localStorage, poprvé naplň ukázkovými daty
  useEffect(() => {
    if (supabaseEnabled) return;
    const savedClients = lsGet<Client[]>(LS.clients, []);
    const savedCatalog = lsGet<CatalogItem[]>(LS.catalog, []);
    const savedJobs = lsGet<Job[]>(LS.jobs, []);
    const savedProfile = { ...defaultProfile, ...lsGet<Partial<Profile>>(LS.profile, {}) };

    if (!lsGet<boolean>(LS.seeded, false)) {
      const cList: Client[] = sampleClients.map((c) => ({ ...c, id: uid(), created_at: new Date().toISOString() }));
      const catList: CatalogItem[] = sampleCatalog.map((c) => ({ ...c, id: uid(), created_at: new Date().toISOString() }));
      const jobList: Job[] = buildSampleJobs(cList, catList, savedProfile).map((j) => ({
        ...(j as Job),
        id: uid(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }));
      setClients(cList);
      setCatalog(catList);
      setJobs(jobList);
      lsSet(LS.clients, cList);
      lsSet(LS.catalog, catList);
      lsSet(LS.jobs, jobList);
      lsSet(LS.seeded, true);
    } else {
      setClients(savedClients);
      setCatalog(savedCatalog);
      setJobs(savedJobs);
    }
    setProfileState(savedProfile);
    setDataLoaded(true);
  }, []);

  // Online režim: auth
  useEffect(() => {
    if (!supabase || !supabaseEnabled) return;
    supabase.auth.getSession().then(({ data }) => {
      setSignedIn(!!data.session);
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(!!session);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Online režim: data z databáze + naplnění ukázkovými daty při prvním přihlášení
  useEffect(() => {
    if (!supabase || !supabaseEnabled) return;
    if (!signedIn) {
      setClients([]);
      setCatalog([]);
      setJobs([]);
      setDataLoaded(true);
      return;
    }
    (async () => {
      setDataLoaded(false);
      const { data: userData } = await supabase!.auth.getUser();
      const userId = userData.user?.id;
      if (!userId) {
        setDataLoaded(true);
        return;
      }

      const pRes = await supabase!.from('profiles').select('*').eq('id', userId).maybeSingle();
      let prof = pRes.data as Profile | null;
      if (!prof) {
        const ins = await supabase!
          .from('profiles')
          .insert({ id: userId, contact_name: userData.user?.email ?? '' })
          .select()
          .maybeSingle();
        prof = ins.data as Profile | null;
      }
      if (prof) setProfileState({ ...defaultProfile, ...prof });

      let cRes = await supabase!.from('clients').select('*').order('created_at');
      if (!prof?.seeded && (cRes.data ?? []).length === 0) {
        const insC = await supabase!.from('clients').insert(sampleClients).select();
        const insCat = await supabase!.from('catalog_items').insert(sampleCatalog).select();
        const cList = (insC.data ?? []) as Client[];
        const catList = (insCat.data ?? []) as CatalogItem[];
        if (cList.length > 0) {
          const jobRows = buildSampleJobs(cList, catList, { ...defaultProfile, ...(prof ?? {}) });
          await supabase!.from('jobs').insert(jobRows);
        }
        if (prof) {
          await supabase!.from('profiles').update({ seeded: true }).eq('id', userId);
        }
        cRes = await supabase!.from('clients').select('*').order('created_at');
      }

      const [catRes, jRes] = await Promise.all([
        supabase!.from('catalog_items').select('*').order('name'),
        supabase!.from('jobs').select('*').order('created_at', { ascending: false }),
      ]);

      setClients((cRes.data ?? []) as Client[]);
      setCatalog((catRes.data ?? []) as CatalogItem[]);
      setJobs((jRes.data ?? []) as Job[]);
      setDataLoaded(true);
    })();
  }, [signedIn]);

  const value = useMemo<Store>(() => {
    const offline = !supabaseEnabled;

    const persistProfile = async (p: Profile) => {
      setProfileState(p);
      if (offline) {
        lsSet(LS.profile, p);
        return;
      }
      const { data: userData } = await supabase!.auth.getUser();
      if (userData.user?.id) await supabase!.from('profiles').update(p).eq('id', userData.user.id);
    };

    return {
      authReady: authReady && dataLoaded,
      signedIn: offline ? true : signedIn,
      offline,
      profile,
      clients,
      catalog,
      jobs,
      theme,
      setTheme,
      setProfile: persistProfile,
      addClient: async (c) => {
        if (offline) {
          const row = { ...c, id: uid(), created_at: new Date().toISOString() } as Client;
          const next = [...clients, row];
          setClients(next);
          lsSet(LS.clients, next);
          return row;
        }
        const res = await supabase!.from('clients').insert(c).select().maybeSingle();
        if (res.data) setClients((prev) => [...prev, res.data as Client]);
        return (res.data as Client | null) ?? null;
      },
      updateClient: async (id, patch) => {
        if (offline) {
          const next = clients.map((c) => (c.id === id ? { ...c, ...patch } : c));
          setClients(next);
          lsSet(LS.clients, next);
          return;
        }
        setClients((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
        await supabase!.from('clients').update(patch).eq('id', id);
      },
      deleteClient: async (id) => {
        if (offline) {
          const next = clients.filter((c) => c.id !== id);
          setClients(next);
          lsSet(LS.clients, next);
          return;
        }
        setClients((prev) => prev.filter((c) => c.id !== id));
        await supabase!.from('clients').delete().eq('id', id);
      },
      addCatalogItem: async (c) => {
        if (offline) {
          const row = { ...c, id: uid(), created_at: new Date().toISOString() } as CatalogItem;
          const next = [...catalog, row];
          setCatalog(next);
          lsSet(LS.catalog, next);
          return;
        }
        const res = await supabase!.from('catalog_items').insert(c).select().maybeSingle();
        if (res.data) setCatalog((prev) => [...prev, res.data as CatalogItem]);
      },
      updateCatalogItem: async (id, patch) => {
        if (offline) {
          const next = catalog.map((c) => (c.id === id ? { ...c, ...patch } : c));
          setCatalog(next);
          lsSet(LS.catalog, next);
          return;
        }
        setCatalog((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
        await supabase!.from('catalog_items').update(patch).eq('id', id);
      },
      deleteCatalogItem: async (id) => {
        if (offline) {
          const next = catalog.filter((c) => c.id !== id);
          setCatalog(next);
          lsSet(LS.catalog, next);
          return;
        }
        setCatalog((prev) => prev.filter((c) => c.id !== id));
        await supabase!.from('catalog_items').delete().eq('id', id);
      },
      addJob: async (j) => {
        if (offline) {
          const row = {
            ...j,
            id: uid(),
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          } as Job;
          const next = [row, ...jobs];
          setJobs(next);
          lsSet(LS.jobs, next);
          return row;
        }
        const res = await supabase!.from('jobs').insert(j).select().maybeSingle();
        if (res.data) setJobs((prev) => [res.data as Job, ...prev]);
        return (res.data as Job | null) ?? null;
      },
      updateJob: async (id, patch) => {
        if (offline) {
          const next = jobs.map((j) =>
            j.id === id ? { ...j, ...patch, updated_at: new Date().toISOString() } : j,
          );
          setJobs(next);
          lsSet(LS.jobs, next);
          return;
        }
        setJobs((prev) =>
          prev.map((j) => (j.id === id ? { ...j, ...patch, updated_at: new Date().toISOString() } : j)),
        );
        await supabase!.from('jobs').update({ ...patch, updated_at: new Date().toISOString() }).eq('id', id);
      },
      deleteJob: async (id) => {
        if (offline) {
          const next = jobs.filter((j) => j.id !== id);
          setJobs(next);
          lsSet(LS.jobs, next);
          return;
        }
        setJobs((prev) => prev.filter((j) => j.id !== id));
        await supabase!.from('jobs').delete().eq('id', id);
      },
      deleteSampleData: async () => {
        if (offline) {
          const nextClients = clients.filter((c) => !c.is_sample);
          const nextCatalog = catalog.filter((c) => !c.is_sample);
          const nextJobs = jobs.filter((j) => !j.is_sample);
          setClients(nextClients);
          setCatalog(nextCatalog);
          setJobs(nextJobs);
          lsSet(LS.clients, nextClients);
          lsSet(LS.catalog, nextCatalog);
          lsSet(LS.jobs, nextJobs);
          lsSet(LS.seeded, true);
          return;
        }
        await supabase!.from('jobs').delete().eq('is_sample', true);
        await supabase!.from('catalog_items').delete().eq('is_sample', true);
        await supabase!.from('clients').delete().eq('is_sample', true);
        setJobs((prev) => prev.filter((j) => !j.is_sample));
        setCatalog((prev) => prev.filter((c) => !c.is_sample));
        setClients((prev) => prev.filter((c) => !c.is_sample));
      },
      signIn: async (email, password) => {
        if (offline) return null;
        const { error } = await supabase!.auth.signInWithPassword({ email, password });
        return error ? translateAuthError(error.message) : null;
      },
      signUp: async (email, password) => {
        if (offline) return null;
        const { error } = await supabase!.auth.signUp({ email, password });
        return error ? translateAuthError(error.message) : null;
      },
      signOut: async () => {
        if (offline) return;
        await supabase!.auth.signOut();
      },
    };
  }, [authReady, signedIn, profile, clients, catalog, jobs, theme]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

function translateAuthError(message: string): string {
  if (message.includes('Invalid login credentials')) return 'Nesprávný e-mail nebo heslo.';
  if (message.includes('already registered')) return 'Tento e-mail už je zaregistrovaný.';
  if (message.includes('Password should be at least')) return 'Heslo musí mít alespoň 6 znaků.';
  if (message.includes('rate limit')) return 'Příliš mnoho pokusů, zkuste to za chvíli.';
  return message;
}

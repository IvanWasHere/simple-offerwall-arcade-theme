import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, type AnchorHTMLAttributes, type ReactNode } from 'react';
import { api, clearToken, config, fingerprint, getToken, onUnauthorized, recaptcha, setToken } from './api';
import type { Me } from './types';

/* ---------- data loading ---------- */

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [state, set] = useState<{ data?: T; error?: unknown; loading: boolean }>({ loading: true });
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    set((s) => ({ ...s, loading: true, error: undefined }));
    fn().then(
      (data) => alive && set({ data, loading: false }),
      (error) => alive && set((s) => ({ data: s.data, error, loading: false })),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { ...state, reload: useCallback(() => setN((x) => x + 1), []), setData: (d: T) => set({ data: d, loading: false }) };
}

/* ---------- router (History API, mounted under config.userBaseUrl) ---------- */

const base = config.userBaseUrl === '/' ? '' : config.userBaseUrl;
const subscribe = (cb: () => void) => {
  window.addEventListener('popstate', cb);
  return () => window.removeEventListener('popstate', cb);
};
const currentPath = () => {
  const p = window.location.pathname;
  const rel = base && p.startsWith(base) ? p.slice(base.length) : p;
  return '/' + rel.replace(/^\/+|\/+$/g, '');
};

export function usePath() {
  return useSyncExternalStore(subscribe, currentPath);
}

export function navigate(to: string, replace = false) {
  const url = base + (to === '/' ? '/' : to);
  window.history[replace ? 'replaceState' : 'pushState'](null, '', url);
  window.dispatchEvent(new PopStateEvent('popstate'));
  window.scrollTo(0, 0);
}

export function Link({ to, children, ...rest }: { to: string; children: ReactNode } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      href={base + to}
      {...rest}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        navigate(to);
      }}
    >
      {children}
    </a>
  );
}

/* ---------- auth ---------- */

interface Auth {
  me: Me | null;
  booting: boolean;
  refresh: () => Promise<void>;
  login: (email: string, password: string, remember: boolean) => Promise<void>;
  register: (email: string, password: string, remember: boolean, name?: string) => Promise<void>;
  logout: () => Promise<void>;
}
const Ctx = createContext<Auth | null>(null);
const REF = 'sow_ref';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [booting, setBooting] = useState(!!getToken());

  const refresh = useCallback(async () => {
    if (!getToken()) return setMe(null);
    try {
      setMe(await api<Me>('/me'));
    } catch {
      /* 401 handled below */
    }
  }, []);

  useEffect(() => {
    // referral links: <dashboard>/r/<code>
    const m = window.location.pathname.match(/\/r\/([A-Za-z0-9_-]{1,64})\/?$/);
    if (m) {
      try {
        localStorage.setItem(REF, m[1]);
      } catch {
        /* storage blocked */
      }
      navigate('/', true);
    }
    if (getToken()) refresh().finally(() => setBooting(false));
    const off = onUnauthorized(() => setMe(null));
    const t = window.setInterval(() => document.visibilityState === 'visible' && getToken() && refresh(), 60000);
    return () => {
      off();
      clearInterval(t);
    };
  }, [refresh]);

  const lang = navigator.languages?.[0] || navigator.language || 'en';
  const value = useMemo<Auth>(
    () => ({
      me,
      booting,
      refresh,
      async login(email, password, remember) {
        const fp = await fingerprint();
        const r = await api<{ token: string }>('/auth/login', { method: 'POST', body: { email, password, fingerprint: fp, client_hints: fp.client_hints, language: lang }, silent401: true });
        setToken(r.token, remember);
        await refresh();
      },
      async register(email, password, remember, name) {
        const fp = await fingerprint();
        let ref = '';
        try {
          ref = localStorage.getItem(REF) || '';
        } catch {
          /* ignore */
        }
        const r = await api<{ token: string }>('/auth/register', {
          method: 'POST',
          body: { email, password, fingerprint: fp, client_hints: fp.client_hints, language: lang, recaptcha_token: await recaptcha('signup'), ref: ref || undefined, display_name: name || undefined },
          silent401: true,
        });
        setToken(r.token, remember);
        try {
          localStorage.removeItem(REF);
        } catch {
          /* ignore */
        }
        await refresh();
      },
      async logout() {
        await api('/auth/logout', { method: 'POST', silent401: true }).catch(() => undefined);
        clearToken();
        setMe(null);
      },
    }),
    [me, booting, refresh, lang],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): Auth {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth outside AuthProvider');
  return c;
}

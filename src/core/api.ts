/**
 * SimpleOfferwall theme core: config, token storage, REST client and device fingerprint.
 * Contract: theme-docs.md in the SimpleOfferwall plugin folder.
 */

export interface SowConfig {
  apiBase: string;
  userBaseUrl: string;
  siteName: string;
  currency: string;
  currencySingular: string;
  currencyPlural: string;
  usdToCurrency: number;
  rememberMe: boolean;
  recaptchaSiteKey: string;
  shoutboxEnabled: boolean;
  theme: string;
  themeAssetsUrl: string;
}

declare global {
  interface Window {
    SOW_CONFIG?: Partial<SowConfig>;
    grecaptcha?: { ready: (cb: () => void) => void; execute: (key: string, o: { action: string }) => Promise<string> };
  }
}

const raw: Partial<SowConfig> = window.SOW_CONFIG || {};
const trim = (s: string) => s.replace(/\/+$/, '');

export const config: SowConfig = {
  apiBase: trim(raw.apiBase || '/wp-json/simpleofferwall/v1'),
  userBaseUrl: trim(raw.userBaseUrl || '/surveys'),
  siteName: raw.siteName || 'Rewards',
  currency: raw.currency || 'USD',
  currencySingular: raw.currencySingular || 'Coin',
  currencyPlural: raw.currencyPlural || 'Coins',
  usdToCurrency: Number(raw.usdToCurrency) > 0 ? Number(raw.usdToCurrency) : 100,
  rememberMe: !!raw.rememberMe,
  recaptchaSiteKey: raw.recaptchaSiteKey || '',
  shoutboxEnabled: raw.shoutboxEnabled !== false,
  theme: raw.theme || '',
  themeAssetsUrl: raw.themeAssetsUrl || '',
};

/* ---------- token ---------- */

const TOKEN = 'sow_token';
const tryDo = <T,>(fn: () => T, fb: T): T => {
  try {
    return fn();
  } catch {
    return fb;
  }
};
export const getToken = () => tryDo(() => sessionStorage.getItem(TOKEN) || localStorage.getItem(TOKEN), null);
export function setToken(t: string, remember: boolean) {
  clearToken();
  tryDo(() => (remember && config.rememberMe ? localStorage : sessionStorage).setItem(TOKEN, t), undefined);
}
export function clearToken() {
  tryDo(() => sessionStorage.removeItem(TOKEN), undefined);
  tryDo(() => localStorage.removeItem(TOKEN), undefined);
}

/* ---------- errors ---------- */

export class ApiError extends Error {
  constructor(message: string, public code: string, public status: number, public data: Record<string, unknown> = {}) {
    super(message);
  }
}
export const errText = (e: unknown) => (e instanceof Error && e.message ? e.message : 'Something went wrong. Please try again.');

const unauthorized = new Set<() => void>();
export const onUnauthorized = (fn: () => void) => {
  unauthorized.add(fn);
  return () => void unauthorized.delete(fn);
};

/* ---------- fetch ---------- */

type Query = Record<string, string | number | boolean | undefined | null>;
export interface Opts {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE';
  body?: unknown;
  query?: Query;
  silent401?: boolean;
}

let hints: Promise<Record<string, unknown> | null> | null = null;
function clientHints() {
  if (!hints) {
    const uad = (navigator as Navigator & { userAgentData?: { getHighEntropyValues?: (h: string[]) => Promise<Record<string, unknown>> } }).userAgentData;
    hints = uad?.getHighEntropyValues
      ? uad.getHighEntropyValues(['architecture', 'bitness', 'brands', 'mobile', 'model', 'platform', 'platformVersion', 'fullVersionList']).catch(() => null)
      : Promise.resolve(null);
  }
  return hints;
}

export async function api<T>(path: string, o: Opts = {}): Promise<T> {
  let url = config.apiBase + path;
  if (o.query) {
    const qs = new URLSearchParams();
    Object.entries(o.query).forEach(([k, v]) => v !== undefined && v !== null && v !== '' && qs.set(k, String(v)));
    if (qs.toString()) url += (url.includes('?') ? '&' : '?') + qs;
  }
  const headers: Record<string, string> = { Accept: 'application/json' };
  const t = getToken();
  if (t) headers.Authorization = `Bearer ${t}`;
  const h = await clientHints();
  if (h) headers['X-Client-Hints'] = JSON.stringify(h);
  if (o.body !== undefined) headers['Content-Type'] = 'application/json';
  let res: Response;
  try {
    res = await fetch(url, { method: o.method || 'GET', headers, body: o.body !== undefined ? JSON.stringify(o.body) : undefined, credentials: 'omit' });
  } catch {
    throw new ApiError('Network error. Check your connection and try again.', 'network_error', 0);
  }
  if (res.status === 204) return undefined as T;
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const e = (json || {}) as { code?: string; message?: string; data?: Record<string, unknown> };
    if (res.status === 401 && !o.silent401) {
      clearToken();
      unauthorized.forEach((fn) => fn());
    }
    throw new ApiError(e.message || `Request failed (${res.status}).`, e.code || 'http_error', res.status, e.data || {});
  }
  return json as T;
}

/* ---------- fingerprint (sent on login / register) ---------- */

async function sha256(s: string) {
  if (!crypto?.subtle) return '';
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
}

export async function fingerprint() {
  let canvas = '';
  try {
    const c = document.createElement('canvas');
    c.width = 200;
    c.height = 40;
    const x = c.getContext('2d');
    if (x) {
      x.font = '16px Arial';
      x.fillStyle = '#f60';
      x.fillRect(90, 1, 60, 20);
      x.fillStyle = '#069';
      x.fillText('SimpleOfferwall fp', 2, 15);
      canvas = await sha256(c.toDataURL());
    }
  } catch {
    /* canvas blocked */
  }
  let tz = '';
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {
    /* ignore */
  }
  return {
    ua: navigator.userAgent,
    screen: `${screen.width}x${screen.height}x${screen.colorDepth}`,
    tz,
    language: (navigator.languages || [navigator.language]).join(','),
    canvas,
    client_hints: await clientHints(),
  };
}

export async function recaptcha(action: string): Promise<string | undefined> {
  const g = window.grecaptcha;
  if (!config.recaptchaSiteKey || !g) return undefined;
  return new Promise((ok) => g.ready(() => g.execute(config.recaptchaSiteKey, { action }).then(ok, () => ok(undefined))));
}

/* ---------- formatting ---------- */

/** USD amounts (balance, reward_usd, amount_usd) → site currency. */
export const usdToCoins = (usd: number) => Math.round((Number(usd) || 0) * config.usdToCurrency);
export const num = (n: number) => Math.round(Number(n) || 0).toLocaleString();
export const coinLabel = (n: number) => (Math.abs(n) === 1 ? config.currencySingular : config.currencyPlural);
export const money = (usd: number) => `$${(Number(usd) || 0).toFixed(2)}`;

export function ago(iso: string): string {
  const t = Date.parse(iso.includes('T') ? iso : iso.replace(' ', 'T'));
  if (!t) return iso;
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export function duration(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}

/**
 * Open a redirect_url returned by POST /surveys/open or /offers/{id}/open in a new tab.
 * The tab is opened synchronously (inside the click) so popup blockers allow it.
 */
export async function openRedirect(path: string, body?: unknown): Promise<void> {
  const w = window.open('about:blank', '_blank');
  try {
    const r = await api<{ redirect_url: string }>(path, { method: 'POST', body: body ?? {} });
    if (w) w.location.href = r.redirect_url;
    else window.location.href = r.redirect_url;
  } catch (e) {
    w?.close();
    throw e;
  }
}

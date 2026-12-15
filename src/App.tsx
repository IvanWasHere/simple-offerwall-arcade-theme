import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { api, ago, coinLabel, config, duration, errText, money, num, openRedirect, usdToCoins } from './core/api';
import { Link, navigate, useAsync, useAuth, usePath } from './core/hooks';
import type { DailyBonus, Leaderboard, LiveItem, Offer, Paginated, Payout, PayoutMethod, Profile, Quests, Survey, SurveysResponse, Ticket, Transaction, Wall } from './core/types';

/* ================= shell ================= */

const NAV: { to: string; label: string; icon: string }[] = [
  { to: '/', label: 'Play & Earn', icon: '◆' },
  { to: '/rewards', label: 'Loot', icon: '✦' },
  { to: '/ranks', label: 'Ranks', icon: '▲' },
  { to: '/cashout', label: 'Cash out', icon: '◎' },
  { to: '/history', label: 'History', icon: '≡' },
  { to: '/account', label: 'Player', icon: '●' },
];

export function App() {
  const { me, booting } = useAuth();
  const path = usePath();
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [path]);

  if (booting) return <div className="ax-boot">LOADING…</div>;
  if (!me) return <Splash />;

  const page = path.split('/')[1] || '';
  return (
    <div className={`ax${menu ? ' ax--menu' : ''}`}>
      <aside className="ax-side">
        <Link to="/" className="ax-logo">
          <span className="ax-logo__mark">▶</span> {config.siteName}
        </Link>
        <nav className="ax-nav">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className={`ax-nav__item${'/' + page === n.to || (n.to === '/' && !page) ? ' is-on' : ''}`}>
              <span className="ax-nav__icon">{n.icon}</span>
              {n.label}
            </Link>
          ))}
        </nav>
        <Link to="/support" className="ax-side__support">
          Need help? Open a ticket →
        </Link>
      </aside>
      <div className="ax-main">
        <TopBar onMenu={() => setMenu((m) => !m)} />
        <Ticker />
        <main className="ax-page">
          {page === '' && <Earn />}
          {page === 'rewards' && <Rewards />}
          {page === 'ranks' && <Ranks />}
          {page === 'cashout' && <Cashout />}
          {page === 'history' && <History />}
          {page === 'account' && <Account />}
          {page === 'support' && <Support />}
          {!['', 'rewards', 'ranks', 'cashout', 'history', 'account', 'support'].includes(page) && <NotFound />}
        </main>
      </div>
    </div>
  );
}

function TopBar({ onMenu }: { onMenu: () => void }) {
  const { me } = useAuth();
  const profile = useAsync(() => api<Profile>('/me/profile'), [me?.balance]);
  const lvl = profile.data?.level;
  if (!me) return null;
  return (
    <header className="ax-top">
      <button className="ax-burger" onClick={onMenu} aria-label="Menu">
        ☰
      </button>
      {lvl && (
        <div className="ax-xp" title={`${num(lvl.xp_to_next)} XP to level ${lvl.level + 1}`}>
          <span className="ax-xp__lvl">LV {lvl.level}</span>
          <span className="ax-xp__bar">
            <span style={{ width: `${Math.round(lvl.progress * 100)}%` }} />
          </span>
        </div>
      )}
      <Link to="/cashout" className="ax-wallet">
        <span className="ax-coin" />
        <b>{num(usdToCoins(me.balance))}</b>
        {me.pending_balance > 0 && <small>+{num(usdToCoins(me.pending_balance))} pending</small>}
      </Link>
      <Link to="/account" className="ax-avatar" style={{ background: me.avatar_color || '#7c3aed' }}>
        {(me.public_name || me.email).slice(0, 1).toUpperCase()}
      </Link>
    </header>
  );
}

function Ticker() {
  const feed = useAsync(() => api<LiveItem[]>('/live-feed', { query: { limit: 20 } }), []);
  useEffect(() => {
    const t = window.setInterval(feed.reload, 30000);
    return () => clearInterval(t);
  }, [feed.reload]);
  const items = feed.data || [];
  if (!items.length) return null;
  return (
    <div className="ax-ticker" aria-label="Live earnings">
      <div className="ax-ticker__track">
        {[...items, ...items].map((i, k) => (
          <span key={k} className="ax-ticker__item">
            <i style={{ background: i.avatar_color }}>{i.initial}</i>
            {i.name} <b>+{num(i.coins)}</b> <em>{i.source}</em>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ================= shared bits ================= */

function Panel({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="ax-panel">
      <div className="ax-panel__head">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Loader() {
  return <div className="ax-loader">▮▮▮</div>;
}

function Err({ e, retry }: { e: unknown; retry?: () => void }) {
  if (!e) return null;
  return (
    <div className="ax-err">
      {errText(e)} {retry && <button onClick={retry}>Retry</button>}
    </div>
  );
}

function Coins({ n }: { n: number }) {
  return (
    <span className="ax-coins">
      <span className="ax-coin ax-coin--sm" />
      {num(n)}
    </span>
  );
}

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="ax-modal" onClick={onClose}>
      <div className={`ax-modal__box${wide ? ' ax-modal__box--wide' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="ax-modal__head">
          <h3>{title}</h3>
          <button onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ================= splash / auth ================= */

function Splash() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>(window.location.pathname.includes('/r/') ? 'register' : 'login');
  const [f, setF] = useState({ email: '', password: '', name: '', remember: true });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      if (mode === 'login') await login(f.email, f.password, f.remember);
      else await register(f.email, f.password, f.remember, f.name);
    } catch (x) {
      setErr(errText(x));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="ax-splash">
      <div className="ax-splash__grid" />
      <div className="ax-splash__hero">
        <div className="ax-logo ax-logo--big">
          <span className="ax-logo__mark">▶</span> {config.siteName}
        </div>
        <h1>
          Play. Complete. <span>Get paid.</span>
        </h1>
        <p>
          Earn {config.currencyPlural.toLowerCase()} for surveys, games and offers — then cash out to PayPal, crypto or gift cards.
        </p>
      </div>
      <form className="ax-card ax-auth" onSubmit={submit}>
        <div className="ax-tabs">
          <button type="button" className={mode === 'login' ? 'is-on' : ''} onClick={() => setMode('login')}>
            Continue
          </button>
          <button type="button" className={mode === 'register' ? 'is-on' : ''} onClick={() => setMode('register')}>
            New player
          </button>
        </div>
        {mode === 'register' && (
          <label>
            Player name
            <input value={f.name} maxLength={40} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Optional" />
          </label>
        )}
        <label>
          Email
          <input type="email" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        </label>
        <label>
          Password
          <input type="password" required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        </label>
        {config.rememberMe && (
          <label className="ax-check">
            <input type="checkbox" checked={f.remember} onChange={(e) => setF({ ...f, remember: e.target.checked })} /> Keep me signed in
          </label>
        )}
        {err && <div className="ax-err">{err}</div>}
        <button className="ax-btn ax-btn--big" disabled={busy}>
          {busy ? '…' : mode === 'login' ? 'Press start' : 'Create player'}
        </button>
      </form>
    </div>
  );
}

/* ================= earn ================= */

function Earn() {
  const walls = useAsync(() => api<Wall[]>('/me/walls'), []);
  const surveys = useAsync(() => api<SurveysResponse>('/surveys', { query: { num: 12 } }), []);
  const offers = useAsync(() => api<{ offers: Offer[] }>('/offers', { query: { sort: 'epc', num: 24 } }), []);
  const [wall, setWall] = useState<Wall | null>(null);
  const [offer, setOffer] = useState<Offer | null>(null);
  const [err, setErr] = useState('');
  const { me } = useAuth();

  const openWall = (w: Wall) => {
    if (w.action.type === 'route') return navigate(w.action.to);
    if (w.action.type === 'new_tab') return void window.open(w.action.url, '_blank', 'noopener');
    setWall(w);
  };
  const go = (path: string, body?: unknown) => openRedirect(path, body).catch((e) => setErr(errText(e)));

  return (
    <>
      {err && <div className="ax-err ax-err--float" onClick={() => setErr('')}>{err}</div>}
      {me?.needs_profile && <div className="ax-banner">Complete your survey profile in the default dashboard to unlock more surveys.</div>}
      <Panel title="Offerwalls">
        <Err e={walls.error} retry={walls.reload} />
        {walls.loading && !walls.data && <Loader />}
        <div className="ax-walls">
          {(walls.data || []).map((w) => (
            <button key={w.code} className="ax-wall" onClick={() => openWall(w)}>
              {w.hot && <span className="ax-tag ax-tag--hot">HOT</span>}
              {w.bonus_pct > 0 && <span className="ax-tag">+{w.bonus_pct}%</span>}
              {w.logo_url ? <img src={w.logo_url} alt="" /> : <span className="ax-wall__ph">{w.name.slice(0, 2)}</span>}
              <b>{w.name}</b>
              <small>{w.category}</small>
            </button>
          ))}
          {walls.data && !walls.data.length && <p className="ax-muted">No offerwalls are enabled yet.</p>}
        </div>
      </Panel>

      <Panel title="Quick surveys" action={<button className="ax-btn ax-btn--ghost" onClick={surveys.reload}>↻ Refresh</button>}>
        <Err e={surveys.error} retry={surveys.reload} />
        {surveys.loading && !surveys.data && <Loader />}
        <div className="ax-grid">
          {(surveys.data?.surveys || []).map((s: Survey) => (
            <button key={s.id} className="ax-survey" onClick={() => go('/surveys/open', { token: s.open_token })}>
              <span className="ax-survey__reward">
                <Coins n={s.reward_coins} />
              </span>
              <span className="ax-survey__meta">
                ⏱ {s.loi_minutes} min {s.is_new && <span className="ax-tag ax-tag--new">NEW</span>}
              </span>
              {s.rating_average ? <span className="ax-stars">{'★'.repeat(Math.round(s.rating_average))}</span> : null}
            </button>
          ))}
        </div>
        {surveys.data && !surveys.data.surveys.length && <p className="ax-muted">No surveys match you right now — check back soon.</p>}
      </Panel>

      <Panel title="Featured offers">
        <Err e={offers.error} retry={offers.reload} />
        {offers.loading && !offers.data && <Loader />}
        <div className="ax-offers">
          {(offers.data?.offers || []).map((o) => (
            <button key={o.id} className="ax-offer" onClick={() => setOffer(o)}>
              {o.icon ? <img src={o.icon} alt="" loading="lazy" /> : <span className="ax-offer__ph">◆</span>}
              <span className="ax-offer__name">{o.name}</span>
              <span className="ax-offer__reward">
                <Coins n={usdToCoins(o.reward_usd)} />
              </span>
            </button>
          ))}
        </div>
      </Panel>

      {wall && wall.action.type === 'iframe' && (
        <Modal title={wall.name} onClose={() => setWall(null)} wide>
          <iframe className="ax-iframe" src={wall.action.url} sandbox={wall.action.sandbox || undefined} title={wall.name} />
        </Modal>
      )}
      {offer && (
        <Modal title={offer.name} onClose={() => setOffer(null)}>
          <div className="ax-offerd">
            {offer.icon && <img src={offer.icon} alt="" />}
            <p>{offer.description}</p>
            {offer.instructions && <p className="ax-muted">{offer.instructions}</p>}
            <div className="ax-row">
              <Coins n={usdToCoins(offer.reward_usd)} />
              <span className="ax-muted">{offer.platforms.join(' · ')}</span>
            </div>
            <button className="ax-btn ax-btn--big" onClick={() => go(`/offers/${encodeURIComponent(String(offer.id))}/open`)}>
              Start offer
            </button>
          </div>
        </Modal>
      )}
    </>
  );
}

/* ================= rewards ================= */

function Rewards() {
  const daily = useAsync(() => api<DailyBonus>('/me/daily-bonus'), []);
  const quests = useAsync(() => api<Quests>('/me/quests'), []);
  const { refresh } = useAuth();
  const [msg, setMsg] = useState('');
  const [code, setCode] = useState('');

  const act = async (fn: () => Promise<unknown>, done: () => void) => {
    setMsg('');
    try {
      const r = (await fn()) as { claimed_coins?: number; reward_coins?: number };
      const c = r?.claimed_coins ?? r?.reward_coins;
      setMsg(c ? `+${num(c)} ${coinLabel(c)} looted!` : 'Done!');
      done();
      refresh();
    } catch (e) {
      setMsg(errText(e));
    }
  };

  return (
    <>
      {msg && <div className="ax-banner">{msg}</div>}
      <Panel title="Daily streak">
        <Err e={daily.error} retry={daily.reload} />
        {daily.data && daily.data.enabled && (
          <>
            <div className="ax-streak">
              {daily.data.steps.map((s) => (
                <div key={s.day} className={`ax-streak__day${s.day <= daily.data!.streak ? ' is-done' : ''}`}>
                  <small>Day {s.day}</small>
                  <b>{num(s.coins)}</b>
                </div>
              ))}
            </div>
            {!daily.data.eligible ? (
              <p className="ax-muted">
                Earn {num(daily.data.min_earned_coins_30d - daily.data.earned_coins_30d)} more {config.currencyPlural.toLowerCase()} this month to unlock daily loot.
              </p>
            ) : daily.data.claimed_today ? (
              <p className="ax-muted">Claimed! Next drop in {duration(daily.data.next_reset_in_sec)}.</p>
            ) : (
              <button className="ax-btn ax-btn--big" onClick={() => act(() => api('/me/daily-bonus/claim', { method: 'POST' }), daily.reload)}>
                Claim {num(daily.data.next_claim_coins)}
              </button>
            )}
          </>
        )}
        {daily.data && !daily.data.enabled && <p className="ax-muted">Daily bonus is switched off.</p>}
      </Panel>

      <Panel title="Quests">
        <Err e={quests.error} retry={quests.reload} />
        {quests.data?.enabled === false && <p className="ax-muted">Quests are switched off.</p>}
        {(['daily', 'weekly'] as const).map((k) =>
          quests.data?.[k]?.length ? (
            <div key={k} className="ax-quests">
              <h3>{k === 'daily' ? 'Daily' : 'Weekly'}</h3>
              {quests.data[k].map((q) => (
                <div key={q.key} className="ax-quest">
                  <div>
                    <b>{q.title}</b>
                    <small>{q.goal}</small>
                    <span className="ax-xp__bar">
                      <span style={{ width: `${Math.min(100, (q.progress / Math.max(1, q.target)) * 100)}%` }} />
                    </span>
                  </div>
                  {q.claimed ? (
                    <span className="ax-tag">CLAIMED</span>
                  ) : (
                    <button className="ax-btn" disabled={!q.completed} onClick={() => act(() => api(`/me/quests/${encodeURIComponent(q.key)}/claim`, { method: 'POST' }), quests.reload)}>
                      +{num(q.reward_coins)}
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : null,
        )}
      </Panel>

      <Panel title="Bonus code">
        <form
          className="ax-row"
          onSubmit={(e) => {
            e.preventDefault();
            act(() => api('/me/bonus-code', { method: 'POST', body: { code } }), () => setCode(''));
          }}
        >
          <input className="ax-input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="ENTER-CODE" required />
          <button className="ax-btn">Redeem</button>
        </form>
      </Panel>
    </>
  );
}

/* ================= leaderboard ================= */

function Ranks() {
  const [board, setBoard] = useState<'surveys' | 'offers'>('surveys');
  const [period, setPeriod] = useState<'daily' | 'monthly'>('daily');
  const lb = useAsync(() => api<Leaderboard>('/leaderboard', { query: { board, period } }), [board, period]);
  const top = (lb.data?.entries || []).slice(0, 3);
  const rest = (lb.data?.entries || []).slice(3);
  return (
    <Panel
      title="Leaderboard"
      action={
        <div className="ax-tabs ax-tabs--sm">
          {(['surveys', 'offers'] as const).map((b) => (
            <button key={b} className={board === b ? 'is-on' : ''} onClick={() => setBoard(b)}>
              {b}
            </button>
          ))}
          {(['daily', 'monthly'] as const).map((p) => (
            <button key={p} className={period === p ? 'is-on' : ''} onClick={() => setPeriod(p)}>
              {p}
            </button>
          ))}
        </div>
      }
    >
      <Err e={lb.error} retry={lb.reload} />
      {lb.loading && !lb.data && <Loader />}
      {lb.data && <p className="ax-muted">Resets in {duration(lb.data.resets_in_sec)}{lb.data.you ? ` · You are #${lb.data.you.rank}` : ''}</p>}
      <div className="ax-podium">
        {top.map((e) => (
          <div key={e.rank} className={`ax-podium__p ax-podium__p--${e.rank}`}>
            <i style={{ background: e.avatar_color }}>{e.initial}</i>
            <b>{e.name}</b>
            <Coins n={e.earned_coins} />
            {e.bonus_coins > 0 && <small>prize {num(e.bonus_coins)}</small>}
            <span className="ax-podium__rank">#{e.rank}</span>
          </div>
        ))}
      </div>
      <ol className="ax-ranks">
        {rest.map((e) => (
          <li key={e.rank} className={e.is_you ? 'is-you' : ''}>
            <span>#{e.rank}</span>
            <i style={{ background: e.avatar_color }}>{e.initial}</i>
            <b>{e.name}</b>
            <Coins n={e.earned_coins} />
          </li>
        ))}
      </ol>
      {lb.data && !lb.data.entries.length && <p className="ax-muted">No one has scored yet. Be first!</p>}
    </Panel>
  );
}

/* ================= cash out ================= */

function Cashout() {
  const { me, refresh } = useAuth();
  const methods = useAsync(() => api<PayoutMethod[]>('/me/payout-methods'), []);
  const payouts = useAsync(() => api<Payout[]>('/me/payouts'), []);
  const [sel, setSel] = useState<PayoutMethod | null>(null);
  return (
    <>
      <Panel title="Cash out">
        <p className="ax-muted">
          Balance: <Coins n={usdToCoins(me?.balance || 0)} /> ({money(me?.balance || 0)})
        </p>
        <Err e={methods.error} retry={methods.reload} />
        <div className="ax-methods">
          {(methods.data || []).map((m) => (
            <button key={m.method} className="ax-method" disabled={!m.is_enabled} onClick={() => setSel(m)}>
              {m.image_url ? <img src={m.image_url} alt="" /> : <span className="ax-method__ph">{m.label.slice(0, 1)}</span>}
              <b>{m.label}</b>
              <small>from {num(usdToCoins(m.min_amount))}</small>
            </button>
          ))}
        </div>
      </Panel>
      <Panel title="Your withdrawals">
        <Err e={payouts.error} retry={payouts.reload} />
        <table className="ax-table">
          <tbody>
            {(payouts.data || []).map((p) => (
              <tr key={p.id}>
                <td>{p.method}</td>
                <td>{money(p.amount_usd)}</td>
                <td>
                  <span className={`ax-status ax-status--${p.status}`}>{p.status}</span>
                  {p.rejection_reason && <small className="ax-muted"> {p.rejection_reason}</small>}
                  {p.gift_card_code && <code> {p.gift_card_code}</code>}
                </td>
                <td className="ax-muted">{ago(p.requested_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {payouts.data && !payouts.data.length && <p className="ax-muted">No withdrawals yet.</p>}
      </Panel>
      {sel && (
        <Modal title={`Withdraw with ${sel.label}`} onClose={() => setSel(null)}>
          <WithdrawForm
            m={sel}
            balance={me?.balance || 0}
            onDone={() => {
              setSel(null);
              payouts.reload();
              refresh();
            }}
          />
        </Modal>
      )}
    </>
  );
}

function WithdrawForm({ m, balance, onDone }: { m: PayoutMethod; balance: number; onDone: () => void }) {
  const gift = m.method === 'giftcard';
  const currencies = m.currencies && !Array.isArray(m.currencies) ? Object.entries(m.currencies) : [];
  const [coins, setCoins] = useState('');
  const [dest, setDest] = useState('');
  const [currency, setCurrency] = useState(currencies[0]?.[0] || '');
  const [denom, setDenom] = useState(0);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const brand = m.brands?.find((b) => b.code === dest);
  const amount = gift ? denom : Math.round((Number(coins) / config.usdToCurrency) * 100) / 100;
  const fee = Math.round(amount * m.fee_pct) / 100;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    if (amount + fee > balance + 1e-9) return setErr('Not enough balance for this amount (including fee).');
    setBusy(true);
    try {
      await api('/me/payouts', { method: 'POST', body: { method: m.method, amount_usd: amount, destination: dest.trim(), ...(m.method === 'crypto' ? { currency } : {}) } });
      onDone();
    } catch (x) {
      setErr(errText(x));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="ax-form" onSubmit={submit}>
      {gift ? (
        <>
          <label>
            Brand
            <select value={dest} onChange={(e) => (setDest(e.target.value), setDenom(0))} required>
              <option value="">Choose…</option>
              {(m.brands || []).map((b) => (
                <option key={b.code} value={b.code}>
                  {b.label}
                </option>
              ))}
            </select>
          </label>
          {brand && (
            <div className="ax-chips">
              {brand.denominations.map((d) => (
                <button type="button" key={d.value} disabled={!d.available} className={denom === d.value ? 'is-on' : ''} onClick={() => setDenom(d.value)}>
                  {money(d.value)}
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          {currencies.length > 0 && (
            <label>
              Coin
              <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                {currencies.map(([c, l]) => (
                  <option key={c} value={c}>
                    {String(l)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            {m.method === 'paypal' ? 'PayPal email' : m.method === 'crypto' ? 'Wallet address' : 'Destination'}
            <input value={dest} onChange={(e) => setDest(e.target.value)} type={m.method === 'paypal' ? 'email' : 'text'} required />
          </label>
          <label>
            Amount ({config.currencyPlural.toLowerCase()})
            <input type="number" min={usdToCoins(m.min_amount)} max={m.max_amount ? usdToCoins(m.max_amount) : undefined} value={coins} onChange={(e) => setCoins(e.target.value)} required />
          </label>
        </>
      )}
      <p className="ax-muted">
        {money(amount)}
        {fee > 0 && ` + ${money(fee)} fee`} · min {money(m.min_amount)}
        {m.max_amount ? ` · max ${money(m.max_amount)}` : ''}
      </p>
      {err && <div className="ax-err">{err}</div>}
      <button className="ax-btn ax-btn--big" disabled={busy || !(amount > 0)}>
        {busy ? '…' : 'Request withdrawal'}
      </button>
    </form>
  );
}

/* ================= history ================= */

function History() {
  const [page, setPage] = useState(1);
  const tx = useAsync(() => api<Paginated<Transaction>>('/me/transactions', { query: { page, per_page: 25 } }), [page]);
  const pages = tx.data ? Math.max(1, Math.ceil(tx.data.total / tx.data.per_page)) : 1;
  return (
    <Panel title="History">
      <Err e={tx.error} retry={tx.reload} />
      {tx.loading && !tx.data && <Loader />}
      <table className="ax-table">
        <tbody>
          {(tx.data?.items || []).map((t) => (
            <tr key={t.id}>
              <td>
                <b>{t.offer_name || t.type.replace(/_/g, ' ')}</b>
                <small className="ax-muted"> {t.network || ''}</small>
              </td>
              <td className={t.direction === 'out' || t.is_chargeback ? 'ax-neg' : 'ax-pos'}>
                {t.direction === 'out' || t.is_chargeback ? '−' : '+'}
                {num(usdToCoins(Math.abs(t.reward_usd)))}
              </td>
              <td>
                <span className={`ax-status ax-status--${t.status}`}>{t.status}</span>
              </td>
              <td className="ax-muted">{ago(t.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {tx.data && !tx.data.items.length && <p className="ax-muted">Nothing here yet — go complete something!</p>}
      {pages > 1 && (
        <div className="ax-row">
          <button className="ax-btn ax-btn--ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            ←
          </button>
          <span>
            {page}/{pages}
          </span>
          <button className="ax-btn ax-btn--ghost" disabled={page >= pages} onClick={() => setPage(page + 1)}>
            →
          </button>
        </div>
      )}
    </Panel>
  );
}

/* ================= account ================= */

function Account() {
  const { me, logout, refresh } = useAuth();
  const p = useAsync(() => api<Profile>('/me/profile'), []);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  useEffect(() => setName(p.data?.display_name || ''), [p.data]);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api('/me/profile', { method: 'PUT', body: { display_name: name } });
      setMsg('Saved.');
      refresh();
    } catch (x) {
      setMsg(errText(x));
    }
  };
  const d = p.data;
  return (
    <>
      <Panel title="Player card" action={<button className="ax-btn ax-btn--ghost" onClick={logout}>Log out</button>}>
        <Err e={p.error} retry={p.reload} />
        {d && (
          <div className="ax-stats">
            <div>
              <small>Level</small>
              <b>{d.level.level}</b>
            </div>
            <div>
              <small>Total earned</small>
              <b>{num(d.stats.total_earnings_coins)}</b>
            </div>
            <div>
              <small>Last 30 days</small>
              <b>{num(d.stats.earnings_30d_coins)}</b>
            </div>
            <div>
              <small>Completed</small>
              <b>{num(d.stats.completed_offers)}</b>
            </div>
          </div>
        )}
        <form className="ax-row" onSubmit={save}>
          <input className="ax-input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Player name" />
          <button className="ax-btn">Save</button>
          {msg && <span className="ax-muted">{msg}</span>}
        </form>
        <p className="ax-muted">{me?.email}</p>
      </Panel>
      {d && (
        <Panel title="Squad (referrals)">
          <p>
            Invite friends and earn <b>{d.referral.commission_pct}%</b> of what they make.
          </p>
          <div className="ax-row">
            <input className="ax-input" readOnly value={d.referral.link} onFocus={(e) => e.target.select()} />
            <button className="ax-btn" onClick={() => navigator.clipboard?.writeText(d.referral.link)}>
              Copy
            </button>
          </div>
          <p className="ax-muted">
            {d.referral.users_referred} recruited · {num(d.referral.total_earned_coins)} earned
          </p>
        </Panel>
      )}
    </>
  );
}

/* ================= support ================= */

const CATS: [string, string][] = [
  ['missing_reward', 'Missing reward'],
  ['payout', 'Payout'],
  ['account', 'Account'],
  ['other', 'Other'],
];

function Support() {
  const list = useAsync(() => api<Paginated<Ticket>>('/me/tickets'), []);
  const [f, setF] = useState({ category: 'missing_reward', subject: '', message: '' });
  const [msg, setMsg] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api('/me/tickets', { method: 'POST', body: f });
      setF({ category: 'missing_reward', subject: '', message: '' });
      setMsg('Ticket sent. We will reply here.');
      list.reload();
    } catch (x) {
      setMsg(errText(x));
    }
  };
  return (
    <>
      <Panel title="Open a ticket">
        <form className="ax-form" onSubmit={submit}>
          <label>
            Topic
            <select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
              {CATS.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label>
            Subject
            <input value={f.subject} maxLength={191} required onChange={(e) => setF({ ...f, subject: e.target.value })} />
          </label>
          <label>
            What happened?
            <textarea value={f.message} minLength={10} maxLength={5000} rows={5} required onChange={(e) => setF({ ...f, message: e.target.value })} />
          </label>
          {msg && <div className="ax-banner">{msg}</div>}
          <button className="ax-btn">Send</button>
        </form>
      </Panel>
      <Panel title="Your tickets">
        {(list.data?.items || []).map((t) => (
          <details key={t.id} className="ax-ticket">
            <summary>
              <span className={`ax-status ax-status--${t.status}`}>{t.status}</span> {t.subject} <small className="ax-muted">{ago(t.created_at)}</small>
            </summary>
            <p>{t.message}</p>
            {t.admin_response && <p className="ax-reply">↳ {t.admin_response}</p>}
          </details>
        ))}
        {list.data && !list.data.items.length && <p className="ax-muted">No tickets.</p>}
      </Panel>
    </>
  );
}

function NotFound() {
  return (
    <Panel title="404 — level not found">
      <Link to="/" className="ax-btn">
        Back to base
      </Link>
    </Panel>
  );
}

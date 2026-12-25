# SOW Arcade

A dark, neon, gaming-style user dashboard for the **SimpleOfferwall** plugin. It has a sidebar, an XP level bar, a live payout ticker and card grids for offerwalls, surveys and offers.

![SOW Arcade dashboard](screenshot.png)

SOW Arcade is a standalone React single-page app. It is a **SimpleOfferwall dashboard theme**, not a site theme: the plugin serves it on its user endpoint (`/surveys` by default), and the rest of your site keeps its normal WordPress theme.

## Requirements

- WordPress 6.4+ and PHP 8.1+
- SimpleOfferwall with theme contract 1. The `style.css` header `SimpleOfferwall Theme: 1` declares this.

## Installation

1. Copy the `sow-arcade` folder into `wp-content/themes/`. It must include the built `build/` folder.
2. In the SimpleOfferwall admin, open **Settings → Themes**. **SOW Arcade** is listed with the "WordPress theme" badge.
3. Click **Activate**. The user endpoint now serves this theme.

Do **not** activate it under *Appearance → Themes*. If you do by mistake, `index.php` redirects visitors to the dashboard.

## Pages

| Path (under the user endpoint) | Sidebar label | What it shows |
| --- | --- | --- |
| `/` | Play & Earn | Offerwalls (opened in a modal or a new tab), quick surveys, featured offers |
| `/rewards` | Loot | Daily streak bonus, daily and weekly quests, bonus code |
| `/ranks` | Ranks | Leaderboard with a top-3 podium (surveys or offers, daily or monthly) |
| `/cashout` | Cash out | Payout methods (PayPal, crypto, gift cards), withdrawal form and history |
| `/history` | History | Paginated transaction ledger |
| `/account` | Player | Level and stats, display name, referral link, log out |
| `/support` | (sidebar footer link) | Open a ticket, see your tickets and replies |

Logged-out visitors see a full-screen sign-in / sign-up splash. Referral links (`<endpoint>/r/<code>`) open the sign-up form, and the code is attached to the new account.

## Customising

Colours and radius are CSS variables at the top of `src/theme.css`:

| Variable | Default | Used for |
| --- | --- | --- |
| `--bg` / `--bg2` | `#0b0a1a` / `#13112b` | Page and sidebar background |
| `--card` | `#1a1738` | Panels and cards |
| `--line` | `#2c2858` | Borders, progress-bar track |
| `--text` / `--muted` | `#ecebff` / `#8e8ab8` | Text |
| `--neon` | `#22e4c5` | Primary accent, active nav, positive amounts |
| `--pink` | `#ff3ea5` | Secondary accent, "HOT" tags, main buttons |
| `--gold` | `#ffcf3f` | Coins, level badge |
| `--bad` | `#ff5470` | Errors, chargebacks |
| `--r` | `14px` | Corner radius |

Rebuild after changing anything under `src/`.

## Development

```bash
cd wp-content/themes/sow-arcade
npm install
npm run build   # type-check + build → build/app.js, build/app.css
npm run dev     # rebuild on save
```

| File | Purpose |
| --- | --- |
| `style.css` | WordPress theme header, including `SimpleOfferwall Theme: 1` |
| `simpleofferwall.php` | Dashboard template: calls `simpleofferwall_theme_enqueue_app()` and prints `<div id="sow-root">` |
| `index.php` | Fallback if the theme is activated as the site theme: redirects to the dashboard |
| `src/App.tsx` | All pages and layout |
| `src/theme.css` | Styles |
| `src/core/` | Shared core: API client, auth, fingerprint, router, response types |
| `screenshot.png` | Preview shown in the theme picker (1200×900) |

The build is a single IIFE plus one CSS file without hashes, so the template can load them by fixed paths.

## API

The theme talks only to the SimpleOfferwall REST API (`window.SOW_CONFIG.apiBase`). The full list of endpoints and the theme contract are in **`theme-docs.md`** in the SimpleOfferwall plugin folder.

## License

GPL-3.0-or-later

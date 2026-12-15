/* Response shapes of the SimpleOfferwall user API (subset used by this theme). See theme-docs.md. */

export interface Me {
  id: number;
  email: string;
  display_name?: string | null;
  public_name?: string;
  avatar_color?: string;
  status: string;
  balance: number;
  pending_balance: number;
  lifetime_earned: number;
  lifetime_paid_out: number;
  country_code: string | null;
  profile_completed: boolean;
  needs_profile: boolean;
  currency_balance: number;
  created_at: string;
}

export interface Level {
  xp: number;
  level: number;
  level_xp: number;
  next_level_xp: number;
  xp_to_next: number;
  progress: number;
}

export interface Profile extends Me {
  balance_coins: number;
  pending_coins: number;
  level: Level;
  stats: { total_earnings_coins: number; completed_offers: number; users_referred: number; earnings_30d_coins: number; referral_earnings_coins: number };
  referral: { code: string; link: string; users_referred: number; total_earned_coins: number; commission_pct: number; welcome_coins: number };
}

export interface Survey {
  id: string;
  network: string;
  reward_coins: number;
  reward_usd: number;
  loi_minutes: number;
  category: string | null;
  is_new: boolean;
  rating_average: number | null;
  open_token: string;
}
export interface SurveysResponse {
  surveys: Survey[];
  profiler: { missing_profiler: boolean; missing_profiler_qualifications: number };
  errors: { network: string; error: string }[];
}

export interface Offer {
  id: number | string;
  network: string;
  name: string;
  description: string;
  icon: string | null;
  category: string | null;
  conversion_type: string | null;
  platforms: string[];
  reward_usd: number;
  instructions: string | null;
}

export interface Wall {
  code: string;
  name: string;
  category: string;
  logo_url: string;
  bonus_pct: number;
  hot: boolean;
  description: string;
  action: { type: 'iframe' | 'new_tab'; url: string; sandbox?: string } | { type: 'route'; to: string };
}

export interface Transaction {
  id: number;
  network: string | null;
  type: string;
  direction: string;
  reward_usd: number;
  offer_name: string | null;
  status: string;
  is_chargeback: boolean;
  created_at: string;
}
export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
}

export interface PayoutMethod {
  method: string;
  label: string;
  fee_pct: number;
  min_amount: number;
  max_amount: number;
  is_enabled: boolean;
  image_url?: string;
  brands?: { code: string; label: string; image_url?: string; denominations: { value: number; available: number }[] }[];
  currencies?: Record<string, string> | unknown[];
}
export interface Payout {
  id: number;
  method: string;
  amount_usd: number;
  fee_usd: number;
  destination: string;
  status: string;
  requested_at: string;
  rejection_reason: string | null;
  gift_card_code?: string | null;
}

export interface DailyBonus {
  enabled: boolean;
  streak: number;
  claimed_today: boolean;
  next_claim_coins: number;
  eligible: boolean;
  min_earned_coins_30d: number;
  earned_coins_30d: number;
  next_reset_in_sec: number;
  steps: { day: number; multiplier: number; coins: number; last: boolean }[];
  claimed_coins?: number;
}
export interface Quest {
  key: string;
  title: string;
  goal: string;
  target: number;
  progress: number;
  reward_coins: number;
  completed: boolean;
  claimed: boolean;
}
export interface Quests {
  enabled: boolean;
  daily: Quest[];
  weekly: Quest[];
}

export interface LeaderEntry {
  rank: number;
  name: string;
  avatar_color: string;
  initial: string;
  earned_coins: number;
  bonus_coins: number;
  is_you: boolean;
}
export interface Leaderboard {
  board: 'surveys' | 'offers';
  period: 'daily' | 'monthly';
  resets_in_sec: number;
  prizes_enabled: boolean;
  entries: LeaderEntry[];
  you: { rank: number; earned_coins: number } | null;
}

export interface LiveItem {
  id: number;
  name: string;
  initial: string;
  avatar_color: string;
  coins: number;
  source: string;
  at: string;
}

export interface Ticket {
  id: number;
  category: string;
  subject: string;
  message: string;
  status: string;
  admin_response: string | null;
  created_at: string;
}

export interface ChartData {
  range: string;
  bucket: 'hour' | 'day';
  points: { t: string; coins: number }[];
}

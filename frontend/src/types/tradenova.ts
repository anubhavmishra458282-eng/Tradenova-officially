export type UserRole = "USER" | "ADMIN";

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  mobile: string;
  role: UserRole;
}

export interface ManagedUser {
  id: string;
  full_name: string;
  email: string;
  mobile: string;
  role: UserRole;
  plan: string;
  sub_status: string;
  expiry_date: string | null;
}

export interface SignalStats {
  total_signals: number;
  active_signals: number;
  wins: number;
  losses: number;
  win_rate: number;
  total_pips: number;
}

export interface Signal {
  id: string;
  locked: boolean;
  symbol: string;
  direction: string;
  entry_zone: string | null;
  stop_loss: number | null;
  tp1: number | null;
  tp2: number | null;
  risk_reward: string | null;
  timeframe: string;
  analysis: string | null;
  status: string;
  pips_gained: number;
  created_at: string | null;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string | null;
}

export interface SubStatus {
  has_active_subscription: boolean;
  plan: string;
  status: string;
  expiry_date: string | null;
}

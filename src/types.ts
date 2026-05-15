export type DateRange = {
  startDate: string;
  endDate: string;
};

export type MetricId =
  | "dau"
  | "tabs"
  | "agent-edits"
  | "models"
  | "leaderboard";

export type AnalyticsEnvelope<T> = {
  data: T;
  params?: Record<string, unknown>;
  pagination?: Record<string, unknown>;
};

export type DauRow = {
  date: string;
  dau: number;
  cli_dau?: number;
  cloud_agent_dau?: number;
  bugbot_dau?: number;
};

export type UsageRow = {
  event_date: string;
  total_lines_suggested?: number;
  total_lines_accepted?: number;
  total_accepts?: number;
  total_suggestions?: number;
};

export type ModelUsageRow = {
  date: string;
  model_breakdown: Record<string, { messages: number; users: number }>;
};

export type LeaderboardUser = {
  email: string;
  user_id: string;
  rank: number;
  total_lines_accepted: number;
  total_lines_suggested: number;
  line_acceptance_ratio: number;
};

export type LeaderboardData = {
  tab_leaderboard?: { data: LeaderboardUser[] };
  agent_leaderboard?: { data: LeaderboardUser[] };
};

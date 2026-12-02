import { apiRequest } from "./api.js";

export function fetchProgression() {
  return apiRequest("/progression");
}

export function fetchRewardTransactions({ page = 1, limit = 20 } = {}) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  return apiRequest(`/progression/transactions?${query}`);
}

export function fetchLeaderboard({ period = "global", page = 1, limit = 20 } = {}) {
  const query = new URLSearchParams({ period, page: String(page), limit: String(limit) });
  return apiRequest(`/leaderboard?${query}`, { authenticated: false });
}

export function fetchMatchHistory({ page = 1, limit = 5 } = {}) {
  const query = new URLSearchParams({ page: String(page), limit: String(limit) });
  return apiRequest(`/matches?${query}`);
}

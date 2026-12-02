import { apiRequest } from "./api.js";

export function fetchFriends() {
  return apiRequest("/friends");
}

export function searchPlayers(query) {
  const params = new URLSearchParams({ q: query });
  return apiRequest(`/friends/search?${params}`);
}

export function sendFriendRequest(userId) {
  return apiRequest(`/friends/${userId}`, { method: "POST" });
}

export function respondFriendRequest(friendshipId, action) {
  return apiRequest(`/friends/requests/${friendshipId}`, {
    method: "PATCH",
    body: { action },
  });
}

export function removeFriendship(friendshipId) {
  return apiRequest(`/friends/${friendshipId}`, { method: "DELETE" });
}

export function fetchChatHistory({ scope = "global", targetUserId, page = 1, limit = 50 } = {}) {
  const query = new URLSearchParams({ scope, page: String(page), limit: String(limit) });
  if (targetUserId) query.set("targetUserId", targetUserId);
  return apiRequest(`/chat/messages?${query}`);
}

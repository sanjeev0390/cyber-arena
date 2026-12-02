const configuredApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "");

export async function apiRequest(path, { method = "GET", body, authenticated = true } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = localStorage.getItem("arena.token");
  if (authenticated && token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${configuredApiUrl ?? ""}/api${path}`, {
    method,
    headers,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error?.message ?? `Request failed with status ${response.status}.`);
  }
  return payload;
}

export async function getHealth() {
  return apiRequest("/health", { authenticated: false });
}

export async function registerAccount(credentials) {
  return apiRequest("/auth/register", {
    method: "POST",
    body: credentials,
    authenticated: false,
  });
}

export async function loginAccount(credentials) {
  return apiRequest("/auth/login", {
    method: "POST",
    body: credentials,
    authenticated: false,
  });
}

export function saveSession({ token, user }) {
  localStorage.setItem("arena.token", token);
  localStorage.setItem("arena.username", user.username);
  localStorage.setItem("arena.userId", user._id);
  if (user.email) localStorage.setItem("arena.email", user.email);
}

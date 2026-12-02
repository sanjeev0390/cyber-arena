export const player = {
  get username() {
    return localStorage.getItem("arena.username") || "NOVA_ZERO";
  },
  level: 28,
  xp: 7240,
  nextLevelXp: 9000,
  coins: 2450,
  matches: 384,
  wins: 246,
  losses: 138,
  rank: "DIAMOND II",
};

export const matches = [
  { mode: "Neon District", result: "VICTORY", score: "24 / 8", xp: "+240 XP", time: "12 min ago" },
  { mode: "Last Squad Standing", result: "DEFEAT", score: "8 / 11", xp: "+86 XP", time: "48 min ago" },
  { mode: "Neon District", result: "VICTORY", score: "19 / 6", xp: "+210 XP", time: "2 hours ago" },
  { mode: "Overclock", result: "VICTORY", score: "31 / 14", xp: "+320 XP", time: "Yesterday" },
];

const makeRows = (names, start, offset) =>
  names.map((name, index) => ({
    place: start + index,
    name,
    level: 48 - index * 3,
    score: (98240 - (start + index - 1) * 6321 + offset).toLocaleString(),
    tier: ["RADIANT", "DIAMOND I", "DIAMOND II", "PLATINUM III", "PLATINUM II"][index % 5],
  }));

export const leaderboard = {
  global: makeRows(["AETHER", "K1LLSWITCH", "ZERO_COOL", "NOVA_ZERO", "GHOSTWIRE", "CYANIDE", "VOIDWALKER", "PIXELPUNK"], 1, 0),
  weekly: makeRows(["ZERO_COOL", "NOVA_ZERO", "AETHER", "GHOSTWIRE", "K1LLSWITCH", "CYANIDE", "PIXELPUNK", "VOIDWALKER"], 1, 4800),
  monthly: makeRows(["K1LLSWITCH", "AETHER", "NOVA_ZERO", "VOIDWALKER", "ZERO_COOL", "GHOSTWIRE", "CYANIDE", "PIXELPUNK"], 1, 12800),
};

export const onlinePlayers = [
  { name: "PIXELPUNK", status: "IN LOBBY", color: "violet" },
  { name: "GHOSTWIRE", status: "IN MATCH", color: "cyan" },
  { name: "K1LLSWITCH", status: "IN LOBBY", color: "orange" },
];

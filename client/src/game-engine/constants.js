export const WORLD = Object.freeze({ width: 2200, height: 1500 });
export const PLAYER_RADIUS = 18;
export const BOT_RADIUS = 17;
export const BULLET_RADIUS = 4;
export const MATCH_SECONDS = 180;
export const TARGET_KILLS = Object.freeze({ practice: 15, ffa: 20, tdm: 30 });

export const COLORS = Object.freeze({
  background: "#080b13",
  grid: "rgba(98, 134, 157, 0.09)",
  wall: "#202837",
  wallEdge: "#46546a",
  cyan: "#52f4df",
  blue: "#68a7ff",
  purple: "#b184ff",
  red: "#ff718f",
  orange: "#ffb36b",
  text: "#ecf4f8",
  muted: "#96a4b7",
  green: "#73e4a5",
});

export const OBSTACLES = Object.freeze([
  { x: 350, y: 205, width: 210, height: 66, type: "cover" },
  { x: 785, y: 110, width: 88, height: 265, type: "building" },
  { x: 1110, y: 185, width: 260, height: 72, type: "cover" },
  { x: 1690, y: 140, width: 95, height: 255, type: "building" },
  { x: 1840, y: 345, width: 215, height: 66, type: "cover" },
  { x: 190, y: 510, width: 90, height: 270, type: "building" },
  { x: 475, y: 550, width: 245, height: 68, type: "cover" },
  { x: 905, y: 450, width: 96, height: 250, type: "building" },
  { x: 1260, y: 480, width: 235, height: 74, type: "cover" },
  { x: 1580, y: 545, width: 88, height: 245, type: "building" },
  { x: 1930, y: 690, width: 205, height: 65, type: "cover" },
  { x: 330, y: 920, width: 210, height: 72, type: "cover" },
  { x: 710, y: 850, width: 92, height: 250, type: "building" },
  { x: 1020, y: 920, width: 250, height: 65, type: "cover" },
  { x: 1370, y: 840, width: 94, height: 265, type: "building" },
  { x: 1660, y: 975, width: 220, height: 70, type: "cover" },
  { x: 140, y: 1220, width: 250, height: 65, type: "cover" },
  { x: 510, y: 1270, width: 92, height: 175, type: "building" },
  { x: 860, y: 1190, width: 250, height: 72, type: "cover" },
  { x: 1260, y: 1215, width: 100, height: 180, type: "building" },
  { x: 1580, y: 1240, width: 245, height: 70, type: "cover" },
  { x: 1950, y: 1190, width: 100, height: 190, type: "building" },
  { x: 945, y: 1130, width: 250, height: 58, type: "cover" },
]);

export const SPAWNS = Object.freeze([
  { x: 150, y: 145 }, { x: 1100, y: 115 }, { x: 2050, y: 160 },
  { x: 180, y: 750 }, { x: 1100, y: 750 }, { x: 2030, y: 770 },
  { x: 165, y: 1370 }, { x: 1080, y: 1360 }, { x: 2050, y: 1350 },
]);

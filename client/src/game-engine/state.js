import {
  BOT_RADIUS,
  MATCH_SECONDS,
  PLAYER_RADIUS,
  SPAWNS,
  TARGET_KILLS,
  WORLD,
} from "./constants.js";
import { starterCharacter, starterWeapon } from "../../../shared/catalogDefaults.js";

const BOT_NAMES = ["GLITCH", "KERNEL", "BYTE", "STATIC", "N0VA", "FREQ", "PIXEL", "GHOST"];
let nextEntityId = 1;

function randomSpawn(excludeIndex = -1) {
  const available = SPAWNS.map((spawn, index) => ({ spawn, index }))
    .filter(({ index }) => index !== excludeIndex);
  return available[Math.floor(Math.random() * available.length)].spawn;
}

export function createGameState({
  mode = "practice",
  nickname = "NOVA_ZERO",
  character = starterCharacter,
  weapon = starterWeapon,
} = {}) {
  nextEntityId = 1;
  const playerSpawn = SPAWNS[4];
  const botCount = mode === "practice" ? 5 : 7;
  const bots = Array.from({ length: botCount }, (_, index) => {
    const spawn = randomSpawn(4);
    const team = mode === "tdm"
      ? (index < 3 ? "blue" : "red")
      : mode === "ffa"
        ? `free-${index}`
        : "red";
    return {
      id: nextEntityId++,
      name: BOT_NAMES[index % BOT_NAMES.length],
      x: spawn.x + Math.random() * 24 - 12,
      y: spawn.y + Math.random() * 24 - 12,
      radius: BOT_RADIUS,
      health: 70,
      maxHealth: 70,
      speed: 82 + Math.random() * 17,
      angle: Math.random() * Math.PI * 2,
      team,
      alive: true,
      respawnAt: 0,
      shootCooldown: 0.4 + Math.random() * 1.6,
      thinkCooldown: 0,
      wanderAngle: Math.random() * Math.PI * 2,
      hitFlash: 0,
      kills: 0,
    };
  });

  return {
    mode,
    nickname: nickname.slice(0, 20),
    elapsed: 0,
    timeRemaining: MATCH_SECONDS,
    finished: false,
    paused: false,
    player: {
      id: "player",
      x: playerSpawn.x,
      y: playerSpawn.y,
      radius: PLAYER_RADIUS,
      health: character.health,
      maxHealth: character.health,
      angle: 0,
      speed: character.speed,
      character,
      weapon,
      alive: true,
      respawnAt: 0,
      invulnerable: 1.25,
      shootCooldown: 0,
      reloadTimer: 0,
      ammo: weapon.magazineCapacity,
      abilityCooldown: 0,
      abilityFlash: 0,
      abilityTimer: 0,
      shieldTimer: 0,
      invisibilityTimer: 0,
      hitFlash: 0,
      kills: 0,
      deaths: 0,
      damageDealt: 0,
    },
    bots,
    bullets: [],
    particles: [],
    input: { up: false, down: false, left: false, right: false, firing: false, fireRequested: false, mouseX: 0, mouseY: 0 },
    camera: { x: 0, y: 0 },
    effects: { muzzleFlash: 0, abilityFlash: 0, damageFlash: 0, bannerTimer: 2.8, bannerText: "ELIMINATE HOSTILES" },
    scoreLimit: TARGET_KILLS[mode] ?? TARGET_KILLS.practice,
    teamScores: { blue: 0, red: 0 },
    world: WORLD,
  };
}

export function getPublicGameState(state) {
  return {
    mode: state.mode,
    elapsed: state.elapsed,
    timeRemaining: state.timeRemaining,
    finished: state.finished,
    paused: state.paused,
    player: {
      health: state.player.health,
      maxHealth: state.player.maxHealth,
      ammo: state.player.ammo,
      magazineCapacity: state.player.weapon.magazineCapacity,
      weaponName: state.player.weapon.name,
      abilityName: state.player.character.specialAbility.name,
      kills: state.player.kills,
      deaths: state.player.deaths,
      abilityCooldown: state.player.abilityCooldown,
      reloadTimer: state.player.reloadTimer,
    },
    botsAlive: state.bots.filter((bot) => bot.alive).length,
    teamScores: { ...state.teamScores },
  };
}

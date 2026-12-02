import { moveCircle, pointHitsRect, segmentHitsCircle, segmentHitsRect } from "./collision.js";
import {
  BOT_RADIUS,
  BULLET_RADIUS,
  COLORS,
  OBSTACLES,
  PLAYER_RADIUS,
  SPAWNS,
  TARGET_KILLS,
  WORLD,
} from "./constants.js";

const BOT_DAMAGE = 13;
const BOT_RESPAWN_SECONDS = 2.4;

function randomSpawn() {
  return SPAWNS[Math.floor(Math.random() * SPAWNS.length)];
}

function emitParticles(state, x, y, color, count = 8, speed = 105) {
  for (let index = 0; index < count; index += 1) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = speed * (0.25 + Math.random() * 0.75);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity,
      life: 0.22 + Math.random() * 0.42,
      maxLife: 0.64,
      size: 1.2 + Math.random() * 2.4,
      color,
    });
  }
}

function addBullet(state, shooter, targetAngle, isPlayer) {
  const weapon = isPlayer ? state.player.weapon : null;
  const speed = weapon?.bulletSpeed ?? 515;
  const color = isPlayer
    ? ({ cyan: COLORS.cyan, blue: COLORS.blue, violet: COLORS.purple, orange: COLORS.orange, pink: COLORS.red }[weapon.hue] ?? COLORS.cyan)
    : shooter.team === "blue" ? COLORS.blue : COLORS.red;
  const count = weapon?.projectilesPerShot ?? 1;
  const spread = (weapon?.spreadDegrees ?? 0) * Math.PI / 180;
  for (let index = 0; index < count; index += 1) {
    const pelletAngle = targetAngle + (count === 1 ? 0 : (Math.random() - 0.5) * spread);
    state.bullets.push({
      x: shooter.x + Math.cos(pelletAngle) * (shooter.radius + 9),
      y: shooter.y + Math.sin(pelletAngle) * (shooter.radius + 9),
      vx: Math.cos(pelletAngle) * speed,
      vy: Math.sin(pelletAngle) * speed,
      damage: weapon?.damage ?? BOT_DAMAGE,
      ownerId: shooter.id,
      team: shooter.team,
      radius: BULLET_RADIUS,
      life: 1.35,
      color,
      isPlayer,
    });
  }
  if (isPlayer) state.effects.muzzleFlash = 0.07;
}

function startReload(player) {
  if (player.ammo === player.weapon.magazineCapacity || player.reloadTimer > 0) return;
  player.reloadTimer = player.weapon.reloadSpeed;
}

function damageEntity(state, target, amount, source) {
  if (!target.alive) return;
  if (target === state.player && target.shieldTimer > 0) {
    amount *= 1 - target.character.specialAbility.power;
  }
  target.health = Math.max(0, target.health - amount);
  target.hitFlash = 0.15;
  emitParticles(state, target.x, target.y, target.team === "blue" ? COLORS.blue : COLORS.red, 4, 70);

  if (target === state.player) {
    target.lastDamagedAt = state.elapsed;
    state.effects.damageFlash = 0.22;
    if (target.health <= 0) {
      target.alive = false;
      target.deaths += 1;
      target.respawnAt = state.elapsed + 2.25;
      emitParticles(state, target.x, target.y, COLORS.cyan, 24, 180);
      state.effects.bannerText = "SIGNAL LOST";
      state.effects.bannerTimer = 1.4;
    }
    return;
  }

  if (source === state.player) state.player.damageDealt += amount;
  if (target.health <= 0) {
    target.alive = false;
    target.respawnAt = state.elapsed + BOT_RESPAWN_SECONDS + Math.random() * 1.2;
    emitParticles(state, target.x, target.y, target.team === "blue" ? COLORS.blue : COLORS.red, 19, 165);
    if (source === state.player) {
      state.player.kills += 1;
      if (state.mode === "tdm") state.teamScores.blue += 1;
      state.effects.bannerText = "HOSTILE ELIMINATED";
      state.effects.bannerTimer = 0.85;
    } else if (source && source !== state.player) {
      source.kills += 1;
      if (state.mode === "tdm") state.teamScores[source.team] += 1;
    }
  }
}

function updatePlayer(state, dt) {
  const player = state.player;
  if (player.invulnerable > 0) player.invulnerable = Math.max(0, player.invulnerable - dt);
  player.shootCooldown = Math.max(0, player.shootCooldown - dt);
  player.abilityCooldown = Math.max(0, player.abilityCooldown - dt);
  player.abilityTimer = Math.max(0, player.abilityTimer - dt);
  player.shieldTimer = Math.max(0, player.shieldTimer - dt);
  player.invisibilityTimer = Math.max(0, player.invisibilityTimer - dt);
  player.abilityFlash = Math.max(0, player.abilityFlash - dt);
  player.hitFlash = Math.max(0, player.hitFlash - dt);

  if (player.reloadTimer > 0) {
    player.reloadTimer = Math.max(0, player.reloadTimer - dt);
    if (player.reloadTimer === 0) player.ammo = player.weapon.magazineCapacity;
  }
  if (!player.alive) {
    if (state.elapsed >= player.respawnAt) {
      const spawn = randomSpawn();
      player.x = spawn.x;
      player.y = spawn.y;
      player.health = player.maxHealth;
      player.ammo = player.weapon.magazineCapacity;
      player.alive = true;
      player.invulnerable = 1.4;
      state.effects.bannerText = "BACK IN THE FIGHT";
      state.effects.bannerTimer = 1.3;
    }
    return;
  }

  const moveX = Number(state.input.right) - Number(state.input.left);
  const moveY = Number(state.input.down) - Number(state.input.up);
  const magnitude = Math.hypot(moveX, moveY) || 1;
  const movementBoost = player.abilityTimer > 0 &&
    player.character.specialAbility.key === "speed_boost"
    ? player.character.specialAbility.power
    : 1;
  player.moving = moveX !== 0 || moveY !== 0;
  moveCircle(
    player,
    (moveX / magnitude) * player.speed * movementBoost * dt,
    (moveY / magnitude) * player.speed * movementBoost * dt,
  );
  const aimX = state.input.mouseX + state.camera.x;
  const aimY = state.input.mouseY + state.camera.y;
  player.angle = Math.atan2(aimY - player.y, aimX - player.x);

  if ((state.input.firing || state.input.fireRequested) && player.shootCooldown === 0 && player.reloadTimer === 0) {
    if (player.ammo > 0) {
      addBullet(state, { ...player, team: state.mode === "tdm" ? "blue" : "player" }, player.angle, true);
      player.ammo -= 1;
      player.shootCooldown = 1 / player.weapon.fireRate;
      if (player.ammo === 0) startReload(player);
    } else {
      startReload(player);
    }
  }
  state.input.fireRequested = false;
}

function findBotTarget(state, bot) {
  const player = state.player;
  const candidates = [];
  const playerTeam = state.mode === "tdm" ? "blue" : "player";
  if (player.alive && player.invisibilityTimer <= 0 && bot.team !== playerTeam) candidates.push(player);
  for (const other of state.bots) {
    if (other !== bot && other.alive && other.team !== bot.team) candidates.push(other);
  }
  if (candidates.length === 0) return null;
  candidates.sort((a, b) => {
    const aDistance = Math.hypot(a.x - bot.x, a.y - bot.y);
    const bDistance = Math.hypot(b.x - bot.x, b.y - bot.y);
    return aDistance - bDistance;
  });
  return candidates[0];
}

function updateBots(state, dt) {
  for (const bot of state.bots) {
    if (!bot.alive) {
      if (state.elapsed >= bot.respawnAt) {
        const spawn = randomSpawn();
        bot.x = spawn.x;
        bot.y = spawn.y;
        bot.health = bot.maxHealth;
        bot.alive = true;
        bot.shootCooldown = 0.5 + Math.random();
      }
      continue;
    }

    bot.hitFlash = Math.max(0, bot.hitFlash - dt);
    bot.shootCooldown = Math.max(0, bot.shootCooldown - dt);
    bot.thinkCooldown -= dt;
    const target = findBotTarget(state, bot);
    if (target) {
      const dx = target.x - bot.x;
      const dy = target.y - bot.y;
      const distance = Math.hypot(dx, dy) || 1;
      bot.angle = Math.atan2(dy, dx);
      const stopDistance = state.mode === "practice" ? 205 : 260;
      let direction = distance > stopDistance ? 1 : distance < stopDistance * 0.58 ? -0.55 : 0;
      if (bot.thinkCooldown <= 0) {
        bot.wanderAngle += (Math.random() - 0.5) * 1.7;
        bot.thinkCooldown = 0.25 + Math.random() * 0.45;
      }
      const strafe = Math.sin(state.elapsed * 1.8 + bot.id) * 0.45;
      bot.moving = direction !== 0 || Math.abs(strafe) > 0.12;
      moveCircle(
        bot,
        (Math.cos(bot.angle) * direction - Math.sin(bot.angle) * strafe) * bot.speed * dt,
        (Math.sin(bot.angle) * direction + Math.cos(bot.angle) * strafe) * bot.speed * dt,
      );
      if (distance < 540 && bot.shootCooldown <= 0) {
        const spread = (Math.random() - 0.5) * 0.14;
        addBullet(state, bot, bot.angle + spread, false);
        bot.shootCooldown = 0.75 + Math.random() * 0.7;
      }
    } else {
      bot.moving = true;
      moveCircle(
        bot,
        Math.cos(bot.wanderAngle) * bot.speed * 0.34 * dt,
        Math.sin(bot.wanderAngle) * bot.speed * 0.34 * dt,
      );
    }
  }
}

function updateBullets(state, dt) {
  const aliveBots = state.bots.filter((bot) => bot.alive);
  for (let index = state.bullets.length - 1; index >= 0; index -= 1) {
    const bullet = state.bullets[index];
    bullet.life -= dt;
    const previousX = bullet.x;
    const previousY = bullet.y;
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    let remove = bullet.life <= 0 ||
      bullet.x < 0 || bullet.y < 0 ||
      bullet.x > WORLD.width || bullet.y > WORLD.height ||
      OBSTACLES.some((rect) =>
        pointHitsRect(bullet.x, bullet.y, rect) ||
        segmentHitsRect(previousX, previousY, bullet.x, bullet.y, rect),
      );

    if (!remove && bullet.ownerId !== "player" && state.player.alive &&
      !(state.mode === "tdm" && bullet.team === "blue")) {
      if (segmentHitsCircle(
        previousX, previousY, bullet.x, bullet.y,
        state.player.x, state.player.y, PLAYER_RADIUS + bullet.radius,
      )) {
        if (state.player.invulnerable <= 0) damageEntity(state, state.player, bullet.damage, null);
        remove = true;
      }
    }

    if (!remove) {
      for (const bot of aliveBots) {
        if (bot.id === bullet.ownerId || (state.mode === "tdm" && bot.team === bullet.team)) continue;
        if (segmentHitsCircle(
          previousX, previousY, bullet.x, bullet.y,
          bot.x, bot.y, BOT_RADIUS + bullet.radius,
        )) {
          damageEntity(state, bot, bullet.damage, bullet.ownerId === "player"
            ? state.player
            : state.bots.find((candidate) => candidate.id === bullet.ownerId));
          remove = true;
          break;
        }
      }
    }
    if (remove) state.bullets.splice(index, 1);
  }
}

function useAbility(state) {
  const player = state.player;
  if (!player.alive || player.abilityCooldown > 0) return;
  const ability = player.character.specialAbility;
  player.abilityCooldown = ability.cooldownSeconds;
  player.abilityFlash = 0.42;
  player.abilityRange = ability.radius;
  state.effects.abilityFlash = 0.46;
  state.effects.bannerText = `${ability.name.toUpperCase()} ACTIVATED`;
  state.effects.bannerTimer = 1;
  if (ability.key === "speed_boost") {
    player.abilityTimer = ability.durationSeconds;
  } else if (ability.key === "shield") {
    player.shieldTimer = ability.durationSeconds;
  } else if (ability.key === "invisibility") {
    player.invisibilityTimer = ability.durationSeconds;
  } else if (ability.key === "health_recovery") {
    player.health = Math.min(player.maxHealth, player.health + ability.power);
  } else if (ability.key === "energy_blast") {
    for (const bot of state.bots) {
      if (!bot.alive || (state.mode === "tdm" && bot.team === "blue")) continue;
      if (Math.hypot(bot.x - player.x, bot.y - player.y) <= ability.radius) {
        bot.thinkCooldown = Math.max(bot.thinkCooldown, 1.1);
        damageEntity(state, bot, ability.power, player);
      }
    }
  }
  emitParticles(state, player.x, player.y, player.character.appearance.primary, 34, 260);
}

function updateParticles(state, dt) {
  for (let index = state.particles.length - 1; index >= 0; index -= 1) {
    const particle = state.particles[index];
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 0.96;
    particle.vy *= 0.96;
    if (particle.life <= 0) state.particles.splice(index, 1);
  }
  if (state.particles.length > 420) state.particles.splice(0, state.particles.length - 420);
}

function updateCamera(state, width, height, dt) {
  const targetX = Math.max(0, Math.min(WORLD.width - width, state.player.x - width / 2));
  const targetY = Math.max(0, Math.min(WORLD.height - height, state.player.y - height / 2));
  const easing = Math.min(1, dt * 7);
  state.camera.x += (targetX - state.camera.x) * easing;
  state.camera.y += (targetY - state.camera.y) * easing;
}

export function stepGame(state, deltaSeconds, viewport) {
  if (state.paused || state.finished) return;
  const dt = Math.min(deltaSeconds, 0.05);
  state.elapsed += dt;
  state.timeRemaining = Math.max(0, state.timeRemaining - dt);
  state.effects.muzzleFlash = Math.max(0, state.effects.muzzleFlash - dt);
  state.effects.abilityFlash = Math.max(0, state.effects.abilityFlash - dt);
  state.effects.damageFlash = Math.max(0, state.effects.damageFlash - dt);
  state.effects.bannerTimer = Math.max(0, state.effects.bannerTimer - dt);

  updatePlayer(state, dt);
  updateBots(state, dt);
  updateBullets(state, dt);
  updateParticles(state, dt);
  updateCamera(state, viewport.width, viewport.height, dt);

  const targetKills = TARGET_KILLS[state.mode] ?? TARGET_KILLS.practice;
  const reachedScore = state.mode === "tdm"
    ? state.teamScores.blue >= targetKills || state.teamScores.red >= targetKills
    : state.player.kills >= targetKills;
  if (reachedScore || state.timeRemaining <= 0) {
    state.finished = true;
    state.paused = true;
  }
}

export function triggerAbility(state) {
  useAbility(state);
}

export function triggerReload(state) {
  startReload(state.player);
}

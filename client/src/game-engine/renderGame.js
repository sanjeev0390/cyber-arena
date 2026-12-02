import { COLORS, OBSTACLES, WORLD } from "./constants.js";

const TAU = Math.PI * 2;

function roundedRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.roundRect(x, y, width, height, r);
}

function drawFloor(context, camera, width, height) {
  context.fillStyle = COLORS.background;
  context.fillRect(0, 0, width, height);
  context.save();
  context.translate(-camera.x, -camera.y);
  context.fillStyle = "#0b111b";
  context.fillRect(0, 0, WORLD.width, WORLD.height);
  context.strokeStyle = COLORS.grid;
  context.lineWidth = 1;
  const grid = 50;
  const startX = Math.floor(camera.x / grid) * grid;
  const startY = Math.floor(camera.y / grid) * grid;
  context.beginPath();
  for (let x = startX; x <= camera.x + width + grid; x += grid) {
    context.moveTo(x, camera.y);
    context.lineTo(x, camera.y + height);
  }
  for (let y = startY; y <= camera.y + height + grid; y += grid) {
    context.moveTo(camera.x, y);
    context.lineTo(camera.x + width, y);
  }
  context.stroke();
  context.strokeStyle = "rgba(81, 244, 223, 0.3)";
  context.lineWidth = 3;
  context.strokeRect(0, 0, WORLD.width, WORLD.height);

  for (let index = 0; index < OBSTACLES.length; index += 1) {
    const obstacle = OBSTACLES[index];
    context.shadowBlur = 12;
    context.shadowColor = "rgba(0, 0, 0, 0.35)";
    context.fillStyle = obstacle.type === "building" ? "#182330" : "#202a36";
    context.fillRect(obstacle.x, obstacle.y, obstacle.width, obstacle.height);
    context.shadowBlur = 0;
    context.strokeStyle = obstacle.type === "building" ? "#34475a" : "#39475a";
    context.lineWidth = 2;
    context.strokeRect(obstacle.x + 1, obstacle.y + 1, obstacle.width - 2, obstacle.height - 2);
    context.fillStyle = index % 2 === 0 ? "rgba(81, 244, 223, 0.1)" : "rgba(177, 132, 255, 0.1)";
    context.fillRect(obstacle.x + 9, obstacle.y + 8, Math.min(20, obstacle.width - 18), 3);
    if (obstacle.type === "building" && obstacle.height > 200) {
      context.fillStyle = "rgba(104, 167, 255, 0.1)";
      for (let row = obstacle.y + 22; row < obstacle.y + obstacle.height - 16; row += 32) {
        context.fillRect(obstacle.x + 15, row, obstacle.width - 30, 7);
      }
    }
  }

  for (let index = 0; index < 17; index += 1) {
    const x = 70 + (index * 127) % (WORLD.width - 140);
    const y = 55 + (index * 211) % (WORLD.height - 110);
    if (OBSTACLES.some((rect) => x > rect.x - 24 && x < rect.x + rect.width + 24 && y > rect.y - 24 && y < rect.y + rect.height + 24)) continue;
    context.strokeStyle = "rgba(177, 132, 255, 0.2)";
    context.lineWidth = 1;
    context.beginPath();
    context.arc(x, y, 13, 0, TAU);
    context.stroke();
    context.fillStyle = "rgba(81, 244, 223, 0.55)";
    context.fillRect(x - 1, y - 1, 2, 2);
  }
  context.restore();
}

function drawHealthBar(context, entity, screenX, screenY, width) {
  const barY = screenY - entity.radius - 15;
  context.fillStyle = "rgba(3, 5, 10, 0.82)";
  context.fillRect(screenX - width / 2, barY, width, 4);
  context.fillStyle = entity.health / entity.maxHealth > 0.5 ? COLORS.green : COLORS.orange;
  context.fillRect(screenX - width / 2, barY, width * Math.max(0, entity.health / entity.maxHealth), 4);
}

function drawActor(context, entity, camera, isPlayer, state) {
  if (!entity.alive || entity.visible === false) return;
  const screenX = entity.x - camera.x;
  const screenY = entity.y - camera.y;
  if (screenX < -60 || screenY < -60 || screenX > context.canvas.clientWidth + 60 || screenY > context.canvas.clientHeight + 60) return;
  const appearance = entity.character?.appearance ?? entity.appearance;
  const teamColor = isPlayer
    ? appearance?.primary ?? COLORS.cyan
    : entity.team === "blue"
      ? COLORS.blue
      : COLORS.red;
  const flicker = entity.invulnerable > 0 && Math.floor(state.elapsed * 16) % 2 === 0;
  const bob = entity.moving ? Math.sin(state.elapsed * 14 + (isPlayer ? 0 : entity.id)) * 1.6 : 0;

  context.save();
  context.translate(screenX, screenY + bob);
  if (flicker) context.globalAlpha = 0.55;
  if (isPlayer && entity.invisibilityTimer > 0) context.globalAlpha = 0.28;
  context.fillStyle = "rgba(0, 0, 0, 0.32)";
  context.beginPath();
  context.ellipse(2, 6, entity.radius * 1.05, entity.radius * 0.82, 0, 0, TAU);
  context.fill();

  context.rotate(entity.angle);
  context.fillStyle = isPlayer ? appearance?.accent ?? "#93a9bf" : entity.team === "blue" ? "#5c83bb" : "#af637d";
  roundedRect(context, 1, -6.5, entity.radius + 13, 13, 3);
  context.fill();
  context.fillStyle = entity.hitFlash > 0 ? "#fff0e8" : isPlayer ? appearance?.primary ?? "#2b3646" : "#2b3646";
  const style = appearance?.style;
  if (style === "ninja" || style === "shadow" || style === "specter") {
    context.beginPath();
    context.moveTo(entity.radius * 0.85, 0);
    context.lineTo(-entity.radius * 0.6, -entity.radius * 0.82);
    context.lineTo(-entity.radius * 0.6, entity.radius * 0.82);
    context.closePath();
  } else {
    roundedRect(context, -1, -entity.radius * 0.78, entity.radius * 1.52, entity.radius * 1.56, style === "heavy" ? 3 : 7);
  }
  context.fill();
  context.fillStyle = teamColor;
  context.beginPath();
  context.arc(0, 0, entity.radius * 0.77, 0, TAU);
  context.fill();
  context.fillStyle = isPlayer ? "#e5fffb" : "#f7eaf0";
  context.beginPath();
  context.arc(2, -2, entity.radius * 0.34, 0, TAU);
  context.fill();
  context.fillStyle = teamColor;
  context.fillRect(6, -2, 3, 4);
  context.restore();

  if (isPlayer && entity.shieldTimer > 0) {
    context.strokeStyle = appearance?.accent ?? COLORS.cyan;
    context.lineWidth = 2;
    context.beginPath();
    context.arc(screenX, screenY, entity.radius + 5, 0, TAU);
    context.stroke();
  }
  if (!isPlayer) {
    context.font = "600 9px monospace";
    context.textAlign = "center";
    context.fillStyle = "rgba(10, 14, 22, 0.75)";
    context.fillText(entity.name, screenX + 1, screenY - entity.radius - 22);
    context.fillStyle = "#c6d1de";
    context.fillText(entity.name, screenX, screenY - entity.radius - 23);
    drawHealthBar(context, entity, screenX, screenY, 34);
  } else {
    context.font = "700 9px monospace";
    context.textAlign = "center";
    context.fillStyle = "#d9fff8";
    context.fillText(state.nickname, screenX, screenY - entity.radius - 24);
  }
}

function drawBullets(context, bullets, camera) {
  context.save();
  context.lineCap = "round";
  for (const bullet of bullets) {
    const x = bullet.x - camera.x;
    const y = bullet.y - camera.y;
    context.globalAlpha = Math.min(1, bullet.life * 2);
    context.strokeStyle = bullet.color;
    context.lineWidth = bullet.radius * 1.5;
    context.shadowBlur = 12;
    context.shadowColor = bullet.color;
    context.beginPath();
    context.moveTo(x - bullet.vx * 0.027, y - bullet.vy * 0.027);
    context.lineTo(x, y);
    context.stroke();
  }
  context.restore();
}

function drawParticles(context, particles, camera) {
  for (const particle of particles) {
    context.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    context.fillStyle = particle.color;
    context.fillRect(particle.x - camera.x, particle.y - camera.y, particle.size, particle.size);
  }
  context.globalAlpha = 1;
}

function panel(context, x, y, width, height) {
  context.fillStyle = "rgba(8, 12, 20, 0.86)";
  context.strokeStyle = "rgba(156, 177, 194, 0.2)";
  context.lineWidth = 1;
  roundedRect(context, x, y, width, height, 7);
  context.fill();
  context.stroke();
}

function drawMinimap(context, state, width) {
  const size = Math.min(142, Math.max(100, width * 0.18));
  const x = width - size - 20;
  const y = 85;
  panel(context, x - 7, y - 7, size + 14, size + 14);
  context.fillStyle = "#111a25";
  context.fillRect(x, y, size, size);
  const scaleX = size / WORLD.width;
  const scaleY = size / WORLD.height;
  for (const obstacle of OBSTACLES) {
    context.fillStyle = obstacle.type === "building" ? "#46566a" : "#303b4b";
    context.fillRect(x + obstacle.x * scaleX, y + obstacle.y * scaleY, obstacle.width * scaleX, obstacle.height * scaleY);
  }
  for (const bot of state.bots) {
    if (!bot.alive) continue;
    context.fillStyle = bot.team === "blue" ? COLORS.blue : COLORS.red;
    context.fillRect(x + bot.x * scaleX - 1.5, y + bot.y * scaleY - 1.5, 3, 3);
  }
  context.fillStyle = COLORS.cyan;
  context.beginPath();
  context.arc(x + state.player.x * scaleX, y + state.player.y * scaleY, 3, 0, TAU);
  context.fill();
  context.strokeStyle = "rgba(81, 244, 223, 0.55)";
  context.lineWidth = 1;
  context.strokeRect(
    x + state.camera.x * scaleX,
    y + state.camera.y * scaleY,
    Math.min(size, context.canvas.clientWidth * scaleX),
    Math.min(size, context.canvas.clientHeight * scaleY),
  );
}

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remaining = Math.ceil(seconds % 60).toString().padStart(2, "0");
  return `${minutes}:${remaining}`;
}

function drawHud(context, state, width, height) {
  const player = state.player;
  const modeName = state.mode === "tdm" ? "TEAM DEATHMATCH" : state.mode === "ffa" ? "FREE FOR ALL" : "PRACTICE SIM";
  const hudBottom = height - (width < 600 ? 170 : 0);

  const topGradient = context.createLinearGradient(0, 0, 0, 104);
  topGradient.addColorStop(0, "rgba(4, 7, 13, 0.88)");
  topGradient.addColorStop(1, "rgba(4, 7, 13, 0)");
  context.fillStyle = topGradient;
  context.fillRect(0, 0, width, 110);
  context.textAlign = "left";
  context.font = "600 8px monospace";
  context.fillStyle = COLORS.muted;
  context.fillText(modeName, 20, 82);
  panel(context, width / 2 - 67, 69, 134, 51);
  context.textAlign = "center";
  context.font = "700 19px monospace";
  context.fillStyle = state.timeRemaining < 30 ? COLORS.orange : COLORS.text;
  context.fillText(formatTime(state.timeRemaining), width / 2, 93);
  context.font = "600 7px monospace";
  context.fillStyle = COLORS.muted;
  context.fillText(state.mode === "practice" ? "SIMULATION" : "ROUND TIME", width / 2, 108);

  if (state.mode === "tdm") {
    panel(context, width / 2 - 101, 126, 202, 37);
    context.textAlign = "center";
    context.font = "700 11px monospace";
    context.fillStyle = COLORS.blue;
    context.fillText(`${state.teamScores.blue}`, width / 2 - 48, 149);
    context.fillStyle = COLORS.muted;
    context.font = "600 8px monospace";
    context.fillText("BLUE", width / 2 - 74, 149);
    context.fillStyle = "#778398";
    context.fillText("—", width / 2, 149);
    context.fillStyle = COLORS.red;
    context.font = "700 11px monospace";
    context.fillText(`${state.teamScores.red}`, width / 2 + 48, 149);
    context.fillStyle = COLORS.muted;
    context.font = "600 8px monospace";
    context.fillText("RED", width / 2 + 74, 149);
  } else {
    panel(context, 20, 92, 148, 43);
    context.textAlign = "left";
    context.font = "600 7px monospace";
    context.fillStyle = COLORS.muted;
    context.fillText("ELIMINATIONS", 32, 108);
    context.font = "700 17px monospace";
    context.fillStyle = COLORS.text;
    context.fillText(`${player.kills}`, 32, 127);
    context.font = "600 8px monospace";
    context.fillStyle = COLORS.muted;
    context.fillText(`/ ${state.scoreLimit}`, 56, 126);
  }

  drawMinimap(context, state, width);

  const bottomGradient = context.createLinearGradient(0, height - 130, 0, height);
  bottomGradient.addColorStop(0, "rgba(4, 7, 13, 0)");
  bottomGradient.addColorStop(1, "rgba(4, 7, 13, 0.91)");
  context.fillStyle = bottomGradient;
  context.fillRect(0, height - 130, width, 130);

  const healthWidth = width < 600 ? 125 : Math.min(260, Math.max(166, width * 0.27));
  const healthX = 25;
  const healthY = hudBottom - 58;
  context.textAlign = "left";
  context.font = "600 8px monospace";
  context.fillStyle = COLORS.muted;
  context.fillText("VITALS", healthX, healthY - 20);
  context.font = "700 13px monospace";
  context.fillStyle = player.health > 32 ? COLORS.text : COLORS.orange;
  context.fillText(`${Math.ceil(player.health)}`, healthX + healthWidth + 9, healthY + 1);
  context.fillStyle = "rgba(255,255,255,0.12)";
  roundedRect(context, healthX, healthY - 11, healthWidth, 8, 3);
  context.fill();
  const healthGradient = context.createLinearGradient(healthX, 0, healthX + healthWidth, 0);
  healthGradient.addColorStop(0, player.health > 32 ? COLORS.cyan : COLORS.orange);
  healthGradient.addColorStop(1, player.health > 32 ? COLORS.blue : COLORS.red);
  context.fillStyle = healthGradient;
  roundedRect(context, healthX, healthY - 11, healthWidth * Math.max(0, player.health / player.maxHealth), 8, 3);
  context.fill();

  const ammoX = width - 210;
  context.textAlign = "right";
  context.font = "600 8px monospace";
  context.fillStyle = COLORS.muted;
  context.fillText(player.reloadTimer > 0 ? "RELOADING" : `${player.weapon.name.toUpperCase()} / PRIMARY`, width - 27, hudBottom - 83);
  context.textAlign = "left";
  context.font = "700 29px monospace";
  context.fillStyle = player.ammo <= 5 ? COLORS.orange : COLORS.text;
  context.fillText(`${player.ammo.toString().padStart(2, "0")}`, ammoX, hudBottom - 47);
  context.font = "600 12px monospace";
  context.fillStyle = COLORS.muted;
  context.fillText(`/ ${player.weapon.magazineCapacity}`, ammoX + 45, hudBottom - 48);
  context.textAlign = "right";
  context.font = "700 9px monospace";
  context.fillStyle = COLORS.cyan;
  context.fillText("R  RELOAD", width - 27, hudBottom - 28);

  if (width >= 600) {
    const abilityX = width / 2 - 23;
    const abilityY = hudBottom - 49;
    context.textAlign = "center";
    context.fillStyle = player.abilityCooldown > 0 ? "rgba(17, 26, 37, 0.9)" : "rgba(81, 244, 223, 0.12)";
    context.strokeStyle = player.abilityCooldown > 0 ? "rgba(151, 165, 181, 0.32)" : COLORS.cyan;
    context.lineWidth = 1;
    roundedRect(context, abilityX, abilityY - 25, 46, 41, 5);
    context.fill();
    context.stroke();
    context.font = "800 10px monospace";
    context.fillStyle = player.abilityCooldown > 0 ? COLORS.muted : COLORS.cyan;
    context.fillText("SPACE", width / 2, abilityY - 2);
    context.font = "600 5px monospace";
    context.fillStyle = COLORS.muted;
    context.fillText(player.abilityCooldown > 0 ? `${player.abilityCooldown.toFixed(1)}s` : player.character.specialAbility.name.toUpperCase(), width / 2, abilityY + 11);
  }

  if (width >= 600) {
    context.textAlign = "left";
    context.font = "600 7px monospace";
    context.fillStyle = "rgba(196, 209, 224, 0.72)";
    context.fillText(`WASD MOVE · MOUSE AIM · CLICK FIRE · SPACE ${player.character.specialAbility.name.toUpperCase()} · ESC PAUSE`, 25, height - 15);
  }

  if (state.effects.bannerTimer > 0) {
    const alpha = Math.min(1, state.effects.bannerTimer * 2);
    context.globalAlpha = alpha;
    context.textAlign = "center";
    context.font = "800 11px monospace";
    context.fillStyle = COLORS.cyan;
    context.shadowBlur = 14;
    context.shadowColor = COLORS.cyan;
    context.fillText(state.effects.bannerText, width / 2, height * 0.72);
    context.shadowBlur = 0;
    context.globalAlpha = 1;
  }
}

export function renderGame(context, state, width, height) {
  context.clearRect(0, 0, width, height);
  drawFloor(context, state.camera, width, height);
  context.save();
  context.translate(-state.camera.x, -state.camera.y);
  if (state.player.abilityFlash > 0) {
    context.beginPath();
    context.arc(state.player.x, state.player.y, (state.player.abilityRange || 80) * (1 - state.player.abilityFlash / 0.42), 0, TAU);
    context.strokeStyle = state.player.character.appearance.primary;
    context.lineWidth = 4;
    context.stroke();
  }
  context.restore();
  drawParticles(context, state.particles, state.camera);
  drawBullets(context, state.bullets, state.camera);
  for (const bot of state.bots) drawActor(context, bot, state.camera, false, state);
  drawActor(context, state.player, state.camera, true, state);

  if (state.effects.damageFlash > 0) {
    context.fillStyle = `rgba(255, 55, 96, ${state.effects.damageFlash * 0.18})`;
    context.fillRect(0, 0, width, height);
  }
  if (state.effects.abilityFlash > 0) {
    context.fillStyle = `rgba(81, 244, 223, ${state.effects.abilityFlash * 0.035})`;
    context.fillRect(0, 0, width, height);
  }
  drawHud(context, state, width, height);

  const mouse = state.input;
  if (state.player.alive) {
    context.strokeStyle = "rgba(229, 255, 251, 0.9)";
    context.lineWidth = 1;
    context.beginPath();
    context.arc(mouse.mouseX, mouse.mouseY, 8, 0, TAU);
    context.moveTo(mouse.mouseX - 13, mouse.mouseY);
    context.lineTo(mouse.mouseX - 5, mouse.mouseY);
    context.moveTo(mouse.mouseX + 5, mouse.mouseY);
    context.lineTo(mouse.mouseX + 13, mouse.mouseY);
    context.moveTo(mouse.mouseX, mouse.mouseY - 13);
    context.lineTo(mouse.mouseX, mouse.mouseY - 5);
    context.moveTo(mouse.mouseX, mouse.mouseY + 5);
    context.lineTo(mouse.mouseX, mouse.mouseY + 13);
    context.stroke();
  }
}

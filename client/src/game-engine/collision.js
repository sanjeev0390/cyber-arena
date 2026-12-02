import { OBSTACLES, WORLD } from "./constants.js";

export function circleHitsRect(x, y, radius, rect) {
  const nearestX = Math.max(rect.x, Math.min(x, rect.x + rect.width));
  const nearestY = Math.max(rect.y, Math.min(y, rect.y + rect.height));
  const dx = x - nearestX;
  const dy = y - nearestY;
  return dx * dx + dy * dy < radius * radius;
}

export function moveCircle(entity, dx, dy, obstacles = OBSTACLES) {
  const nextX = Math.max(entity.radius, Math.min(WORLD.width - entity.radius, entity.x + dx));
  if (!obstacles.some((rect) => circleHitsRect(nextX, entity.y, entity.radius, rect))) {
    entity.x = nextX;
  }

  const nextY = Math.max(entity.radius, Math.min(WORLD.height - entity.radius, entity.y + dy));
  if (!obstacles.some((rect) => circleHitsRect(entity.x, nextY, entity.radius, rect))) {
    entity.y = nextY;
  }
}

export function pointHitsRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.width &&
    y >= rect.y && y <= rect.y + rect.height;
}

export function segmentHitsRect(x1, y1, x2, y2, rect) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  let tMin = 0;
  let tMax = 1;
  const clips = [
    [-dx, x1 - rect.x],
    [dx, rect.x + rect.width - x1],
    [-dy, y1 - rect.y],
    [dy, rect.y + rect.height - y1],
  ];

  for (const [direction, distance] of clips) {
    if (direction === 0) {
      if (distance < 0) return false;
      continue;
    }
    const ratio = distance / direction;
    if (direction < 0) tMin = Math.max(tMin, ratio);
    else tMax = Math.min(tMax, ratio);
    if (tMin > tMax) return false;
  }
  return true;
}

export function segmentHitsCircle(x1, y1, x2, y2, centerX, centerY, radius) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  const projection = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, ((centerX - x1) * dx + (centerY - y1) * dy) / lengthSquared));
  const closestX = x1 + projection * dx;
  const closestY = y1 + projection * dy;
  const distanceX = centerX - closestX;
  const distanceY = centerY - closestY;
  return distanceX * distanceX + distanceY * distanceY <= radius * radius;
}

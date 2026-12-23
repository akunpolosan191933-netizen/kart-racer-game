export function checkCircleCollision(x1, y1, r1, x2, y2, r2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const distSq = dx * dx + dy * dy;
  const rSum = r1 + r2;
  return distSq < rSum * rSum;
}

export function resolveCollision(kart1, kart2, elasticity = 0.5) {
  const dx = kart2.x - kart1.x;
  const dy = kart2.y - kart1.y;
  const dist = Math.hypot(dx, dy);
  
  if (dist === 0) return;
  
  const nx = dx / dist;
  const ny = dy / dist;
  
  const dvx = kart2.vx - kart1.vx;
  const dvy = kart2.vy - kart1.vy;
  const dvn = dvx * nx + dvy * ny;
  
  if (dvn > 0) return;
  
  const impulse = (-(1 + elasticity) * dvn) / 2;
  
  kart1.vx -= impulse * nx;
  kart1.vy -= impulse * ny;
  kart2.vx += impulse * nx;
  kart2.vy += impulse * ny;
}

export function applyFriction(kart, friction, dt) {
  kart.vx *= Math.pow(friction, dt * 60);
  kart.vy *= Math.pow(friction, dt * 60);
  kart.speed = Math.hypot(kart.vx, kart.vy);
}

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function angleLerp(a, b, t) {
  let diff = b - a;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

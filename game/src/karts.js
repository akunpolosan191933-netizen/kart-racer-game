import { SeededRNG } from './rng.js';

export const KART_COLORS = [
  '#ff3333', '#33ff33', '#3333ff', '#ffff33',
  '#ff33ff', '#33ffff', '#ff9933', '#9933ff'
];

export const ITEM_TYPES = ['boost', 'shield', 'slick', 'homing'];

export class Kart {
  constructor(index, x, y, angle, isPlayer = false, rngSeed = 1) {
    this.index = index;
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.isPlayer = isPlayer;
    this.color = KART_COLORS[index % KART_COLORS.length];
    this.rng = new SeededRNG(rngSeed + index);
    
    this.vx = 0;
    this.vy = 0;
    this.speed = 0;
    this.maxSpeed = 280;
    this.acceleration = 1200;
    this.turnSpeed = 3.5;
    this.driftTurnSpeed = 5.5;
    this.driftAngle = 0;
    this.isDrifting = false;
    this.driftCharge = 0;
    this.maxDriftCharge = 1;
    this.boostTimer = 0;
    this.boostSpeed = 450;
    this.shieldTimer = 0;
    this.spinTimer = 0;
    this.hitCooldown = 0;
    this.item = null;
    this.lap = 0;
    this.progress = 0;
    this.totalProgress = 0;
    this.finished = false;
    this.finishTime = 0;
    this.position = 1;
    this.wasHit = false;
    this.squash = 1;
    this.stretch = 1;
    this.screenShake = 0;
    this.lastCheckpoint = 0;
  }

  update(input, dt, track, karts) {
    if (this.finished) return;

    if (this.spinTimer > 0) {
      this.spinTimer -= dt;
      this.angle += 12 * dt;
      this.speed *= 0.95;
      this.vx = Math.cos(this.angle) * this.speed;
      this.vy = Math.sin(this.angle) * this.speed;
    } else {
      this.handleInput(input, dt);
      this.handleDrift(dt);
      this.handleBoost(dt);
      this.handleShield(dt);
      this.applyPhysics(dt, track);
      this.checkCollisions(karts);
    }

    this.updateProgress(track);
    this.updateVisuals(dt);
    
    if (this.hitCooldown > 0) this.hitCooldown -= dt;
  }

  handleInput(input, dt) {
    if (!this.isPlayer) return;

    const accelerating = input.up;
    const braking = input.down;
    const turningLeft = input.left;
    const turningRight = input.right;
    const drifting = input.drift;

    if (accelerating) {
      this.speed = Math.min(this.speed + this.acceleration * dt, this.maxSpeed + (this.boostTimer > 0 ? this.boostSpeed - this.maxSpeed : 0));
    } else if (braking) {
      this.speed = Math.max(this.speed - this.acceleration * 1.5 * dt, -80);
    } else {
      this.speed *= 0.98;
    }

    let turnRate = this.turnSpeed;
    if (this.isDrifting) turnRate = this.driftTurnSpeed;

    if (turningLeft) this.angle -= turnRate * dt * (this.speed / this.maxSpeed);
    if (turningRight) this.angle += turnRate * dt * (this.speed / this.maxSpeed);

    if (drifting && Math.abs(this.speed) > 50) {
      if (!this.isDrifting) {
        this.isDrifting = true;
        this.driftCharge = 0;
        this.driftAngle = turningLeft ? -1 : 1;
      }
      this.driftCharge = Math.min(this.driftCharge + dt * 1.5, this.maxDriftCharge);
      this.angle += this.driftAngle * this.driftTurnSpeed * 0.8 * dt;
    } else if (this.isDrifting) {
      this.releaseDrift();
    }
  }

  handleDrift(dt) {
    if (this.isDrifting) {
      const driftForce = 0.3;
      this.vx += Math.cos(this.angle + Math.PI/2) * this.driftAngle * this.speed * driftForce * dt;
      this.vy += Math.sin(this.angle + Math.PI/2) * this.driftAngle * this.speed * driftForce * dt;
    }
  }

  releaseDrift() {
    if (this.driftCharge > 0.3) {
      this.boostTimer = 0.5 + this.driftCharge * 1.0;
      this.squash = 0.7;
      this.stretch = 1.4;
    }
    this.isDrifting = false;
    this.driftCharge = 0;
    this.driftAngle = 0;
  }

  handleBoost(dt) {
    if (this.boostTimer > 0) {
      this.boostTimer -= dt;
      this.maxSpeed = 450;
    } else {
      this.maxSpeed = 280;
    }
  }

  handleShield(dt) {
    if (this.shieldTimer > 0) {
      this.shieldTimer -= dt;
    }
  }

  applyPhysics(dt, track) {
    const targetVx = Math.cos(this.angle) * this.speed;
    const targetVy = Math.sin(this.angle) * this.speed;
    
    const grip = this.isDrifting ? 0.3 : 1.0;
    const onTrack = track.isOnTrack(this.x, this.y);
    const onShortcut = track.isOnShortcut(this.x, this.y);
    
    let drag = onTrack ? 0.98 : 0.85;
    if (onShortcut) drag = 0.75;
    
    this.vx = this.vx * (1 - (1 - drag) * 10 * dt) + targetVx * (1 - drag) * 10 * dt * grip;
    this.vy = this.vy * (1 - (1 - drag) * 10 * dt) + targetVy * (1 - drag) * 10 * dt * grip;
    
    this.speed = Math.hypot(this.vx, this.vy);
    if (this.speed > 0.1) {
      this.angle = Math.atan2(this.vy, this.vx);
    }

    this.x += this.vx * dt;
    this.y += this.vy * dt;
  }

  checkCollisions(karts) {
    for (const other of karts) {
      if (other === this || other.finished) continue;
      const dx = other.x - this.x;
      const dy = other.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 36 && dist > 0) {
        if (this.hitCooldown <= 0 && other.hitCooldown <= 0) {
          this.handleHit(other, dx / dist, dy / dist);
        }
      }
    }
  }

  handleHit(other, nx, ny) {
    if (this.shieldTimer > 0) {
      this.shieldTimer = 0;
      this.squash = 0.8;
      this.stretch = 1.2;
      return;
    }
    if (other.shieldTimer > 0) return;

    const impulse = 400;
    this.vx -= nx * impulse;
    this.vy -= ny * impulse;
    this.spinTimer = 0.4;
    this.hitCooldown = 0.5;
    this.speed *= 0.3;
    this.squash = 0.6;
    this.stretch = 1.5;
    this.screenShake = 0.5;
    this.wasHit = true;
    
    other.vx += nx * impulse * 0.5;
    other.vy += ny * impulse * 0.5;
    other.hitCooldown = 0.5;
  }

  useItem(track, karts) {
    if (!this.item) return null;
    
    const item = this.item;
    this.item = null;
    
    switch (item) {
      case 'boost':
        this.boostTimer = 2.5;
        this.squash = 0.7;
        this.stretch = 1.4;
        break;
      case 'shield':
        this.shieldTimer = 5.0;
        break;
      case 'slick':
        this.deploySlick(karts);
        break;
      case 'homing':
        this.fireHoming(karts);
        break;
    }
    return item;
  }

  deploySlick(karts) {
    for (const other of karts) {
      if (other === this || other.finished) continue;
      const dx = other.x - this.x;
      const dy = other.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 150 && Math.random() > 0.5) {
        other.spinTimer = 0.6;
        other.hitCooldown = 0.8;
        other.speed *= 0.2;
        other.squash = 0.6;
        other.stretch = 1.5;
        other.screenShake = 0.4;
      }
    }
  }

  fireHoming(karts) {
    let target = null;
    let minDist = Infinity;
    for (const other of karts) {
      if (other === this || other.finished) continue;
      const dx = other.x - this.x;
      const dy = other.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < minDist && dist < 400) {
        minDist = dist;
        target = other;
      }
    }
    if (target) {
      target.spinTimer = 0.5;
      target.hitCooldown = 0.6;
      target.speed *= 0.3;
      target.squash = 0.6;
      target.stretch = 1.5;
      target.screenShake = 0.5;
    }
  }

  giveItem(item) {
    if (!this.item) this.item = item;
  }

  updateProgress(track) {
    this.progress = track.getProgress(this.x, this.y);
    
    const prevProgress = this.lastCheckpoint;
    if (this.progress - prevProgress > 0.5) {
      this.lap--;
    } else if (prevProgress - this.progress > 0.5) {
      this.lap++;
    }
    this.lastCheckpoint = this.progress;
    this.totalProgress = this.lap + this.progress;
  }

  updateVisuals(dt) {
    this.squash += (1 - this.squash) * dt * 8;
    this.stretch += (1 - this.stretch) * dt * 8;
    this.screenShake *= 0.9;
  }

  render(ctx, camera) {
    ctx.save();
    ctx.translate(this.x - camera.x, this.y - camera.y);
    ctx.rotate(this.angle);
    ctx.scale(this.stretch, this.squash);

    const shakeX = (Math.random() - 0.5) * this.screenShake * 4;
    const shakeY = (Math.random() - 0.5) * this.screenShake * 4;
    ctx.translate(shakeX, shakeY);

    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.roundRect(-18, -10, 36, 20, 4);
    ctx.fill();

    ctx.fillStyle = '#222';
    ctx.fillRect(-14, -6, 8, 12);

    if (this.shieldTimer > 0) {
      ctx.strokeStyle = `rgba(0, 200, 255, ${0.5 + Math.sin(Date.now()/100) * 0.3})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (this.boostTimer > 0) {
      ctx.fillStyle = `rgba(255, 170, 0, ${0.6 + Math.sin(Date.now()/50) * 0.4})`;
      ctx.beginPath();
      ctx.moveTo(-24, -4);
      ctx.lineTo(-36, -8);
      ctx.lineTo(-36, 8);
      ctx.lineTo(-24, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-24, 4);
      ctx.lineTo(-36, 0);
      ctx.lineTo(-24, -4);
      ctx.fill();
    }

    ctx.restore();
  }
}

export function createStartingGrid(track, playerIndex = 0) {
  const karts = [];
  const fl = track.finishLine;
  const angle = fl.angle;
  const tangentX = Math.cos(angle);
  const tangentY = Math.sin(angle);
  const perpX = -Math.sin(angle);
  const perpY = Math.cos(angle);
  
  for (let i = 0; i < 8; i++) {
    const row = Math.floor(i / 2);
    const col = (i % 2 === 0) ? -1 : 1;
    
    const distBehind = 25 + row * 40;
    const sideOffset = col * 20;
    
    const x = fl.x - tangentX * distBehind + perpX * sideOffset;
    const y = fl.y - tangentY * distBehind + perpY * sideOffset;
    const isPlayer = (i === playerIndex);
    const kart = new Kart(i, x, y, angle, isPlayer, 42);
    kart.lap = 0;
    karts.push(kart);
  }
  
  return karts;
}

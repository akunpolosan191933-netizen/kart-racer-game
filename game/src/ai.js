import { SeededRNG } from './rng.js';

export class AIDriver {
  constructor(kart, track, difficulty = 1.0, rngSeed = 1) {
    this.kart = kart;
    this.track = track;
    this.difficulty = difficulty;
    this.rng = new SeededRNG(rngSeed);
    this.targetPoint = { x: 0, y: 0 };
    this.lookahead = 120 + this.rng.nextFloat(-20, 20);
    this.reactionDelay = 0.05 + this.rng.nextFloat(0, 0.1);
    this.reactionTimer = 0;
    this.stuckTimer = 0;
    this.lastPos = { x: 0, y: 0 };
    this.useItemTimer = 0;
    this.preferredLine = this.rng.nextFloat(-0.3, 0.3);
  }

  getInput(dt, playerKart) {
    this.reactionTimer -= dt;
    if (this.reactionTimer > 0) {
      return this.lastInput || { up: true, down: false, left: false, right: false, drift: false, item: false };
    }
    this.reactionTimer = this.reactionDelay;

    const rubberBand = this.calculateRubberBand(playerKart);
    const targetSpeed = this.kart.maxSpeed * (0.85 + rubberBand * 0.25);
    
    const racingLine = this.track.getRacingLine(this.kart.progress);
    const dx = racingLine.x - this.kart.x;
    const dy = racingLine.y - this.kart.y;
    const targetAngle = Math.atan2(dy, dx);
    
    let angleDiff = targetAngle - this.kart.angle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

    const shortcut = this.track.shortcut;
    let useShortcut = false;
    if (shortcut && this.kart.progress > 0.3 && this.kart.progress < 0.7) {
      const distToShortcut = Math.hypot(this.kart.x - shortcut.centerX, this.kart.y - shortcut.centerY);
      if (distToShortcut < 200 && this.rng.next() < 0.3 + rubberBand * 0.4) {
        useShortcut = true;
      }
    }

    let targetX = racingLine.x;
    let targetY = racingLine.y;
    if (useShortcut) {
      targetX = shortcut.centerX;
      targetY = shortcut.centerY;
    }

    const lookaheadX = targetX + Math.cos(targetAngle) * this.lookahead;
    const lookaheadY = targetY + Math.sin(targetAngle) * this.lookahead;
    
    const toTargetX = lookaheadX - this.kart.x;
    const toTargetY = lookaheadY - this.kart.y;
    const targetAngleGlobal = Math.atan2(toTargetY, toTargetX);
    
    let steerDiff = targetAngleGlobal - this.kart.angle;
    while (steerDiff > Math.PI) steerDiff -= Math.PI * 2;
    while (steerDiff < -Math.PI) steerDiff += Math.PI * 2;

    const input = {
      up: this.kart.speed < targetSpeed,
      down: this.kart.speed > targetSpeed * 1.1,
      left: steerDiff < -0.15,
      right: steerDiff > 0.15,
      drift: Math.abs(steerDiff) > 0.8 && this.kart.speed > 100,
      item: false
    };

    if (this.kart.item && this.useItemTimer <= 0) {
      const posRatio = this.kart.position / 8;
      if (posRatio > 0.5 || this.rng.next() < 0.15) {
        input.item = true;
        this.useItemTimer = this.rng.nextFloat(1, 3);
      }
    }
    this.useItemTimer -= dt;

    this.checkStuck(dt);
    if (this.stuckTimer > 1.0) {
      input.up = true;
      input.down = false;
      input.left = this.rng.next() > 0.5;
      input.right = !input.left;
      input.drift = true;
    }

    this.lastInput = input;
    return input;
  }

  calculateRubberBand(playerKart) {
    if (!playerKart) return 0;
    const playerProgress = playerKart.totalProgress;
    const aiProgress = this.kart.totalProgress;
    const diff = playerProgress - aiProgress;
    return Math.max(0, Math.min(1, diff * 0.5));
  }

  checkStuck(dt) {
    const dist = Math.hypot(this.kart.x - this.lastPos.x, this.kart.y - this.lastPos.y);
    if (dist < 5 * dt) {
      this.stuckTimer += dt;
    } else {
      this.stuckTimer = 0;
    }
    this.lastPos.x = this.kart.x;
    this.lastPos.y = this.kart.y;
  }
}

export function createAI(karts, track, playerIndex) {
  const aiDrivers = [];
  for (let i = 0; i < karts.length; i++) {
    if (i !== playerIndex) {
      const difficulty = 0.8 + (i / karts.length) * 0.4;
      aiDrivers.push(new AIDriver(karts[i], track, difficulty, 100 + i));
    } else {
      aiDrivers.push(null);
    }
  }
  return aiDrivers;
}

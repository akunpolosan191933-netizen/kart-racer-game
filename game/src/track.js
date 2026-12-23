import { SeededRNG } from './rng.js';

export const TRACK_WIDTH = 120;
export const SHORTCUT_WIDTH = 40;

export class Track {
  constructor(seed = 1) {
    this.rng = new SeededRNG(seed);
    this.centerline = [];
    this.innerEdge = [];
    this.outerEdge = [];
    this.shortcut = null;
    this.itemBoxes = [];
    this.finishLine = { x: 0, y: 0, angle: 0 };
    this.generate();
  }

  generate() {
    const points = 48;
    this.centerline = [];
    for (let i = 0; i < points; i++) {
      const angle = (i / points) * Math.PI * 2;
      const r = 430 + 95 * Math.sin(3 * angle + 0.6) + 55 * Math.sin(5 * angle);
      const x = 800 + Math.cos(angle) * r;
      const y = 500 + Math.sin(angle) * r * 0.74;
      this.centerline.push({ x, y, angle });
    }

    this.computeEdges();
    this.placeItemBoxes();
    this.createShortcut();
    this.setFinishLine();
  }

  computeEdges() {
    this.innerEdge = [];
    this.outerEdge = [];
    const N = this.centerline.length;
    for (let i = 0; i < N; i++) {
      const curr = this.centerline[i];
      const next = this.centerline[(i + 1) % N];
      const prev = this.centerline[(i - 1 + N) % N];
      
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const tx = dx / len;
      const ty = dy / len;
      
      curr.angle = Math.atan2(ty, tx);
      
      const perpX = -ty;
      const perpY = tx;
      const halfWidth = TRACK_WIDTH / 2;
      
      this.innerEdge.push({
        x: curr.x - perpX * halfWidth,
        y: curr.y - perpY * halfWidth
      });
      this.outerEdge.push({
        x: curr.x + perpX * halfWidth,
        y: curr.y + perpY * halfWidth
      });
    }
  }

  placeItemBoxes() {
    this.itemBoxes = [];
    const boxCount = 12;
    const N = this.centerline.length;
    const segmentLength = N / boxCount;
    
    for (let i = 0; i < boxCount; i++) {
      const idx = Math.floor(i * segmentLength + this.rng.nextFloat(0.2, 0.8) * segmentLength) % N;
      const pt = this.centerline[idx];
      const prev = this.centerline[(idx - 1 + N) % N];
      const next = this.centerline[(idx + 1) % N];
      
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const tx = dx / len;
      const ty = dy / len;
      const perpX = -ty;
      const perpY = tx;
      
      const side = (i % 2 === 0) ? 1 : -1;
      const offset = this.rng.nextFloat(0.05, 0.28) * TRACK_WIDTH * side;
      
      this.itemBoxes.push({
        x: pt.x + perpX * offset,
        y: pt.y + perpY * offset,
        active: true,
        respawnTimer: 0,
        index: i
      });
    }
  }

  createShortcut() {
    const hairpinIdx = this.findSharpestTurn();
    const pt = this.centerline[hairpinIdx];
    const nextPt = this.centerline[(hairpinIdx + 1) % this.centerline.length];
    const prevPt = this.centerline[(hairpinIdx - 1 + this.centerline.length) % this.centerline.length];
    
    const dirOut = Math.atan2(nextPt.y - pt.y, nextPt.x - pt.x);
    const dirIn = Math.atan2(pt.y - prevPt.y, pt.x - prevPt.x);
    const bisector = (dirOut + dirIn) / 2 + Math.PI / 2;
    
    this.shortcut = {
      centerX: pt.x + Math.cos(bisector) * (TRACK_WIDTH * 0.6),
      centerY: pt.y + Math.sin(bisector) * (TRACK_WIDTH * 0.6),
      radius: SHORTCUT_WIDTH / 2,
      entryAngle: dirIn,
      exitAngle: dirOut,
      isDirt: true
    };
  }

  findSharpestTurn() {
    let maxTurn = 0;
    let idx = 0;
    for (let i = 0; i < this.centerline.length; i++) {
      const prev = this.centerline[(i - 1 + this.centerline.length) % this.centerline.length];
      const curr = this.centerline[i];
      const next = this.centerline[(i + 1) % this.centerline.length];
      
      const a1 = Math.atan2(curr.y - prev.y, curr.x - prev.x);
      const a2 = Math.atan2(next.y - curr.y, next.x - curr.x);
      let diff = Math.abs(a2 - a1);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      
      if (diff > maxTurn) {
        maxTurn = diff;
        idx = i;
      }
    }
    return idx;
  }

  setFinishLine() {
    const pt = this.centerline[0];
    const nextPt = this.centerline[1];
    this.finishLine = {
      x: pt.x,
      y: pt.y,
      angle: Math.atan2(nextPt.y - pt.y, nextPt.x - pt.x)
    };
  }

  getRacingLine(progress) {
    const len = this.centerline.length;
    const idx = progress * (len - 1);
    const i = Math.floor(idx);
    const t = idx - i;
    const a = this.centerline[i];
    const b = this.centerline[(i + 1) % len];
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      angle: Math.atan2(b.y - a.y, b.x - a.x)
    };
  }

  isOnTrack(x, y) {
    const pt = this.getClosestPoint(x, y);
    const dist = Math.hypot(x - pt.x, y - pt.y);
    return dist < TRACK_WIDTH / 2;
  }

  isOnShortcut(x, y) {
    if (!this.shortcut) return false;
    const dist = Math.hypot(x - this.shortcut.centerX, y - this.shortcut.centerY);
    return dist < this.shortcut.radius;
  }

  getClosestPoint(x, y) {
    let minDist = Infinity;
    let closest = this.centerline[0];
    for (const pt of this.centerline) {
      const d = Math.hypot(x - pt.x, y - pt.y);
      if (d < minDist) {
        minDist = d;
        closest = pt;
      }
    }
    return closest;
  }

  getProgress(x, y) {
    let minDist = Infinity;
    let bestIdx = 0;
    for (let i = 0; i < this.centerline.length; i++) {
      const pt = this.centerline[i];
      const d = Math.hypot(x - pt.x, y - pt.y);
      if (d < minDist) {
        minDist = d;
        bestIdx = i;
      }
    }
    return bestIdx / (this.centerline.length - 1);
  }

  checkItemBoxCollision(kart) {
    for (const box of this.itemBoxes) {
      if (box.active) {
        const dx = kart.x - box.x;
        const dy = kart.y - box.y;
        if (dx * dx + dy * dy < 900) {
          box.active = false;
          box.respawnTimer = 10000 + this.rng.nextFloat(0, 5000);
          return true;
        }
      }
    }
    return false;
  }

  updateItemBoxes(dt) {
    for (const box of this.itemBoxes) {
      if (!box.active) {
        box.respawnTimer -= dt;
        if (box.respawnTimer <= 0) {
          box.active = true;
        }
      }
    }
  }

  render(ctx, camera) {
    ctx.save();
    ctx.translate(-camera.x, -camera.y);

    // Grass background
    ctx.fillStyle = '#225528';
    ctx.fillRect(-2000, -2000, 6000, 6000);

    // Kerbs (under track edge)
    ctx.lineWidth = 14;
    ctx.setLineDash([20, 20]);
    ctx.strokeStyle = '#cc3333';
    ctx.beginPath();
    ctx.moveTo(this.outerEdge[0].x, this.outerEdge[0].y);
    for (let i = 1; i < this.outerEdge.length; i++) {
      ctx.lineTo(this.outerEdge[i].x, this.outerEdge[i].y);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(this.innerEdge[0].x, this.innerEdge[0].y);
    for (let i = 1; i < this.innerEdge.length; i++) {
      ctx.lineTo(this.innerEdge[i].x, this.innerEdge[i].y);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.lineDashOffset = 20;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(this.outerEdge[0].x, this.outerEdge[0].y);
    for (let i = 1; i < this.outerEdge.length; i++) {
      ctx.lineTo(this.outerEdge[i].x, this.outerEdge[i].y);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.setLineDash([]);

    // Asphalt track surface
    ctx.fillStyle = '#3a3f4a';
    ctx.beginPath();
    ctx.moveTo(this.outerEdge[0].x, this.outerEdge[0].y);
    for (let i = 1; i < this.outerEdge.length; i++) {
      ctx.lineTo(this.outerEdge[i].x, this.outerEdge[i].y);
    }
    ctx.closePath();
    ctx.moveTo(this.innerEdge[0].x, this.innerEdge[0].y);
    for (let i = 1; i < this.innerEdge.length; i++) {
      ctx.lineTo(this.innerEdge[i].x, this.innerEdge[i].y);
    }
    ctx.closePath();
    ctx.fill('evenodd');

    // Dashed yellow centerline
    ctx.strokeStyle = '#ffcc00';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 16]);
    ctx.beginPath();
    ctx.moveTo(this.centerline[0].x, this.centerline[0].y);
    for (let i = 1; i < this.centerline.length; i++) {
      ctx.lineTo(this.centerline[i].x, this.centerline[i].y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    // White edge lines
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(this.innerEdge[0].x, this.innerEdge[0].y);
    for (let i = 1; i < this.innerEdge.length; i++) {
      ctx.lineTo(this.innerEdge[i].x, this.innerEdge[i].y);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(this.outerEdge[0].x, this.outerEdge[0].y);
    for (let i = 1; i < this.outerEdge.length; i++) {
      ctx.lineTo(this.outerEdge[i].x, this.outerEdge[i].y);
    }
    ctx.closePath();
    ctx.stroke();

    if (this.shortcut) {
      ctx.fillStyle = '#8b6914';
      ctx.beginPath();
      ctx.arc(this.shortcut.centerX, this.shortcut.centerY, this.shortcut.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#daa520';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    for (const box of this.itemBoxes) {
      if (box.active) {
        const time = Date.now() / 500;
        const bob = Math.sin(time + box.index) * 4;
        ctx.save();
        ctx.translate(box.x, box.y + bob);
        ctx.rotate(time * 2);
        ctx.fillStyle = 'rgba(255, 170, 0, 0.2)';
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffaa00';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = '#ffaa00';
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', 0, 2);
        ctx.restore();
      }
    }

    // Checkered finish line
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.setLineDash([10, 10]);
    const fl = this.finishLine;
    const perp = fl.angle + Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(fl.x - Math.cos(perp) * TRACK_WIDTH / 2, fl.y - Math.sin(perp) * TRACK_WIDTH / 2);
    ctx.lineTo(fl.x + Math.cos(perp) * TRACK_WIDTH / 2, fl.y + Math.sin(perp) * TRACK_WIDTH / 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.restore();
  }

  renderMinimap(ctx, karts, playerIndex) {
    const padding = 10;
    const w = ctx.canvas.width - padding * 2;
    const h = ctx.canvas.height - padding * 2;
    
    const allX = this.centerline.map(p => p.x);
    const allY = this.centerline.map(p => p.y);
    const minX = Math.min(...allX) - 60, maxX = Math.max(...allX) + 60;
    const minY = Math.min(...allY) - 60, maxY = Math.max(...allY) + 60;
    const scale = Math.min(w / (maxX - minX), h / (maxY - minY));
    const offsetX = (ctx.canvas.width - (maxX - minX) * scale) / 2 - minX * scale;
    const offsetY = (ctx.canvas.height - (maxY - minY) * scale) / 2 - minY * scale;

    ctx.fillStyle = '#1e391e';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    ctx.fillStyle = '#3a3f4a';
    ctx.beginPath();
    ctx.moveTo((this.outerEdge[0].x * scale + offsetX), (this.outerEdge[0].y * scale + offsetY));
    for (let i = 1; i < this.outerEdge.length; i++) {
      ctx.lineTo(this.outerEdge[i].x * scale + offsetX, this.outerEdge[i].y * scale + offsetY);
    }
    ctx.closePath();
    ctx.moveTo((this.innerEdge[0].x * scale + offsetX), (this.innerEdge[0].y * scale + offsetY));
    for (let i = 1; i < this.innerEdge.length; i++) {
      ctx.lineTo(this.innerEdge[i].x * scale + offsetX, this.innerEdge[i].y * scale + offsetY);
    }
    ctx.closePath();
    ctx.fill('evenodd');

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo((this.outerEdge[0].x * scale + offsetX), (this.outerEdge[0].y * scale + offsetY));
    for (let i = 1; i < this.outerEdge.length; i++) {
      ctx.lineTo(this.outerEdge[i].x * scale + offsetX, this.outerEdge[i].y * scale + offsetY);
    }
    ctx.closePath();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo((this.innerEdge[0].x * scale + offsetX), (this.innerEdge[0].y * scale + offsetY));
    for (let i = 1; i < this.innerEdge.length; i++) {
      ctx.lineTo(this.innerEdge[i].x * scale + offsetX, this.innerEdge[i].y * scale + offsetY);
    }
    ctx.closePath();
    ctx.stroke();

    if (this.shortcut) {
      ctx.fillStyle = '#8b6914';
      ctx.beginPath();
      ctx.arc(this.shortcut.centerX * scale + offsetX, this.shortcut.centerY * scale + offsetY, this.shortcut.radius * scale, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const box of this.itemBoxes) {
      if (box.active) {
        ctx.fillStyle = '#ffaa00';
        ctx.beginPath();
        ctx.arc(box.x * scale + offsetX, box.y * scale + offsetY, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let i = 0; i < karts.length; i++) {
      const kart = karts[i];
      const x = kart.x * scale + offsetX;
      const y = kart.y * scale + offsetY;
      ctx.fillStyle = i === playerIndex ? '#ffaa00' : kart.color;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
      if (i === playerIndex) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    ctx.strokeStyle = '#ffaa00';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }
}

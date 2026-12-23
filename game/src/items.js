import { SeededRNG } from './rng.js';

export const ITEM_TYPES = ['boost', 'shield', 'slick', 'homing'];
export const ITEM_NAMES = {
  boost: 'BOOST',
  shield: 'SHIELD',
  slick: 'SLICK',
  homing: 'SPARK'
};
export const ITEM_COLORS = {
  boost: '#ffaa00',
  shield: '#00c8ff',
  slick: '#8b6914',
  homing: '#ff33aa'
};
export const ITEM_ICONS = {
  boost: '⚡',
  shield: '🛡',
  slick: '💧',
  homing: '✨'
};

export class ItemManager {
  constructor(rngSeed = 1) {
    this.rng = new SeededRNG(rngSeed);
  }

  getItemForPosition(position, totalKarts = 8) {
    const posRatio = position / totalKarts;
    const roll = this.rng.next();
    
    if (posRatio > 0.75) {
      if (roll < 0.45) return 'boost';
      if (roll < 0.7) return 'homing';
      if (roll < 0.85) return 'shield';
      return 'slick';
    } else if (posRatio > 0.5) {
      if (roll < 0.35) return 'boost';
      if (roll < 0.55) return 'shield';
      if (roll < 0.75) return 'homing';
      return 'slick';
    } else if (posRatio > 0.25) {
      if (roll < 0.4) return 'boost';
      if (roll < 0.65) return 'shield';
      if (roll < 0.8) return 'slick';
      return 'homing';
    } else {
      if (roll < 0.5) return 'boost';
      if (roll < 0.7) return 'shield';
      if (roll < 0.85) return 'slick';
      return 'homing';
    }
  }

  getRandomItem() {
    return this.rng.choice(ITEM_TYPES);
  }
}

export function createItemBox(x, y, index, rng) {
  return {
    x, y, index,
    active: true,
    respawnTimer: 0,
    bobOffset: rng.nextFloat(0, Math.PI * 2),
    rotation: 0
  };
}

import type { CurseId } from './types';

export const CURSES: CurseId[] = ['bloodEmber', 'closingMist', 'heavyStep', 'hungryFlame'];
export const CURSE_CHANCE = 0.15;
export const MAX_CURSES = 2;

export const CURSE_VALUES = {
  bloodEmber: { damage: 1.6, enemySpeed: 1.2 },
  closingMist: { xp: 1.4, area: 0.85 },
  heavyStep: { maxHp: 40, speed: 0.85 },
  hungryFlame: { cooldown: 0.75, drain: 0.5 },
} as const;

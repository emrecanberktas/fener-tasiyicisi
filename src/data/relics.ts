import type { RelicId } from './types';

export const RELICS: Record<RelicId, { unlockAccountLevel: number }> = {
  narrowWick: { unlockAccountLevel: 1 },
  emberOath: { unlockAccountLevel: 1 },
  burningHand: { unlockAccountLevel: 1 },
  mistCompass: { unlockAccountLevel: 1 },
  heavyLantern: { unlockAccountLevel: 1 },
  glassShield: { unlockAccountLevel: 1 },
  amberHeart: { unlockAccountLevel: 1 },
  ashVeil: { unlockAccountLevel: 1 },
  coldLight: { unlockAccountLevel: 3 },
  fireBond: { unlockAccountLevel: 4 },
  stormCore: { unlockAccountLevel: 5 },
  loneLight: { unlockAccountLevel: 6 },
  lastBreath: { unlockAccountLevel: 7 },
  spiritHunter: { unlockAccountLevel: 8 },
  sparkCycle: { unlockAccountLevel: 9 },
  deepWick: { unlockAccountLevel: 10 },
};

/** Kalıntı etkilerinin sayıları (spec §7.3). */
export const RELIC_VALUES = {
  narrowWick: { radius: 0.6, damage: 2 },
  burningHand: { radius: 40, damage: 20 },
  mistCompass: { xp: 2, pickup: 0.5 },
  heavyLantern: { area: 1.3, speed: 0.8 },
  glassShield: { maxHp: 0.7, cooldownSec: 10 },
  coldLight: { dazzle: 2, burn: 0.5 },
  ashVeil: { kor: 1.5, enemySpeed: 1.2 },
  loneLight: { maxActives: 2, damage: 1.8 },
  amberHeart: { heal: 0.25 },
  spiritHunter: { elite: 2, boss: 1.25, other: 0.9 },
  sparkCycle: { chance: 0.1, radius: 60, damage: 25 },
  stormCore: { jumps: 2 },
} as const;

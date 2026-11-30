import type { Element, SkillId } from './types';

/** Yalnızca aktif yeteneklerin türü vardır. */
export const SKILL_ELEMENT: Partial<Record<SkillId, Element>> = {
  lightRing: 'light', lightSpear: 'light', flare: 'light',
  sparkRain: 'fire', orbitFlames: 'fire',
  chainLightning: 'storm',
};

export const STATUS = {
  burn: { dps: 4, durationSec: 3 },
  dazzle: { slow: 0.4, durationSec: 1.5 },
} as const;

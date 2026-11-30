import type { EvolutionId, SkillId } from './types';

/** Çarpan: parametre × değer; ekleme: parametre + değer. */
export interface EvolutionDef {
  active: SkillId;
  passive: SkillId;
  mult?: Record<string, number>;
  add?: Record<string, number>;
}

export const EVOLUTIONS: Record<EvolutionId, EvolutionDef> = {
  sunCircle: { active: 'lightRing', passive: 'wideLight', mult: { radius: 1.3 } },
  emberStorm: { active: 'sparkRain', passive: 'amber', mult: { count: 2 } },
  stormPath: { active: 'chainLightning', passive: 'lightStep', mult: { jumps: 99, cooldown: 0.6 } },
  eternalHearth: { active: 'orbitFlames', passive: 'wick', add: { count: 2 } },
  prismSpear: { active: 'lightSpear', passive: 'attraction', add: { split: 3 } },
  supernova: { active: 'flare', passive: 'intenseFlame', mult: { radius: 1.5, damage: 2 } },
};

export const evolutionOf = (skill: SkillId): EvolutionId | undefined =>
  (Object.entries(EVOLUTIONS) as [EvolutionId, EvolutionDef][]).find(([, d]) => d.active === skill)?.[0];

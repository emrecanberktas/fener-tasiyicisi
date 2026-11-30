import type { EvolutionId, SkillId } from './types';

/** Evrimin bir koşulu: bu yetenek en az bu seviyede olmalı. */
export interface EvolutionRequirement {
  skill: SkillId;
  minLevel: number;
}

/**
 * Evrim kuralı: hangi 2 yetenek + hangi seviye → hangi evrim.
 * `active` evrimleşen yetenek, `passive` onu tetikleyen eş; `requires` eşikleri veride tutar.
 * Çarpan: parametre × değer; ekleme: parametre + değer.
 */
export interface EvolutionRule {
  active: SkillId;
  passive: SkillId;
  requires: readonly [EvolutionRequirement, EvolutionRequirement];
  mult?: Record<string, number>;
  add?: Record<string, number>;
}

/** Geriye uyum için eski ad. */
export type EvolutionDef = EvolutionRule;

const rule = (active: SkillId, passive: SkillId, fx: Pick<EvolutionRule, 'mult' | 'add'>): EvolutionRule => ({
  active, passive, requires: [{ skill: active, minLevel: 5 }, { skill: passive, minLevel: 1 }], ...fx,
});

export const EVOLUTIONS: Record<EvolutionId, EvolutionRule> = {
  sunCircle: rule('lightRing', 'wideLight', { mult: { radius: 1.3 } }),
  emberStorm: rule('sparkRain', 'amber', { mult: { count: 2 } }),
  stormPath: rule('chainLightning', 'lightStep', { mult: { jumps: 99, cooldown: 0.6 } }),
  eternalHearth: rule('orbitFlames', 'wick', { add: { count: 2 } }),
  prismSpear: rule('lightSpear', 'attraction', { add: { split: 3 } }),
  supernova: rule('flare', 'intenseFlame', { mult: { radius: 1.5, damage: 2 } }),
};

export const evolutionOf = (skill: SkillId): EvolutionId | undefined =>
  (Object.entries(EVOLUTIONS) as [EvolutionId, EvolutionRule][]).find(([, d]) => d.active === skill)?.[0];

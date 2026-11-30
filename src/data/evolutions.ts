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
  /** Birleşmede eş yetenek tüketilir: turdan çıkar, yuvası boşalır. */
  consumes?: SkillId;
  mult?: Record<string, number>;
  add?: Record<string, number>;
}

/** Geriye uyum için eski ad. */
export type EvolutionDef = EvolutionRule;

const rule = (active: SkillId, passive: SkillId, fx: Pick<EvolutionRule, 'mult' | 'add'>): EvolutionRule => ({
  active, passive, requires: [{ skill: active, minLevel: 5 }, { skill: passive, minLevel: 1 }], ...fx,
});

/** Birleşme: iki aktif yetenek seviye 5'te birleşir, eş tüketilir. */
const fusion = (active: SkillId, partner: SkillId, fx: Pick<EvolutionRule, 'mult' | 'add'>): EvolutionRule => ({
  active, passive: partner, consumes: partner, requires: [{ skill: active, minLevel: 5 }, { skill: partner, minLevel: 5 }], ...fx,
});

export const EVOLUTIONS: Record<EvolutionId, EvolutionRule> = {
  sunCircle: rule('lightRing', 'wideLight', { mult: { radius: 1.3 } }),
  emberStorm: rule('sparkRain', 'amber', { mult: { count: 2 } }),
  stormPath: rule('chainLightning', 'lightStep', { mult: { jumps: 99, cooldown: 0.6 } }),
  eternalHearth: rule('orbitFlames', 'wick', { add: { count: 2 } }),
  prismSpear: rule('lightSpear', 'attraction', { add: { split: 3 } }),
  supernova: rule('flare', 'intenseFlame', { mult: { radius: 1.5, damage: 2 } }),
  thunderSpear: fusion('lightSpear', 'chainLightning', { add: { chainJumps: 3 } }),
  meteor: fusion('sparkRain', 'flare', { mult: { radius: 1.5, damage: 1.5 } }),
  flameHalo: fusion('lightRing', 'orbitFlames', {}),
};

export const evolutionOf = (skill: SkillId): EvolutionId | undefined =>
  (Object.entries(EVOLUTIONS) as [EvolutionId, EvolutionRule][]).find(([, d]) => d.active === skill && !d.consumes)?.[0];

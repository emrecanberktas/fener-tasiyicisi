import { eligibleEvolutions, evolvedParam } from '../../../src/core/run/evolutions';
import { applyLevelUpChoice, createRunState, rollLevelUpChoices, type RunState } from '../../../src/core/run/runState';
import { createRng } from '../../../src/core/rng';
import { SKILLS } from '../../../src/data/skills';
import type { PlayerStats, SkillId } from '../../../src/data/types';

const stats: PlayerStats = { maxHp: 100, regen: 0, damageMult: 1, areaMult: 1, moveSpeedMult: 1, xpGainMult: 1, pickupRangeMult: 1, rules: [] };
const ALL = Object.keys(SKILLS) as SkillId[];
const st = (skills: RunState['skills'], evolved: SkillId[] = []): RunState => ({ ...createRunState(1, 0, stats, ALL), skills, evolved, pendingLevelUps: 1 });

test('seviye 5 aktif + eşleşen pasif evrime uygun', () => {
  expect(eligibleEvolutions(st({ lightRing: 5, wideLight: 1 }))).toEqual([{ skillId: 'lightRing', evolution: 'sunCircle' }]);
});
test('seviye 4 ya da pasif yoksa evrim yok', () => {
  expect(eligibleEvolutions(st({ lightRing: 4, wideLight: 1 }))).toEqual([]);
  expect(eligibleEvolutions(st({ lightRing: 5 }))).toEqual([]);
  expect(eligibleEvolutions(st({ lightRing: 5, wideLight: 2 }, ['lightRing']))).toEqual([]);
});
test('evrim kartı garanti ve normal kartlara ek gelir', () => {
  const ch = rollLevelUpChoices(st({ lightRing: 5, wideLight: 1 }), createRng(1), ALL, 3);
  expect(ch[0]).toEqual({ type: 'evolve', skillId: 'lightRing', evolution: 'sunCircle' });
  expect(ch).toHaveLength(4);
  expect(ch.slice(1).every(c => c.type === 'skill')).toBe(true);
});
test('evrim seçilince evolved e girer, yetenek bir daha önerilmez', () => {
  const s = st({ lightRing: 5, wideLight: 1 });
  const after = applyLevelUpChoice(s, { type: 'evolve', skillId: 'lightRing', evolution: 'sunCircle' }, stats).state;
  expect(after.evolved).toEqual(['lightRing']);
  expect(after.skills.lightRing).toBe(5);
  for (let seed = 0; seed < 20; seed++) {
    const ch = rollLevelUpChoices({ ...after, pendingLevelUps: 1 }, createRng(seed), ALL, 3);
    expect(ch.some(c => c.type !== 'fallback' && 'skillId' in c && c.skillId === 'lightRing')).toBe(false);
  }
});
test('evrimleşmiş parametreler', () => {
  expect(evolvedParam('lightRing', 'radius', 5, ['sunCircle'])).toBeCloseTo((70 + 8 * 4) * 1.3);
  expect(evolvedParam('lightRing', 'radius', 3, [])).toBe(70 + 8 * 2);
  expect(evolvedParam('orbitFlames', 'count', 5, ['eternalHearth'])).toBe(2 + 4 + 2);
  expect(evolvedParam('lightSpear', 'split', 5, ['prismSpear'])).toBe(3);
  expect(evolvedParam('lightSpear', 'split', 5, [])).toBe(0);
  expect(evolvedParam('flare', 'damage', 5, ['supernova'])).toBe((40 + 12 * 4) * 2);
});

import { EVOLUTIONS, type EvolutionRule } from '../../../src/data/evolutions';
test('her tekli evrim kuralı 2 yetenek + seviye eşiklerini veride taşır', () => {
  for (const r of Object.values(EVOLUTIONS).filter(e => !e.consumes)) {
    expect(r.requires).toHaveLength(2);
    expect(r.requires[0]).toEqual({ skill: r.active, minLevel: 5 });
    expect(r.requires[1]).toEqual({ skill: r.passive, minLevel: 1 });
  }
});
test('uygunluk tablodaki seviye eşiklerine göre hesaplanır', () => {
  const custom: Partial<Record<keyof typeof EVOLUTIONS, EvolutionRule>> = {
    sunCircle: { ...EVOLUTIONS.sunCircle, requires: [{ skill: 'lightRing', minLevel: 3 }, { skill: 'wideLight', minLevel: 2 }] },
  };
  expect(eligibleEvolutions(st({ lightRing: 3, wideLight: 1 }), custom)).toEqual([]);
  expect(eligibleEvolutions(st({ lightRing: 3, wideLight: 2 }), custom)).toEqual([{ skillId: 'lightRing', evolution: 'sunCircle' }]);
});

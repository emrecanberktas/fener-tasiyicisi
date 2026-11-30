import { eligibleEvolutions, evolvedParam } from '../../../src/core/run/evolutions';
import { applyLevelUpChoice, createRunState, isRunState, normalizeRunState, rollLevelUpChoices, type RunState } from '../../../src/core/run/runState';
import { resolveHit, type CombatCtx } from '../../../src/core/run/combat';
import { computeRunStats, damageMultiplier } from '../../../src/core/run/modifiers';
import { createRng } from '../../../src/core/rng';
import { EVOLUTIONS } from '../../../src/data/evolutions';
import { SKILLS, skillParam } from '../../../src/data/skills';
import { theme } from '../../../src/theme';
import type { EvolutionId, PlayerStats, SkillId } from '../../../src/data/types';

const stats: PlayerStats = { maxHp: 100, regen: 0, damageMult: 1, areaMult: 1, moveSpeedMult: 1, xpGainMult: 1, pickupRangeMult: 1, rules: [] };
const ALL = Object.keys(SKILLS) as SkillId[];
const st = (skills: RunState['skills'], o: Partial<RunState> = {}): RunState => ({ ...createRunState(1, 0, stats, ALL), skills, pendingLevelUps: 1, ...o });
const T = { burning: false, dazzled: false, elite: false, boss: false };
const ctx = (evolutions: EvolutionId[]): CombatCtx => ({ stats: computeRunStats(stats, { skills: {}, relics: [], curses: [] }), relics: [], evolutions });

test('3 birleşme: iki aktif yetenek, ikisi de seviye 5, eş tüketilir', () => {
  for (const id of ['thunderSpear', 'meteor', 'flameHalo'] as const) {
    const r = EVOLUTIONS[id];
    expect(SKILLS[r.active].kind).toBe('active');
    expect(SKILLS[r.passive].kind).toBe('active');
    expect(r.requires).toEqual([{ skill: r.active, minLevel: 5 }, { skill: r.passive, minLevel: 5 }]);
    expect(r.consumes).toBe(r.passive);
    expect(theme.evolutions[id].name).toBeTruthy();
  }
  expect(EVOLUTIONS.thunderSpear).toMatchObject({ active: 'lightSpear', passive: 'chainLightning' });
  expect(EVOLUTIONS.meteor).toMatchObject({ active: 'sparkRain', passive: 'flare' });
  expect(EVOLUTIONS.flameHalo).toMatchObject({ active: 'lightRing', passive: 'orbitFlames' });
});
test('iki aktif seviye 5 olunca birleşme uygun; biri 4 ise değil', () => {
  expect(eligibleEvolutions(st({ lightSpear: 5, chainLightning: 5 }))).toEqual([{ skillId: 'lightSpear', evolution: 'thunderSpear' }]);
  expect(eligibleEvolutions(st({ lightSpear: 5, chainLightning: 4 }))).toEqual([]);
});
test('tekli evrim ve birleşme aynı anda önerilir; biri seçilince diğeri kapanır', () => {
  const s = st({ lightSpear: 5, chainLightning: 5, attraction: 1 });
  expect(eligibleEvolutions(s).map(e => e.evolution).sort()).toEqual(['prismSpear', 'thunderSpear']);
  const after = applyLevelUpChoice(s, { type: 'evolve', skillId: 'lightSpear', evolution: 'prismSpear' }, stats).state;
  expect(eligibleEvolutions(after)).toEqual([]);
});
test('eşi evrimleşmişse birleşme önerilmez', () => {
  expect(eligibleEvolutions(st({ lightSpear: 5, chainLightning: 5 }, { evolved: ['chainLightning'], evolutions: ['stormPath'] }))).toEqual([]);
});
test('birleşme seçilince eş yetenek turdan çıkar, yuva boşalır', () => {
  const s = st({ lightSpear: 5, chainLightning: 5, lightRing: 1, sparkRain: 1 });
  const after = applyLevelUpChoice(s, { type: 'evolve', skillId: 'lightSpear', evolution: 'thunderSpear' }, stats).state;
  expect(after.skills.chainLightning).toBeUndefined();
  expect(after.evolved).toEqual(['lightSpear']);
  expect(after.evolutions).toEqual(['thunderSpear']);
  const ch = rollLevelUpChoices({ ...after, pendingLevelUps: 1 }, createRng(1), ALL, 4);
  expect(ch.some(c => c.type === 'skill' && c.skillId === 'chainLightning')).toBe(false);
});
test('evrim parametreleri seçilen evrime göre', () => {
  expect(evolvedParam('lightSpear', 'split', 5, ['prismSpear'])).toBe(3);
  expect(evolvedParam('lightSpear', 'split', 5, ['thunderSpear'])).toBe(0);
  expect(evolvedParam('lightSpear', 'chainJumps', 5, ['thunderSpear'])).toBe(3);
  expect(evolvedParam('sparkRain', 'radius', 5, ['meteor'])).toBeCloseTo(skillParam('sparkRain', 'radius', 5) * 1.5);
  expect(evolvedParam('sparkRain', 'damage', 3, [])).toBe(skillParam('sparkRain', 'damage', 3));
});
test('Göktaşı kamaştırır, Alev Halesi yakar ve yanana üç kat vurur', () => {
  const meteor = resolveHit(ctx(['meteor']), { source: 'sparkRain', baseDamage: 10, targetId: 1, target: T });
  expect(meteor.some(e => e.type === 'status' && e.status === 'dazzle')).toBe(true);
  const halo = resolveHit(ctx(['flameHalo']), { source: 'lightRing', baseDamage: 1, targetId: 1, target: T });
  expect(halo.some(e => e.type === 'status' && e.status === 'burn')).toBe(true);
  const rs = computeRunStats(stats, { skills: {}, relics: [], curses: [] });
  expect(damageMultiplier(rs, [], 'lightRing', { ...T, burning: true }, ['flameHalo'])).toBe(3);
  expect(damageMultiplier(rs, [], 'lightRing', { ...T, burning: true }, [])).toBe(1.5);
});
test('eski turdaki evolved listesi evrim kimliklerine çevrilir', () => {
  const legacy: Record<string, unknown> = JSON.parse(JSON.stringify(st({ lightRing: 5 }, { evolved: ['lightRing', 'flare'] })));
  delete legacy.evolutions;
  expect(isRunState(legacy)).toBe(true);
  expect(normalizeRunState(legacy as unknown as RunState).evolutions).toEqual(['sunCircle', 'supernova']);
});

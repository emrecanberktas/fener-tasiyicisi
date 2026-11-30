import { absorbHit, addRelic, onLevelUpHeal, relicPool, rollRelicChoices } from '../../../src/core/run/relics';
import { computeRunStats } from '../../../src/core/run/modifiers';
import { createRunState, rollLevelUpChoices, type RunState } from '../../../src/core/run/runState';
import { createRng } from '../../../src/core/rng';
import { SKILLS } from '../../../src/data/skills';
import type { PlayerStats, RelicId, SkillId } from '../../../src/data/types';

const stats: PlayerStats = { maxHp: 100, regen: 0, damageMult: 1, areaMult: 1, moveSpeedMult: 1, xpGainMult: 1, pickupRangeMult: 1, rules: [] };
const ALL = Object.keys(SKILLS) as SkillId[];
const base: RunState = createRunState(1, 0, stats, ALL);

test('havuz hesap seviyesine göre açılır', () => {
  expect(relicPool(1)).toHaveLength(8);
  expect(relicPool(10)).toHaveLength(16);
  expect(relicPool(3)).toContain('coldLight');
  expect(relicPool(2)).not.toContain('coldLight');
});
test('seçimde sahip olunanlar yok, en fazla 3', () => {
  for (let seed = 0; seed < 30; seed++) {
    const ch = rollRelicChoices({ ...base, relics: ['narrowWick'] }, createRng(seed), 1);
    expect(ch).toHaveLength(3);
    expect(ch).not.toContain('narrowWick');
    expect(new Set(ch).size).toBe(3);
  }
});
test('2 den fazla aktif varsa Yalnız Işık önerilmez', () => {
  const s = { ...base, skills: { lightRing: 1, sparkRain: 1, orbitFlames: 1 } };
  for (let seed = 0; seed < 50; seed++) expect(rollRelicChoices(s, createRng(seed), 10)).not.toContain('loneLight');
});
test('tüm havuz alınmışsa boş liste', () => {
  expect(rollRelicChoices({ ...base, relics: relicPool(1) }, createRng(1), 1)).toEqual([]);
});
test('yer varsa ekler; doluysa replace ile değiştirir, yoksa fırlatır', () => {
  const four: RelicId[] = ['narrowWick', 'emberOath', 'burningHand', 'mistCompass'];
  expect(addRelic(base, 'ashVeil').relics).toEqual(['ashVeil']);
  const full = { ...base, relics: four };
  expect(addRelic(full, 'ashVeil', 'emberOath').relics).toEqual(['narrowWick', 'ashVeil', 'burningHand', 'mistCompass']);
  expect(() => addRelic(full, 'ashVeil')).toThrow();
  expect(addRelic(full, 'ashVeil', 'emberOath').relics).toHaveLength(4);
});
test('Yalnız Işık sonrası yeni aktif kartı yok ama sahip olunan aktif yükselir', () => {
  const s: RunState = { ...base, skills: { lightRing: 2, sparkRain: 1 }, relics: ['loneLight'], pendingLevelUps: 1 };
  const rs = computeRunStats(stats, s);
  for (let seed = 0; seed < 40; seed++) {
    const ch = rollLevelUpChoices(s, createRng(seed), ALL, rs.choiceCount, rs.maxActives);
    for (const c of ch) if (c.type === 'skill' && SKILLS[c.skillId].kind === 'active') expect(['lightRing', 'sparkRain']).toContain(c.skillId);
  }
});
test('Cam Kalkan: ilk darbe 0, 5 sn sonra tam, 10 sn sonra yine 0', () => {
  let s: RunState = { ...base, relics: ['glassShield'] };
  let r = absorbHit(s, 0, 10); expect(r.damage).toBe(0); s = r.state;
  r = absorbHit(s, 5, 10); expect(r.damage).toBe(10); s = r.state;
  r = absorbHit(s, 10, 10); expect(r.damage).toBe(0);
});
test('Son Nefes ölümcül darbeden 1 canla kurtarır, bir kez', () => {
  let s: RunState = { ...base, hp: 5, relics: ['lastBreath'] };
  let r = absorbHit(s, 0, 20);
  expect(s.hp - r.damage).toBe(1); expect(r.state.lastBreathUsed).toBe(true);
  s = { ...r.state, hp: 5 };
  r = absorbHit(s, 1, 20);
  expect(r.damage).toBe(20);
});
test('Cam Kalkan hazırken ölümcül darbede önce kalkan, Son Nefes harcanmaz', () => {
  const s: RunState = { ...base, hp: 5, relics: ['glassShield', 'lastBreath'] };
  const r = absorbHit(s, 0, 50);
  expect(r.damage).toBe(0); expect(r.state.lastBreathUsed).toBe(false);
});
test('kalıntısız darbe olduğu gibi geçer', () => {
  expect(absorbHit(base, 0, 7).damage).toBe(7);
});
test('Kehribar Kalp seviye atlayınca %25 can', () => {
  const rs = computeRunStats(stats, { skills: {}, relics: ['amberHeart'], curses: [] });
  expect(onLevelUpHeal({ ...base, hp: 50, relics: ['amberHeart'] }, rs).hp).toBe(75);
  expect(onLevelUpHeal({ ...base, hp: 90, relics: ['amberHeart'] }, rs).hp).toBe(100);
  expect(onLevelUpHeal({ ...base, hp: 50 }, rs).hp).toBe(50);
});

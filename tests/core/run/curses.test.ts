import { maybeCurseChoice } from '../../../src/core/run/curses';
import { applyLevelUpChoice, createRunState, rollLevelUpChoices, type RunState } from '../../../src/core/run/runState';
import { createRng } from '../../../src/core/rng';
import type { PlayerStats, SkillId } from '../../../src/data/types';

const stats: PlayerStats = { maxHp: 100, regen: 0, damageMult: 1, areaMult: 1, moveSpeedMult: 1, xpGainMult: 1, pickupRangeMult: 1, rules: [] };
const unlocked: SkillId[] = ['lightRing', 'sparkRain', 'orbitFlames', 'wideLight', 'intenseFlame', 'lightStep'];
const base: RunState = { ...createRunState(1, 0, stats, unlocked), pendingLevelUps: 1 };

test('iki lanet varken lanet çıkmaz', () => {
  const r = createRng(3);
  for (let i = 0; i < 1000; i++) expect(maybeCurseChoice({ ...base, curses: ['bloodEmber', 'heavyStep'] }, r)).toBeNull();
});
test('lanetsizken yaklaşık %15', () => {
  const r = createRng(4); let n = 0;
  for (let i = 0; i < 1000; i++) if (maybeCurseChoice(base, r)) n++;
  expect(n).toBeGreaterThan(100); expect(n).toBeLessThan(200);
});
test('aynı lanet iki kez gelmez', () => {
  const r = createRng(5);
  for (let i = 0; i < 500; i++) {
    const c = maybeCurseChoice({ ...base, curses: ['bloodEmber'] }, r);
    if (c) expect(c).not.toBe('bloodEmber');
  }
});
test('lanet kartı normal kartın yerine geçer, sayı değişmez', () => {
  let seen = false;
  for (let seed = 0; seed < 200 && !seen; seed++) {
    const ch = rollLevelUpChoices(base, createRng(seed), unlocked, 3);
    expect(ch).toHaveLength(3);
    const curse = ch.find(c => c.type === 'curse');
    if (curse) { seen = true; expect(ch[2]).toEqual(curse); }
  }
  expect(seen).toBe(true);
});
test('lanet seçilince curses e eklenir', () => {
  expect(applyLevelUpChoice(base, { type: 'curse', curseId: 'hungryFlame' }, stats).state.curses).toEqual(['hungryFlame']);
});

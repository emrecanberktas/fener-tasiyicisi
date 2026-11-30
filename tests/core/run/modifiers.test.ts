import { computeRunStats, damageMultiplier, type TargetInfo } from '../../../src/core/run/modifiers';
import { runStats } from '../../../src/core/progression/stats';
import type { CurseId, PlayerStats, RelicId } from '../../../src/data/types';

const base: PlayerStats = { maxHp: 100, regen: 1, damageMult: 1, areaMult: 1, moveSpeedMult: 1, xpGainMult: 1, pickupRangeMult: 1, rules: [] };
const rs = (relics: RelicId[] = [], curses: CurseId[] = [], b: PlayerStats = base) => computeRunStats(b, { skills: {}, relics, curses });
const T = (o: Partial<TargetInfo> = {}): TargetInfo => ({ burning: false, dazzled: false, elite: false, boss: false, ...o });

test('kalıntısız lanetsiz: pasif istatistikleri ve nötr ek alanlar', () => {
  const s = computeRunStats(base, { skills: { intenseFlame: 2 }, relics: [], curses: [] });
  expect(s).toMatchObject({ ...runStats(base, { intenseFlame: 2 }), cooldownMult: 1, enemySpeedMult: 1, korMult: 1, hpDrainPerSec: 0, ringRadiusMult: 1, ringDamageMult: 1, regenDisabled: false, burnDpsMult: 1, dazzleDurationMult: 1, maxActives: 4, choiceCount: 3, rerollsDisabled: false });
});
test.each<[RelicId, Record<string, unknown>]>([
  ['narrowWick', { ringRadiusMult: 0.6, ringDamageMult: 2 }],
  ['emberOath', { regenDisabled: true }],
  ['mistCompass', { xpGainMult: 2, pickupRangeMult: 0.5 }],
  ['heavyLantern', { areaMult: 1.3, moveSpeedMult: 0.8 }],
  ['glassShield', { maxHp: 70 }],
  ['coldLight', { dazzleDurationMult: 2, burnDpsMult: 0.5 }],
  ['ashVeil', { korMult: 1.5, enemySpeedMult: 1.2 }],
  ['loneLight', { maxActives: 2 }],
  ['deepWick', { choiceCount: 4, rerollsDisabled: true }],
])('kalıntı %s', (id, expected) => {
  const s = rs([id]);
  for (const [k, v] of Object.entries(expected)) {
    if (typeof v === 'number') expect(s[k as keyof typeof s]).toBeCloseTo(v); else expect(s[k as keyof typeof s]).toBe(v);
  }
});
test.each<[CurseId, Record<string, number>]>([
  ['bloodEmber', { damageMult: 1.6, enemySpeedMult: 1.2 }],
  ['closingMist', { xpGainMult: 1.4, areaMult: 0.85 }],
  ['heavyStep', { maxHp: 140, moveSpeedMult: 0.85 }],
  ['hungryFlame', { cooldownMult: 0.75, hpDrainPerSec: 0.5 }],
])('lanet %s', (id, expected) => {
  const s = rs([], [id]);
  for (const [k, v] of Object.entries(expected)) expect(s[k as keyof typeof s]).toBeCloseTo(v);
});
test('ağaçtaki Dört Yol kuralı 4 seçenek verir', () => {
  expect(rs([], [], { ...base, rules: ['fourChoices'] }).choiceCount).toBe(4);
});
test('kalıntı ve lanet çarpanları birleşir', () => {
  expect(rs(['ashVeil'], ['bloodEmber']).enemySpeedMult).toBeCloseTo(1.44);
});
test('hasar çarpanı: temel etkileşimler', () => {
  expect(damageMultiplier(rs(), [], 'lightSpear', T({ dazzled: true }))).toBe(2);
  expect(damageMultiplier(rs(), [], 'lightSpear', T())).toBe(1);
  expect(damageMultiplier(rs(), [], 'lightRing', T({ burning: true }))).toBe(1.5);
  expect(damageMultiplier(rs(), [], 'sparkRain', T({ burning: true, dazzled: true }))).toBe(1);
});
test('hasar çarpanı: Yalnız Işık aktiflere, Ruh Avcısı hedefe göre', () => {
  expect(damageMultiplier(rs(), ['loneLight'], 'sparkRain', T())).toBeCloseTo(1.8);
  expect(damageMultiplier(rs(), ['loneLight'], 'burn', T())).toBe(1);
  expect(damageMultiplier(rs(), ['spiritHunter'], 'lightSpear', T({ elite: true, dazzled: true }))).toBe(4);
  expect(damageMultiplier(rs(), ['spiritHunter'], 'flare', T({ boss: true }))).toBeCloseTo(1.25);
  expect(damageMultiplier(rs(), ['spiritHunter'], 'flare', T())).toBeCloseTo(0.9);
});

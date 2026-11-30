import { burnTickDamage, chainBonusJumps, resolveHit, resolveKill, resolvePickup, type CombatCtx, type Effect } from '../../../src/core/run/combat';
import { computeRunStats, type TargetInfo } from '../../../src/core/run/modifiers';
import { createRng } from '../../../src/core/rng';
import type { EvolutionId, PlayerStats, RelicId, SkillId } from '../../../src/data/types';

const base: PlayerStats = { maxHp: 100, regen: 0, damageMult: 1, areaMult: 1, moveSpeedMult: 1, xpGainMult: 1, pickupRangeMult: 1, rules: [] };
const ctx = (relics: RelicId[] = [], evolutions: EvolutionId[] = [], b = base): CombatCtx => ({ stats: computeRunStats(b, { skills: {}, relics, curses: [] }), relics, evolutions });
const T = (o: Partial<TargetInfo> = {}): TargetInfo => ({ burning: false, dazzled: false, elite: false, boss: false, ...o });
const hit = (source: SkillId, baseDamage: number, target: Partial<TargetInfo> = {}) => ({ source, baseDamage, targetId: 7, target: T(target) });
const dmg = (fx: Effect[]) => fx.filter(e => e.type === 'damage').reduce((s, e) => s + (e as { amount: number }).amount, 0);
const statusOf = (fx: Effect[], st: string) => fx.find(e => e.type === 'status' && e.status === st) as { durationSec: number } | undefined;

test('hasar damageMult ve çarpanlarla hesaplanır', () => {
  expect(dmg(resolveHit(ctx([], [], { ...base, damageMult: 1.5 }), hit('sparkRain', 20)))).toBeCloseTo(30);
});
test('ateş isabeti yanık uygular, Işık Halkası kamaşma uygulamaz', () => {
  expect(statusOf(resolveHit(ctx(), hit('sparkRain', 20)), 'burn')?.durationSec).toBe(3);
  expect(statusOf(resolveHit(ctx(), hit('orbitFlames', 10)), 'burn')).toBeDefined();
  const ring = resolveHit(ctx(), hit('lightRing', 1));
  expect(ring.filter(e => e.type === 'status')).toEqual([]);
});
test('mızrak ve parlama kamaştırır', () => {
  expect(statusOf(resolveHit(ctx(), hit('lightSpear', 30)), 'dazzle')?.durationSec).toBe(1.5);
  expect(statusOf(resolveHit(ctx(), hit('flare', 40)), 'dazzle')?.durationSec).toBe(1.5);
});
test('kamaşmış hedefe mızrak iki kat', () => {
  expect(dmg(resolveHit(ctx(), hit('lightSpear', 30, { dazzled: true })))).toBe(60);
});
test('Soğuk Işık kamaşmayı 2 katına, Süpernova 3 sn yapar', () => {
  expect(statusOf(resolveHit(ctx(['coldLight']), hit('lightSpear', 30)), 'dazzle')?.durationSec).toBe(3);
  expect(statusOf(resolveHit(ctx([], ['supernova']), hit('flare', 40)), 'dazzle')?.durationSec).toBe(3);
});
test('Dönen Alevler kamaşmış hedefte yanığı 2 kat uzatır', () => {
  expect(statusOf(resolveHit(ctx(), hit('orbitFlames', 10, { dazzled: true })), 'burn')?.durationSec).toBe(6);
});
test('Güneş Çemberi yakar, Ebedi Ocak can verir', () => {
  expect(statusOf(resolveHit(ctx([], ['sunCircle']), hit('lightRing', 1)), 'burn')).toBeDefined();
  expect(resolveHit(ctx([], ['eternalHearth']), hit('orbitFlames', 10))).toContainEqual({ type: 'heal', amount: 0.5 });
});
test('Yanık El yanan düşman ölünce 40px 20 hasar patlama', () => {
  expect(resolveKill(ctx(['burningHand']), { x: 5, y: 6, source: 'lightRing', target: T({ burning: true }) }))
    .toContainEqual({ type: 'explode', x: 5, y: 6, radius: 40, damage: 20 });
});
test('yanmayan düşmanda Yanık El patlamaz, Ateş Bağı yaymaz', () => {
  expect(resolveKill(ctx(['burningHand', 'fireBond']), { x: 0, y: 0, source: 'lightRing', target: T() })).toEqual([]);
});
test('Ateş Bağı yanığı yayar, Kor Yemini can verir, Kor Fırtınası kıvılcım bırakır', () => {
  expect(resolveKill(ctx(['fireBond']), { x: 1, y: 2, source: 'burn', target: T({ burning: true }) })).toContainEqual({ type: 'spreadBurn', x: 1, y: 2 });
  expect(resolveKill(ctx(['emberOath']), { x: 0, y: 0, source: 'flare', target: T() })).toContainEqual({ type: 'heal', amount: 1 });
  expect(resolveKill(ctx([], ['emberStorm']), { x: 3, y: 4, source: 'sparkRain', target: T() })).toContainEqual({ type: 'sparks', x: 3, y: 4, count: 1 });
  expect(resolveKill(ctx([], ['emberStorm']), { x: 3, y: 4, source: 'flare', target: T() })).toEqual([]);
});
test('Kıvılcım Döngüsü tohumlu rng ile yaklaşık %10', () => {
  const r = createRng(5); let n = 0;
  for (let i = 0; i < 1000; i++) if (resolvePickup(ctx(['sparkCycle']), r, { x: 0, y: 0 }).length) n++;
  expect(n).toBeGreaterThan(60); expect(n).toBeLessThan(140);
  expect(resolvePickup(ctx(), createRng(1), { x: 0, y: 0 })).toEqual([]);
  const fx = (() => { const rr = createRng(5); for (;;) { const f = resolvePickup(ctx(['sparkCycle']), rr, { x: 1, y: 1 }); if (f.length) return f; } })();
  expect(fx).toEqual([{ type: 'explode', x: 1, y: 1, radius: 60, damage: 25, status: 'dazzle' }]);
});
test('yanık tiki ve zincir bonusu', () => {
  expect(burnTickDamage(ctx(), 0.5)).toBeCloseTo(2);
  expect(burnTickDamage(ctx(['coldLight']), 1)).toBeCloseTo(2);
  expect(chainBonusJumps(T({ burning: true }))).toBe(2);
  expect(chainBonusJumps(T())).toBe(0);
});

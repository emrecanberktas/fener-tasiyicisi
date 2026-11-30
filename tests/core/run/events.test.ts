import { dueEvent, expireElite, onEliteKilled, openEvent, resolveEvent, resolveRelicPick } from '../../../src/core/run/events';
import { createRunState, xpToNextLevel, type RunState } from '../../../src/core/run/runState';
import { createRng } from '../../../src/core/rng';
import type { PlayerStats, SkillId } from '../../../src/data/types';

const stats: PlayerStats = { maxHp: 100, regen: 0, damageMult: 1, areaMult: 1, moveSpeedMult: 1, xpGainMult: 1, pickupRangeMult: 1, rules: [] };
const base: RunState = createRunState(1, 0, stats, ['lightRing'] as SkillId[]);
const at = (t: number, o: Partial<RunState> = {}): RunState => ({ ...base, elapsedSec: t, ...o });

test('olay zamanları', () => {
  expect(dueEvent(at(149))).toBeNull();
  expect(dueEvent(at(150))).toBe(150);
  const opened = openEvent(at(150), 150);
  expect(opened.pendingEvent).toEqual({ kind: 'event' });
  expect(dueEvent({ ...opened, pendingEvent: null, elapsedSec: 151 })).toBeNull();
  expect(dueEvent({ ...opened, pendingEvent: null, elapsedSec: 330 })).toBe(330);
});
test('bekleyen seviye kartı ya da açık olay varken olay gelmez', () => {
  expect(dueEvent(at(150, { pendingLevelUps: 1 }))).toBeNull();
  expect(dueEvent(at(150, { pendingEvent: { kind: 'event' } }))).toBeNull();
});
test('sunak canın %30 unu alır, 1 in altına inmez, kalıntı seçimi açar', () => {
  const r = resolveEvent(at(150, { hp: 50, pendingEvent: { kind: 'event' } }), 'altar', createRng(1), 1);
  expect(r.state.hp).toBeCloseTo(35);
  expect(r.state.pendingEvent?.kind).toBe('relicPick');
  expect(r.spawnElite).toBeNull();
  expect(resolveEvent(at(150, { hp: 1 }), 'altar', createRng(1), 1).state.hp).toBe(1);
});
test('elit: doğar, 90 sn sonra kaybolur', () => {
  const r = resolveEvent(at(150, { pendingEvent: { kind: 'event' } }), 'elite', createRng(1), 1);
  expect(['mistGiant', 'shadowWolf']).toContain(r.spawnElite);
  expect(r.state.elite).toEqual({ type: r.spawnElite, hpRatio: 1, expiresAt: 240 });
  expect(r.state.pendingEvent).toBeNull();
  expect(expireElite({ ...r.state, elapsedSec: 239 }).elite).not.toBeNull();
  expect(expireElite({ ...r.state, elapsedSec: 240 }).elite).toBeNull();
});
test('elit ölünce kalıntı seçimi açılır', () => {
  const s = onEliteKilled(at(200, { elite: { type: 'mistGiant', hpRatio: 0, expiresAt: 240 } }), createRng(2), 1);
  expect(s.elite).toBeNull();
  expect(s.pendingEvent?.kind).toBe('relicPick');
});
test('geç: yarım seviyelik XP', () => {
  const r = resolveEvent(at(150, { pendingEvent: { kind: 'event' } }), 'pass', createRng(1), 1);
  expect(r.state.xp).toBeCloseTo(xpToNextLevel(1) * 0.5);
  expect(r.state.pendingEvent).toBeNull();
});
test('kalıntı seçimi çözülür, geçilebilir', () => {
  const s = at(150, { pendingEvent: { kind: 'relicPick', options: ['narrowWick', 'emberOath'] } });
  expect(resolveRelicPick(s, 'emberOath').relics).toEqual(['emberOath']);
  expect(resolveRelicPick(s, 'emberOath').pendingEvent).toBeNull();
  expect(resolveRelicPick(s, null).relics).toEqual([]);
});
test('bekleyen olay JSON gidiş-dönüşünde aynı', () => {
  const r = resolveEvent(at(150, { pendingEvent: { kind: 'event' } }), 'altar', createRng(3), 1);
  expect(JSON.parse(JSON.stringify(r.state)).pendingEvent).toEqual(r.state.pendingEvent);
});

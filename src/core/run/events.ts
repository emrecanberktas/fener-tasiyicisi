import { ELITE_TYPES, EVENTS } from '../../data/events';
import type { EnemyId, RelicId } from '../../data/types';
import type { Rng } from '../rng';
import { addRelic, rollRelicChoices } from './relics';
import { addRunXp, xpToNextLevel, type RunState } from './runState';

export type EventChoice = 'elite' | 'altar' | 'pass';

/** Zamanı gelmiş, görülmemiş olay saniyesi; seviye kartı ya da açık olay varken null. */
export function dueEvent(state: RunState): number | null {
  if (state.pendingLevelUps > 0 || state.pendingEvent) return null;
  const seen = state.eventsSeen ?? [];
  return EVENTS.times.find(t => state.elapsedSec >= t && !seen.includes(t)) ?? null;
}

export function openEvent(state: RunState, t: number): RunState {
  return { ...state, eventsSeen: [...(state.eventsSeen ?? []), t], pendingEvent: { kind: 'event' } };
}

const relicPick = (state: RunState, rng: Rng, accountLevel: number): RunState =>
  ({ ...state, pendingEvent: { kind: 'relicPick', options: rollRelicChoices(state, rng, accountLevel) } });

export function resolveEvent(state: RunState, choice: EventChoice, rng: Rng, accountLevel: number): { state: RunState; spawnElite: EnemyId | null } {
  const s = { ...state, pendingEvent: null };
  if (choice === 'elite') {
    const type = rng.pick(ELITE_TYPES);
    return { state: { ...s, elite: { type, hpRatio: 1, expiresAt: state.elapsedSec + EVENTS.eliteTtlSec } }, spawnElite: type };
  }
  if (choice === 'altar') {
    const hp = Math.max(1, s.hp - s.hp * EVENTS.altarHpCost);
    return { state: relicPick({ ...s, hp }, rng, accountLevel), spawnElite: null };
  }
  return { state: addRunXp(s, xpToNextLevel(s.level) * EVENTS.passXpRatio), spawnElite: null };
}

export function onEliteKilled(state: RunState, rng: Rng, accountLevel: number): RunState {
  return relicPick({ ...state, elite: null }, rng, accountLevel);
}

export function expireElite(state: RunState): RunState {
  return state.elite && state.elapsedSec >= state.elite.expiresAt ? { ...state, elite: null } : state;
}

export function resolveRelicPick(state: RunState, pick: RelicId | null, replace?: RelicId): RunState {
  const s = { ...state, pendingEvent: null };
  return pick ? addRelic(s, pick, replace) : s;
}

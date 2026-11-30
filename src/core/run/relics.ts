import { MAX_RELICS } from '../../data/events';
import { RELIC_VALUES, RELICS } from '../../data/relics';
import { SKILLS } from '../../data/skills';
import type { RelicId, SkillId } from '../../data/types';
import type { Rng } from '../rng';
import type { RunStats } from './modifiers';
import type { RunState } from './runState';

export const RELIC_CHOICES = 3;

export const relicPool = (accountLevel: number): RelicId[] =>
  (Object.entries(RELICS) as [RelicId, { unlockAccountLevel: number }][])
    .filter(([, r]) => r.unlockAccountLevel <= accountLevel).map(([id]) => id);

const activeCount = (skills: RunState['skills']): number =>
  (Object.keys(skills) as SkillId[]).filter(id => SKILLS[id].kind === 'active').length;

export function rollRelicChoices(state: Pick<RunState, 'relics' | 'skills'>, rng: Rng, accountLevel: number): RelicId[] {
  const owned = state.relics ?? [];
  const pool = relicPool(accountLevel).filter(id => !owned.includes(id) && !(id === 'loneLight' && activeCount(state.skills) > RELIC_VALUES.loneLight.maxActives));
  const out: RelicId[] = [];
  while (out.length < RELIC_CHOICES && pool.length) out.push(pool.splice(rng.int(0, pool.length - 1), 1)[0]!);
  return out;
}

export function addRelic(state: RunState, id: RelicId, replace?: RelicId): RunState {
  const relics = [...(state.relics ?? [])];
  if (relics.includes(id)) return state;
  if (relics.length < MAX_RELICS) return { ...state, relics: [...relics, id] };
  const i = replace ? relics.indexOf(replace) : -1;
  if (i < 0) throw new Error('Kalıntı yuvaları dolu: değiştirilecek kalıntı seçilmeli');
  relics[i] = id;
  return { ...state, relics };
}

/** Oyuncuya gelen darbe: önce Cam Kalkan, sonra Son Nefes. */
export function absorbHit(state: RunState, now: number, damage: number): { state: RunState; damage: number } {
  const relics = state.relics ?? [];
  if (relics.includes('glassShield') && now >= (state.shieldReadyAt ?? 0)) {
    return { state: { ...state, shieldReadyAt: now + RELIC_VALUES.glassShield.cooldownSec }, damage: 0 };
  }
  if (relics.includes('lastBreath') && !state.lastBreathUsed && state.hp - damage <= 0) {
    return { state: { ...state, lastBreathUsed: true }, damage: Math.max(0, state.hp - 1) };
  }
  return { state, damage };
}

export function onLevelUpHeal(state: RunState, rs: RunStats): RunState {
  if (!(state.relics ?? []).includes('amberHeart')) return state;
  return { ...state, hp: Math.min(rs.maxHp, state.hp + rs.maxHp * RELIC_VALUES.amberHeart.heal) };
}

import { EVOLUTIONS } from '../../data/evolutions';
import { skillParam } from '../../data/skills';
import type { EvolutionId, SkillId } from '../../data/types';
import type { RunState } from './runState';

export function eligibleEvolutions(state: Pick<RunState, 'skills' | 'evolved'>): { skillId: SkillId; evolution: EvolutionId }[] {
  const evolved = state.evolved ?? [];
  return (Object.entries(EVOLUTIONS) as [EvolutionId, (typeof EVOLUTIONS)[EvolutionId]][])
    .filter(([, d]) => (state.skills[d.active] ?? 0) >= 5 && (state.skills[d.passive] ?? 0) >= 1 && !evolved.includes(d.active))
    .map(([evolution, d]) => ({ skillId: d.active, evolution }));
}

/** Evrimleşmişse seviye 5 değeri × çarpan (+ ekleme); değilse normal seviye değeri. */
export function evolvedParam(id: SkillId, key: string, level: number, evolved: readonly SkillId[]): number {
  if (!evolved.includes(id)) return skillParam(id, key, level);
  const def = Object.values(EVOLUTIONS).find(d => d.active === id);
  const v = skillParam(id, key, 5);
  return v * (def?.mult?.[key] ?? 1) + (def?.add?.[key] ?? 0);
}

import { EVOLUTIONS, type EvolutionRule } from '../../data/evolutions';
import { skillParam } from '../../data/skills';
import type { EvolutionId, SkillId } from '../../data/types';
import type { RunState } from './runState';

export function eligibleEvolutions(
  state: Pick<RunState, 'skills' | 'evolved'>,
  rules: Partial<Record<EvolutionId, EvolutionRule>> = EVOLUTIONS,
): { skillId: SkillId; evolution: EvolutionId }[] {
  const evolved = state.evolved ?? [];
  return (Object.entries(rules) as [EvolutionId, EvolutionRule][])
    .filter(([, d]) => !evolved.includes(d.active) && d.requires.every(r => (state.skills[r.skill] ?? 0) >= r.minLevel))
    .map(([evolution, d]) => ({ skillId: d.active, evolution }));
}

/** Evrimleşmişse seviye 5 değeri × çarpan (+ ekleme); değilse normal seviye değeri. */
export function evolvedParam(id: SkillId, key: string, level: number, evolved: readonly SkillId[]): number {
  if (!evolved.includes(id)) return skillParam(id, key, level);
  const def = Object.values(EVOLUTIONS).find(d => d.active === id);
  const v = skillParam(id, key, 5);
  return v * (def?.mult?.[key] ?? 1) + (def?.add?.[key] ?? 0);
}

import { EVOLUTIONS, type EvolutionRule } from '../../data/evolutions';
import { skillParam } from '../../data/skills';
import type { EvolutionId, SkillId } from '../../data/types';
import type { RunState } from './runState';

/** Koşulları sağlanan evrim ve birleşmeler. Bir yetenek yalnızca bir kez evrimleşir. */
export function eligibleEvolutions(
  state: Pick<RunState, 'skills' | 'evolved'>,
  rules: Partial<Record<EvolutionId, EvolutionRule>> = EVOLUTIONS,
): { skillId: SkillId; evolution: EvolutionId }[] {
  const evolved = state.evolved ?? [];
  return (Object.entries(rules) as [EvolutionId, EvolutionRule][])
    .filter(([, d]) => !evolved.includes(d.active)
      && !(d.consumes && evolved.includes(d.consumes))
      && d.requires.every(r => (state.skills[r.skill] ?? 0) >= r.minLevel))
    .map(([evolution, d]) => ({ skillId: d.active, evolution }));
}

/** Seçilmiş bir evrimi olan yetenek için seviye 5 değeri × çarpan (+ ekleme); yoksa normal seviye değeri. */
export function evolvedParam(id: SkillId, key: string, level: number, evolutions: readonly EvolutionId[]): number {
  const rule = evolutions.map(e => EVOLUTIONS[e]).find(r => r && r.active === id);
  if (!rule) return skillParam(id, key, level);
  return skillParam(id, key, 5) * (rule.mult?.[key] ?? 1) + (rule.add?.[key] ?? 0);
}

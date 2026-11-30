import { SKILL_ELEMENT, STATUS } from '../../data/elements';
import { RELIC_VALUES } from '../../data/relics';
import type { EvolutionId, RelicId, SkillId, StatusId } from '../../data/types';
import type { Rng } from '../rng';
import { damageMultiplier, type RunStats, type TargetInfo } from './modifiers';

export type DamageSource = SkillId | 'burn' | 'explode';

export type Effect =
  | { type: 'damage'; targetId: number; amount: number; source: DamageSource }
  | { type: 'status'; targetId: number; status: StatusId; durationSec: number }
  | { type: 'explode'; x: number; y: number; radius: number; damage: number; status?: StatusId }
  | { type: 'heal'; amount: number }
  | { type: 'spreadBurn'; x: number; y: number }
  | { type: 'sparks'; x: number; y: number; count: number };

export interface CombatCtx { stats: RunStats; relics: readonly RelicId[]; evolutions: readonly EvolutionId[] }

const SUPERNOVA_DAZZLE_SEC = 3;
const HEARTH_HEAL = 0.5;
const ORBIT_DAZZLED_BURN_MULT = 2;

/** Bir yetenek isabetinin sonuçları: hasar, durumlar, yan etkiler. */
export function resolveHit(ctx: CombatCtx, hit: { source: SkillId; baseDamage: number; targetId: number; target: TargetInfo }): Effect[] {
  const { source, targetId, target } = hit;
  const amount = hit.baseDamage * ctx.stats.damageMult * damageMultiplier(ctx.stats, ctx.relics, source, target, ctx.evolutions);
  const fx: Effect[] = [{ type: 'damage', targetId, amount, source }];
  const has = (e: EvolutionId) => ctx.evolutions.includes(e);

  const burns = SKILL_ELEMENT[source] === 'fire' || (source === 'lightRing' && (has('sunCircle') || has('flameHalo')));
  if (burns) {
    const mult = source === 'orbitFlames' && target.dazzled ? ORBIT_DAZZLED_BURN_MULT : 1;
    fx.push({ type: 'status', targetId, status: 'burn', durationSec: STATUS.burn.durationSec * mult });
  }
  if (source === 'lightSpear' || source === 'flare' || (source === 'sparkRain' && has('meteor'))) {
    const sec = source === 'flare' && has('supernova') ? SUPERNOVA_DAZZLE_SEC : STATUS.dazzle.durationSec * ctx.stats.dazzleDurationMult;
    fx.push({ type: 'status', targetId, status: 'dazzle', durationSec: sec });
  }
  if (source === 'orbitFlames' && has('eternalHearth')) fx.push({ type: 'heal', amount: HEARTH_HEAL });
  return fx;
}

/** Bir düşman ölünce tetiklenenler. */
export function resolveKill(ctx: CombatCtx, kill: { x: number; y: number; source: DamageSource; target: TargetInfo }): Effect[] {
  const fx: Effect[] = [];
  if (ctx.relics.includes('emberOath')) fx.push({ type: 'heal', amount: 1 });
  if (kill.target.burning && ctx.relics.includes('burningHand')) {
    fx.push({ type: 'explode', x: kill.x, y: kill.y, radius: RELIC_VALUES.burningHand.radius, damage: RELIC_VALUES.burningHand.damage });
  }
  if (kill.target.burning && ctx.relics.includes('fireBond')) fx.push({ type: 'spreadBurn', x: kill.x, y: kill.y });
  if (kill.source === 'sparkRain' && ctx.evolutions.includes('emberStorm')) fx.push({ type: 'sparks', x: kill.x, y: kill.y, count: 1 });
  return fx;
}

/** Kıvılcım toplanınca tetiklenenler. */
export function resolvePickup(ctx: CombatCtx, rng: Rng, at: { x: number; y: number }): Effect[] {
  if (!ctx.relics.includes('sparkCycle')) return [];
  if (rng.next() >= RELIC_VALUES.sparkCycle.chance) return [];
  return [{ type: 'explode', x: at.x, y: at.y, radius: RELIC_VALUES.sparkCycle.radius, damage: RELIC_VALUES.sparkCycle.damage, status: 'dazzle' }];
}

export const burnTickDamage = (ctx: CombatCtx, dt: number): number =>
  STATUS.burn.dps * ctx.stats.burnDpsMult * ctx.stats.damageMult * dt;

export const chainBonusJumps = (target: TargetInfo): number => (target.burning ? 2 : 0);

import { CURSE_VALUES } from '../../data/curses';
import { RELIC_VALUES } from '../../data/relics';
import type { CurseId, EvolutionId, PlayerStats, RelicId, SkillId } from '../../data/types';
import { SKILLS } from '../../data/skills';
import { runStats } from '../progression/stats';
import type { RunState } from './runState';

/** Tur içi istatistikler: kalıcı + pasifler + kalıntılar + lanetler. */
export interface RunStats extends PlayerStats {
  cooldownMult: number;
  enemySpeedMult: number;
  korMult: number;
  hpDrainPerSec: number;
  ringRadiusMult: number;
  ringDamageMult: number;
  regenDisabled: boolean;
  burnDpsMult: number;
  dazzleDurationMult: number;
  maxActives: number;
  choiceCount: 3 | 4;
  rerollsDisabled: boolean;
}

export interface TargetInfo { burning: boolean; dazzled: boolean; elite: boolean; boss: boolean }

/** Tur sonu Kor çarpanı (kalıntılardan). */
export const korMultiplier = (relics: readonly RelicId[]): number =>
  relics.includes('ashVeil') ? RELIC_VALUES.ashVeil.kor : 1;

export function computeRunStats(base: PlayerStats, state: Pick<RunState, 'skills' | 'relics' | 'curses'>): RunStats {
  const s: RunStats = {
    ...runStats(base, state.skills),
    cooldownMult: 1, enemySpeedMult: 1, korMult: 1, hpDrainPerSec: 0, ringRadiusMult: 1, ringDamageMult: 1,
    regenDisabled: false, burnDpsMult: 1, dazzleDurationMult: 1, maxActives: 4,
    choiceCount: base.rules.includes('fourChoices') ? 4 : 3, rerollsDisabled: false,
  };
  const r = new Set<RelicId>(state.relics ?? []);
  if (r.has('narrowWick')) { s.ringRadiusMult *= RELIC_VALUES.narrowWick.radius; s.ringDamageMult *= RELIC_VALUES.narrowWick.damage; }
  if (r.has('emberOath')) s.regenDisabled = true;
  if (r.has('mistCompass')) { s.xpGainMult *= RELIC_VALUES.mistCompass.xp; s.pickupRangeMult *= RELIC_VALUES.mistCompass.pickup; }
  if (r.has('heavyLantern')) { s.areaMult *= RELIC_VALUES.heavyLantern.area; s.moveSpeedMult *= RELIC_VALUES.heavyLantern.speed; }
  if (r.has('glassShield')) s.maxHp *= RELIC_VALUES.glassShield.maxHp;
  if (r.has('coldLight')) { s.dazzleDurationMult *= RELIC_VALUES.coldLight.dazzle; s.burnDpsMult *= RELIC_VALUES.coldLight.burn; }
  if (r.has('ashVeil')) { s.korMult *= RELIC_VALUES.ashVeil.kor; s.enemySpeedMult *= RELIC_VALUES.ashVeil.enemySpeed; }
  if (r.has('loneLight')) s.maxActives = RELIC_VALUES.loneLight.maxActives;
  if (r.has('deepWick')) { s.choiceCount = 4; s.rerollsDisabled = true; }

  const c = new Set<CurseId>(state.curses ?? []);
  if (c.has('bloodEmber')) { s.damageMult *= CURSE_VALUES.bloodEmber.damage; s.enemySpeedMult *= CURSE_VALUES.bloodEmber.enemySpeed; }
  if (c.has('closingMist')) { s.xpGainMult *= CURSE_VALUES.closingMist.xp; s.areaMult *= CURSE_VALUES.closingMist.area; }
  if (c.has('heavyStep')) { s.maxHp += CURSE_VALUES.heavyStep.maxHp; s.moveSpeedMult *= CURSE_VALUES.heavyStep.speed; }
  if (c.has('hungryFlame')) { s.cooldownMult *= CURSE_VALUES.hungryFlame.cooldown; s.hpDrainPerSec += CURSE_VALUES.hungryFlame.drain; }
  return s;
}

/** Kaynak ve hedefe göre hasar çarpanı (temel etkileşimler + kalıntılar). damageMult burada yok. */
export function damageMultiplier(_rs: RunStats, relics: readonly RelicId[], source: SkillId | 'burn' | 'explode', target: TargetInfo, evolutions: readonly EvolutionId[] = []): number {
  let m = 1;
  if (source === 'lightSpear' && target.dazzled) m *= 2;
  // Alev Halesi: halka yanan düşmana 1.5 yerine 3 kat vurur.
  if (source === 'lightRing' && target.burning) m *= evolutions.includes('flameHalo') ? 3 : 1.5;
  if (relics.includes('loneLight') && source !== 'burn' && source !== 'explode' && SKILLS[source].kind === 'active') m *= RELIC_VALUES.loneLight.damage;
  if (relics.includes('spiritHunter')) {
    m *= target.elite ? RELIC_VALUES.spiritHunter.elite : target.boss ? RELIC_VALUES.spiritHunter.boss : RELIC_VALUES.spiritHunter.other;
  }
  return m;
}

import { SKILLS } from '../../data/skills';
import type { CurseId, EnemyId, EvolutionId, PlayerStats, RelicId, SkillId } from '../../data/types';
import { maybeCurseChoice } from './curses';
import { eligibleEvolutions } from './evolutions';
import { EVOLUTIONS, evolutionOf } from '../../data/evolutions';
import { createRng, type Rng } from '../rng';

export const RUN_TARGET_SEC = 480;
export const MAX_ACTIVE = 4;
export const MAX_PASSIVE = 4;
export const FALLBACK_HEAL_RATIO = 0.3;
export const FALLBACK_KOR = 20;

export interface RunState {
  seed: number;
  zoneIndex: number;
  elapsedSec: number;
  level: number;
  xp: number;
  hp: number;
  kills: number;
  skills: Partial<Record<SkillId, number>>;
  pendingLevelUps: number;
  rerollsLeft: number;
  bossSpawned: boolean;
  playerX: number;
  playerY: number;
  /** Yedek karttan (+Kor) bu turda kazanılan Kor. */
  bonusKor: number;
  /** Boss çıktıysa kalan canı (0..1); devam edilen turda boss bu canla döner. */
  bossHpRatio: number | null;
  relics: RelicId[];
  curses: CurseId[];
  /** Evrimleşmiş aktif yetenekler. */
  evolved: SkillId[];
  /** Seçilen evrim ve birleşmeler. */
  evolutions: EvolutionId[];
  /** Gerçekleşmiş olay saniyeleri. */
  eventsSeen: number[];
  pendingEvent: PendingEvent | null;
  elite: { type: EnemyId; hpRatio: number; expiresAt: number } | null;
  lastBreathUsed: boolean;
  /** Cam Kalkan'ın yeniden hazır olacağı tur saniyesi. */
  shieldReadyAt: number;
}

export type PendingEvent = { kind: 'event' } | { kind: 'relicPick'; options: RelicId[] };

export type LevelUpChoice =
  | { type: 'skill'; skillId: SkillId; newLevel: number }
  | { type: 'evolve'; skillId: SkillId; evolution: EvolutionId }
  | { type: 'curse'; curseId: CurseId }
  | { type: 'fallback'; kind: 'heal' | 'kor' };

export function createRunState(seed: number, zoneIndex: number, stats: PlayerStats, unlocked: SkillId[]): RunState {
  const skills: RunState['skills'] = { lightRing: 1 };
  if (stats.rules.includes('startWithTwoSkills')) {
    const extra = unlocked.filter(id => id !== 'lightRing' && SKILLS[id].kind === 'active');
    if (extra.length) skills[createRng(seed ^ 0x9e3779b9).pick(extra)] = 1;
  }
  return {
    seed, zoneIndex, elapsedSec: 0, level: 1, xp: 0, hp: stats.maxHp, kills: 0, skills,
    pendingLevelUps: 0, rerollsLeft: stats.rules.includes('oneReroll') ? 1 : 0, bossSpawned: false, playerX: 0, playerY: 0,
    bonusKor: 0, bossHpRatio: null,
    relics: [], curses: [], evolved: [], evolutions: [], eventsSeen: [], pendingEvent: null, elite: null, lastBreathUsed: false, shieldReadyAt: 0,
  };
}

export const xpToNextLevel = (level: number): number => 5 + 4 * level;

export function addRunXp(state: RunState, amount: number): RunState {
  let { level, xp, pendingLevelUps } = state;
  xp += Math.max(0, amount);
  while (xp >= xpToNextLevel(level)) {
    xp -= xpToNextLevel(level);
    level += 1;
    pendingLevelUps += 1;
  }
  return { ...state, level, xp, pendingLevelUps };
}

export function rollLevelUpChoices(state: RunState, rng: Rng, unlocked: SkillId[], count: 3 | 4, maxActives: number = MAX_ACTIVE): LevelUpChoice[] {
  const owned = Object.keys(state.skills) as SkillId[];
  const activeCount = owned.filter(id => SKILLS[id].kind === 'active').length;
  const passiveCount = owned.length - activeCount;
  const eligible: LevelUpChoice[] = [];
  for (const id of new Set<SkillId>([...owned, ...unlocked])) {
    const lv = state.skills[id] ?? 0;
    if (lv >= SKILLS[id].maxLevel || (state.evolved ?? []).includes(id)) continue;
    if (lv === 0) {
      const kind = SKILLS[id].kind;
      if (kind === 'active' && activeCount >= maxActives) continue;
      if (kind === 'passive' && passiveCount >= MAX_PASSIVE) continue;
    }
    eligible.push({ type: 'skill', skillId: id, newLevel: lv + 1 });
  }
  const evolutions: LevelUpChoice[] = eligibleEvolutions(state).map(e => ({ type: 'evolve', ...e }));
  if (eligible.length === 0) return evolutions.length ? evolutions : [{ type: 'fallback', kind: 'heal' }, { type: 'fallback', kind: 'kor' }];
  const picked: LevelUpChoice[] = [];
  while (picked.length < count && eligible.length > 0) {
    picked.push(eligible.splice(rng.int(0, eligible.length - 1), 1)[0]!);
  }
  // Lanet, en az iki normal seçenek varsa sonuncusunun yerine geçer (tek seçenek hiç silinmez).
  if (picked.length >= 2) {
    const curse = maybeCurseChoice(state, rng);
    if (curse) picked[picked.length - 1] = { type: 'curse', curseId: curse };
  }
  return [...evolutions, ...picked];
}

export function applyLevelUpChoice(state: RunState, choice: LevelUpChoice, stats: PlayerStats): { state: RunState; bonusKor: number } {
  const next = { ...state, pendingLevelUps: Math.max(0, state.pendingLevelUps - 1) };
  if (choice.type === 'skill') return { state: { ...next, skills: { ...next.skills, [choice.skillId]: choice.newLevel } }, bonusKor: 0 };
  if (choice.type === 'curse') return { state: { ...next, curses: [...(next.curses ?? []), choice.curseId] }, bonusKor: 0 };
  if (choice.type === 'evolve') {
    const consumed = EVOLUTIONS[choice.evolution].consumes;
    const skills = { ...next.skills };
    if (consumed) delete skills[consumed];
    return { state: { ...next, skills, evolved: [...(next.evolved ?? []), choice.skillId], evolutions: [...(next.evolutions ?? []), choice.evolution] }, bonusKor: 0 };
  }
  if (choice.kind === 'heal') return { state: { ...next, hp: Math.min(stats.maxHp, next.hp + stats.maxHp * FALLBACK_HEAL_RATIO) }, bonusKor: 0 };
  return { state: { ...next, bonusKor: (next.bonusKor ?? 0) + FALLBACK_KOR }, bonusKor: FALLBACK_KOR };
}

const isNum = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

export function isRunState(x: unknown): x is RunState {
  if (typeof x !== 'object' || x === null) return false;
  const r = x as Record<string, unknown>;
  const nums = ['seed', 'zoneIndex', 'elapsedSec', 'level', 'xp', 'hp', 'kills', 'pendingLevelUps', 'rerollsLeft', 'playerX', 'playerY'];
  if (!nums.every(k => isNum(r[k]))) return false;
  if (typeof r.bossSpawned !== 'boolean') return false;
  // Sonradan eklenen alanlar: eski kayıtlarda olmayabilir.
  if (r.bonusKor !== undefined && !isNum(r.bonusKor)) return false;
  if (r.bossHpRatio !== undefined && r.bossHpRatio !== null && !isNum(r.bossHpRatio)) return false;
  const strArr = (v: unknown) => v === undefined || (Array.isArray(v) && v.every(x => typeof x === 'string'));
  const numArr = (v: unknown) => v === undefined || (Array.isArray(v) && v.every(isNum));
  if (!strArr(r.relics) || !strArr(r.curses) || !strArr(r.evolved) || !strArr(r.evolutions) || !numArr(r.eventsSeen)) return false;
  if (r.lastBreathUsed !== undefined && typeof r.lastBreathUsed !== 'boolean') return false;
  if (r.shieldReadyAt !== undefined && !isNum(r.shieldReadyAt)) return false;
  if (r.pendingEvent !== undefined && r.pendingEvent !== null) {
    const pe = r.pendingEvent as Record<string, unknown>;
    if (pe.kind !== 'event' && !(pe.kind === 'relicPick' && strArr(pe.options) && pe.options !== undefined)) return false;
  }
  if (r.elite !== undefined && r.elite !== null) {
    const el = r.elite as Record<string, unknown>;
    if (typeof el.type !== 'string' || !isNum(el.hpRatio) || !isNum(el.expiresAt)) return false;
  }
  if (typeof r.skills !== 'object' || r.skills === null) return false;
  return Object.entries(r.skills).every(([k, v]) => k in SKILLS && isNum(v));
}

/** Eski kayıtlardan gelen turu güncel alanlarla tamamlar. */
export function normalizeRunState(s: RunState): RunState {
  return {
    ...s,
    bonusKor: s.bonusKor ?? 0, bossHpRatio: s.bossHpRatio ?? null,
    relics: s.relics ?? [], curses: s.curses ?? [], evolved: s.evolved ?? [], eventsSeen: s.eventsSeen ?? [],
    // Eski kayıtta yalnızca evrimleşen yetenekler vardı; o zaman her yeteneğin tek evrimi vardı.
    evolutions: s.evolutions ?? (s.evolved ?? []).map(evolutionOf).filter((x): x is EvolutionId => x !== undefined),
    pendingEvent: s.pendingEvent ?? null, elite: s.elite ?? null, lastBreathUsed: s.lastBreathUsed ?? false, shieldReadyAt: s.shieldReadyAt ?? 0,
  };
}

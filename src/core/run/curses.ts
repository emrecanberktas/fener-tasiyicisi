import { CURSE_CHANCE, CURSES, MAX_CURSES } from '../../data/curses';
import type { CurseId } from '../../data/types';
import type { Rng } from '../rng';
import type { RunState } from './runState';

/** %15 ihtimalle sahip olunmayan bir lanet; sınır doluysa null. */
export function maybeCurseChoice(state: Pick<RunState, 'curses'>, rng: Rng): CurseId | null {
  const owned = state.curses ?? [];
  if (owned.length >= MAX_CURSES) return null;
  if (rng.next() >= CURSE_CHANCE) return null;
  const pool = CURSES.filter(c => !owned.includes(c));
  return pool.length ? rng.pick(pool) : null;
}

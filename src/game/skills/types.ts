import type Phaser from 'phaser';
import type { RunStats } from '../../core/run/modifiers';
import type { EvolutionId, RelicId, SkillId } from '../../data/types';

export interface EnemyRef { id: number; x: number; y: number; burning: boolean; dazzled: boolean }

export interface SkillContext {
  player: { x: number; y: number };
  level: number;
  stats: RunStats;
  evolutions: readonly EvolutionId[];
  relics: readonly RelicId[];
  /** Seviye ve evrime göre yetenek parametresi. */
  param(id: SkillId, key: string): number;
  enemiesNear(x: number, y: number, r: number): EnemyRef[];
  nearestEnemy(x: number, y: number, maxR: number): EnemyRef | null;
  /** Ham (çarpansız) hasar: çarpanlar ve durumlar core/run/combat'ta çözülür. */
  damage(e: EnemyRef, amount: number, source: SkillId): void;
  /** Bir düşmandan başlayan küçük şimşek zinciri (Fırtına Çekirdeği). */
  chain(from: EnemyRef, jumps: number, baseDamage?: number): void;
  scene: Phaser.Scene;
}

export interface SkillBehavior {
  update(dtSec: number, ctx: SkillContext): void;
  destroy(): void;
}

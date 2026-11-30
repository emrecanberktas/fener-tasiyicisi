import type Phaser from 'phaser';
import { skillParam } from '../../data/skills';
import { PIXEL, TEX } from '../textures';
import type { SkillBehavior } from './types';

const LIFE = 1.6;
const HIT_RADIUS = 10;
const TARGET_RANGE = 480;

interface Spear { x: number; y: number; vx: number; vy: number; life: number; pierce: number; hit: Set<number>; img: Phaser.GameObjects.Image; alive: boolean; canSplit: boolean }

const SPLIT_ANGLE = (20 * Math.PI) / 180;
const STORM_CORE_JUMPS = 2;

export function createLightSpear(scene: Phaser.Scene): SkillBehavior {
  const spears: Spear[] = [];
  let cd = 0.4;
  const launch = (x: number, y: number, vx: number, vy: number, pierce: number, canSplit: boolean, hit?: Set<number>) => {
    let s = spears.find(sp => !sp.alive);
    if (!s) {
      s = { x: 0, y: 0, vx: 0, vy: 0, life: 0, pierce: 0, hit: new Set(), img: scene.add.image(0, 0, TEX.spear).setDepth(6), alive: false, canSplit: false };
      spears.push(s);
    }
    Object.assign(s, { x, y, vx, vy, life: LIFE, pierce, alive: true, canSplit });
    s.hit = new Set(hit ?? []);
    s.img.setVisible(true).setScale(PIXEL).setRotation(Math.atan2(vy, vx));
  };
  return {
    update(dt, ctx) {
      cd -= dt;
      if (cd <= 0) {
        const target = ctx.nearestEnemy(ctx.player.x, ctx.player.y, TARGET_RANGE);
        if (target) {
          cd = Math.max(0.3, ctx.param('lightSpear', 'cooldown')) * ctx.stats.cooldownMult;
          const dx = target.x - ctx.player.x, dy = target.y - ctx.player.y;
          const len = Math.hypot(dx, dy) || 1;
          const speed = ctx.param('lightSpear', 'speed');
          launch(ctx.player.x, ctx.player.y, (dx / len) * speed, (dy / len) * speed, ctx.param('lightSpear', 'pierce'), ctx.evolutions.includes('prismSpear'));
        } else {
          cd = 0.2;
        }
      }
      const dmg = ctx.param('lightSpear', 'damage');
      for (const s of spears) {
        if (!s.alive) continue;
        s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
        s.img.setPosition(s.x, s.y);
        for (const e of ctx.enemiesNear(s.x, s.y, HIT_RADIUS)) {
          if (s.hit.has(e.id)) continue;
          s.hit.add(e.id);
          ctx.damage(e, dmg, 'lightSpear');
          if (ctx.relics.includes('stormCore')) ctx.chain(e, STORM_CORE_JUMPS);
          // Yıldırım Mızrağı: her isabet, şimşeğin seviye 5 hasarıyla bir zincir başlatır.
          if (ctx.evolutions.includes('thunderSpear')) ctx.chain(e, ctx.param('lightSpear', 'chainJumps'), skillParam('chainLightning', 'damage', 5));
          // Prizma Mızrağı: ilk isabette ±20° iki mızrak daha.
          if (s.canSplit) {
            s.canSplit = false;
            for (const a of [-SPLIT_ANGLE, SPLIT_ANGLE]) {
              const c = Math.cos(a), sn = Math.sin(a);
              launch(s.x, s.y, s.vx * c - s.vy * sn, s.vx * sn + s.vy * c, s.pierce, false, s.hit);
            }
          }
          s.pierce -= 1;
          if (s.pierce <= 0) break;
        }
        if (s.life <= 0 || s.pierce <= 0) { s.alive = false; s.img.setVisible(false); }
      }
    },
    destroy() { spears.forEach(s => s.img.destroy()); },
  };
}

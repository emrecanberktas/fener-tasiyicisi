import type Phaser from 'phaser';
import { theme } from '../../theme';
import { flash } from './fx';
import type { SkillBehavior } from './types';

export function createFlare(scene: Phaser.Scene): SkillBehavior {
  let cd = 1;
  return {
    update(dt, ctx) {
      cd -= dt;
      if (cd > 0) return;
      cd = Math.max(1, ctx.param('flare', 'cooldown')) * ctx.stats.cooldownMult;
      const radius = ctx.param('flare', 'radius') * ctx.stats.areaMult;
      const dmg = ctx.param('flare', 'damage');
      flash(scene, ctx.player.x, ctx.player.y, radius, theme.player.light, 360, 3);
      for (const e of ctx.enemiesNear(ctx.player.x, ctx.player.y, radius)) ctx.damage(e, dmg, 'flare');
    },
    destroy() {},
  };
}

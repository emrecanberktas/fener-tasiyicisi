import Phaser from 'phaser';
import { ENEMIES } from '../data/enemies';
import { PLAYER_BASE } from '../data/player';
import { zoneMult } from '../data/zones';
import type { EnemyDef, EnemyId, PlayerStats, RelicId, SkillId } from '../data/types';
import { EVENTS } from '../data/events';
import { burnTickDamage, resolveHit, resolveKill, resolvePickup, type CombatCtx, type DamageSource, type Effect } from '../core/run/combat';
import { evolvedParam } from '../core/run/evolutions';
import { dueEvent, expireElite, onEliteKilled, openEvent, resolveEvent, resolveRelicPick, type EventChoice } from '../core/run/events';
import { computeRunStats, damageMultiplier, type RunStats, type TargetInfo } from '../core/run/modifiers';
import { absorbHit, onLevelUpHeal } from '../core/run/relics';
import { STATUS } from '../data/elements';
import { createRng, type Rng } from '../core/rng';
import type { RunResult } from '../core/run/rewards';
import { addRunXp, applyLevelUpChoice, rollLevelUpChoices, xpToNextLevel, type LevelUpChoice, type RunState } from '../core/run/runState';
import { BOSS_AT_SEC, MAX_ALIVE, pickEnemyType, spawnRatePerSec } from '../core/run/spawn';
import { SpatialGrid } from '../core/spatialGrid';
import { theme } from '../theme';
import { isInJoystickZone, joystickVector, type Vec } from './joystick';
import { createSkillBehavior } from './skills/registry';
import type { EnemyRef, SkillBehavior, SkillContext } from './skills/types';
import { flash } from './skills/fx';
import { LIGHT_SIZE, makeTextures, PIXEL, TEX, vignetteTexture } from './textures';

export const VIEW_W = 540;
export const VIEW_H = 960;
const PLAYER_RADIUS = 12;
const SPAWN_DISTANCE = 560;
const DESPAWN_DISTANCE = 1100;
const INVULN_SEC = 0.5;
const JOYSTICK_RADIUS = 60;
const COLLECT_RADIUS = 14;
const SPARK_PULL_SPEED = 420;
const PROJECTILE_SPEED = 160;
const PROJECTILE_LIFE = 3;
const HUD_INTERVAL = 0.1;
const GRID_CELL = 64;
const PUFF_LIFE = 0.35;

export interface HudState {
  elapsedSec: number; level: number; xpRatio: number; hpRatio: number; bossHpRatio: number | null;
  eliteHpRatio: number | null; relics: RelicId[]; curses: RunState['curses'];
}

export interface RunOptions {
  state: RunState;
  stats: PlayerStats;
  unlocked: SkillId[];
  /** Kalıntı havuzunu belirleyen hesap seviyesi. */
  accountLevel: number;
  /** ?perf=1: 300 düşmanla başla ve FPS göster. */
  perf?: boolean;
  onHud(h: HudState): void;
  onLevelUp(choices: LevelUpChoice[], state: RunState): void;
  onAutosave(s: RunState): void;
  onEnd(result: RunResult): void;
  /** Olay kartı açılmalı (tur duraklatıldı). */
  onEvent(state: RunState): void;
  /** Kalıntı seçimi açılmalı (tur duraklatıldı). */
  onRelicPick(options: RelicId[], state: RunState): void;
  /** Uygulama arka plana geçti; tur duraklatıldı ve kaydedildi. */
  onBackground?(): void;
  /** Dokunsal geri bildirim anları. */
  onHaptic?(e: 'hurt' | 'levelUp' | 'death'): void;
}

interface Enemy {
  id: number;
  def: EnemyDef;
  hp: number;
  maxHp: number;
  damage: number;
  x: number;
  y: number;
  radius: number;
  shootCd: number;
  flash: number;
  burnUntil: number;
  dazzleUntil: number;
  elite: boolean;
  img: Phaser.GameObjects.Image;
  mark: Phaser.GameObjects.Image | null;
  outline: Phaser.GameObjects.Image | null;
  alive: boolean;
}
interface Spark { x: number; y: number; value: number; pulled: boolean; img: Phaser.GameObjects.Image; alive: boolean }
interface Projectile { x: number; y: number; vx: number; vy: number; dmg: number; life: number; img: Phaser.GameObjects.Image; alive: boolean }

export class RunScene extends Phaser.Scene {
  private opts!: RunOptions;
  private state!: RunState;
  private stats!: RunStats;
  private inOverlay = false;
  private eliteEnemy: Enemy | null = null;
  private chainGfx!: Phaser.GameObjects.Graphics;
  private chainFade = 0;
  private rng!: Rng;
  private enemies: Enemy[] = [];
  private byId = new Map<number, Enemy>();
  private sparks: Spark[] = [];
  private projectiles: Projectile[] = [];
  private puffs: { img: Phaser.GameObjects.Image; life: number; alive: boolean }[] = [];
  private grid = new SpatialGrid(GRID_CELL);
  private behaviors = new Map<SkillId, SkillBehavior>();
  private player!: Phaser.GameObjects.Image;
  private ground!: Phaser.GameObjects.TileSprite;
  private vignette: Phaser.GameObjects.Image | null = null;
  private clock = 0;
  private playerGlow!: Phaser.GameObjects.Image;
  private joyBase!: Phaser.GameObjects.Image;
  private joyKnob!: Phaser.GameObjects.Image;
  private joyOrigin: Vec | null = null;
  private joyPointer: Vec = { x: 0, y: 0 };
  private spawnAcc = 0;
  private invuln = 0;
  private hudAcc = 0;
  private autosaveAcc = 0;
  private paused = false;
  private inLevelUp = false;
  private ended = false;
  private nextEnemyId = 1;
  private boss: Enemy | null = null;
  private ctx!: SkillContext;

  constructor(opts: RunOptions) {
    super('run');
    this.opts = opts;
  }

  create(): void {
    this.state = { ...this.opts.state };
    this.rng = createRng(this.state.seed ^ Math.floor(this.state.elapsedSec * 1000));
    this.refreshStats();
    makeTextures(this);
    const zone = theme.zones[(this.state.zoneIndex as 0 | 1 | 2)] ?? theme.zones[0];
    this.cameras.main.setBackgroundColor(zone.bg);
    this.ground = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, TEX.ground)
      .setOrigin(0).setScrollFactor(0).setTileScale(PIXEL).setTint(zone.groundTint).setDepth(-10);
    this.placeVignette();
    this.scale.on('resize', () => { this.ground.setSize(this.scale.width, this.scale.height); this.placeVignette(); });

    this.playerGlow = this.add.image(0, 0, TEX.light).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.16).setScale(3).setDepth(0);
    this.player = this.add.image(this.state.playerX, this.state.playerY, TEX.player).setScale(PIXEL).setDepth(5);

    this.joyBase = this.add.image(0, 0, TEX.ring).setScrollFactor(0).setAlpha(0.35).setScale((JOYSTICK_RADIUS * 2) / LIGHT_SIZE).setVisible(false).setDepth(40);
    this.joyKnob = this.add.image(0, 0, TEX.spark).setScrollFactor(0).setAlpha(0.8).setScale(PIXEL * 2).setVisible(false).setDepth(41);
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      if (this.paused || !isInJoystickZone(p.y, this.scale.height)) return;
      this.joyOrigin = { x: p.x, y: p.y };
      this.joyPointer = { x: p.x, y: p.y };
      this.joyBase.setPosition(p.x, p.y).setVisible(true);
      this.joyKnob.setPosition(p.x, p.y).setVisible(true);
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (!this.joyOrigin) return;
      this.joyPointer = { x: p.x, y: p.y };
      const v = joystickVector(this.joyOrigin, this.joyPointer, JOYSTICK_RADIUS);
      this.joyKnob.setPosition(this.joyOrigin.x + v.x * JOYSTICK_RADIUS, this.joyOrigin.y + v.y * JOYSTICK_RADIUS);
    });
    const release = () => {
      this.joyOrigin = null;
      this.joyBase.setVisible(false);
      this.joyKnob.setVisible(false);
    };
    this.input.on('pointerup', release);
    this.input.on('pointerupoutside', release);

    this.ctx = {
      player: { x: this.state.playerX, y: this.state.playerY },
      level: 1,
      stats: this.stats,
      evolutions: this.state.evolutions,
      relics: this.state.relics,
      param: (id, key) => evolvedParam(id, key, this.state.skills[id] ?? 1, this.state.evolutions),
      enemiesNear: (x, y, r) => this.enemiesNear(x, y, r),
      nearestEnemy: (x, y, r) => this.nearestEnemy(x, y, r),
      damage: (e, amount, source) => this.hitEnemy(e.id, amount, source),
      chain: (from, jumps, baseDamage) => this.miniChain(from, jumps, baseDamage),
      scene: this,
    };
    this.syncBehaviors();
    this.cameras.main.centerOn(this.state.playerX, this.state.playerY);
    this.emitHud();
    this.chainGfx = this.add.graphics().setDepth(7);
    if (this.state.elite) this.spawnElite(this.state.elite.type, this.state.elite.hpRatio);
    if (this.opts.perf) this.startPerfMode();
    if (this.state.pendingLevelUps > 0) this.openLevelUp();
    else this.checkOverlays();
  }

  private startPerfMode(): void {
    for (let i = 0; i < MAX_ALIVE; i++) {
      const e = this.spawnEnemy(pickEnemyType(this.rng, 300));
      const a = this.rng.next() * Math.PI * 2, d = 150 + this.rng.next() * 500;
      e.x = this.player.x + Math.cos(a) * d; e.y = this.player.y + Math.sin(a) * d;
    }
    const txt = this.add.text(12, 120, '', { fontFamily: 'monospace', fontSize: '16px', color: '#9fffb0' }).setScrollFactor(0).setDepth(50);
    this.time.addEvent({ delay: 500, loop: true, callback: () => {
      const alive = this.enemies.filter(e => e.alive).length;
      txt.setText(`FPS ${this.game.loop.actualFps.toFixed(0)} · düşman ${alive}`);
    } });
  }

  private placeVignette(): void {
    this.vignette?.destroy();
    this.vignette = this.add.image(0, 0, vignetteTexture(this, this.scale.width, this.scale.height))
      .setOrigin(0).setScrollFactor(0).setScale(PIXEL).setAlpha(0.75).setDepth(30);
  }

  // ---- dış kontrol ----

  pauseRun(): void { this.paused = true; }
  resumeRun(): void { if (!this.inLevelUp && !this.inOverlay && !this.ended) this.paused = false; }
  getState(): RunState {
    const elite = this.state.elite && this.eliteEnemy ? { ...this.state.elite, hpRatio: Math.max(0, this.eliteEnemy.hp / this.eliteEnemy.maxHp) } : this.state.elite;
    return { ...this.state, elite, playerX: this.player.x, playerY: this.player.y, bossHpRatio: this.boss ? this.boss.hp / this.boss.maxHp : this.state.bossHpRatio };
  }

  chooseLevelUp(choice: LevelUpChoice): void {
    if (!this.inLevelUp) return;
    const r = applyLevelUpChoice(this.state, choice, this.stats);
    this.state = r.state;
    this.refreshStats();
    this.state = onLevelUpHeal(this.state, this.stats);
    this.syncBehaviors();
    this.inLevelUp = false;
    this.opts.onAutosave(this.getState());
    if (this.state.pendingLevelUps > 0) this.openLevelUp();
    else if (!this.checkOverlays()) this.paused = false;
  }

  chooseEvent(choice: EventChoice): void {
    if (!this.inOverlay || this.state.pendingEvent?.kind !== 'event') return;
    const r = resolveEvent(this.getState(), choice, this.rng, this.opts.accountLevel);
    this.state = r.state;
    if (r.spawnElite) this.spawnElite(r.spawnElite, 1);
    this.inOverlay = false;
    this.opts.onAutosave(this.getState());
    if (this.state.pendingLevelUps > 0) this.openLevelUp();
    else if (!this.checkOverlays()) this.paused = false;
  }

  chooseRelic(pick: RelicId | null, replace?: RelicId): void {
    if (!this.inOverlay || this.state.pendingEvent?.kind !== 'relicPick') return;
    this.state = resolveRelicPick(this.state, pick, replace);
    this.refreshStats();
    this.inOverlay = false;
    this.opts.onAutosave(this.getState());
    if (!this.checkOverlays()) this.paused = false;
  }

  /** Açılması gereken olay/kalıntı kartı varsa açar; açtıysa true. */
  private checkOverlays(): boolean {
    if (this.ended || this.inLevelUp || this.inOverlay) return this.inLevelUp || this.inOverlay;
    if (!this.state.pendingEvent) {
      const t = dueEvent(this.state);
      if (t === null) return false;
      this.state = openEvent(this.state, t);
    }
    this.inOverlay = true;
    this.paused = true;
    this.joyOrigin = null;
    this.joyBase.setVisible(false);
    this.joyKnob.setVisible(false);
    this.emitHud();
    const pe = this.state.pendingEvent!;
    if (pe.kind === 'event') this.opts.onEvent(this.getState());
    else this.opts.onRelicPick(pe.options, this.getState());
    return true;
  }

  reroll(): void {
    if (!this.inLevelUp || this.state.rerollsLeft <= 0 || this.stats.rerollsDisabled) return;
    this.state = { ...this.state, rerollsLeft: this.state.rerollsLeft - 1 };
    this.opts.onLevelUp(this.rollChoices(), this.getState());
  }

  /** Oyuncunun isteğiyle tur bitirme: ölüm gibi işlenir. */
  forfeit(): void { this.endRun(false); }

  // ---- döngü ----

  update(_time: number, deltaMs: number): void {
    if (this.paused || this.ended) return;
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.state.elapsedSec += dt;
    this.clock += dt;

    this.movePlayer(dt);
    this.spawn(dt);
    this.rebuildGrid();
    this.updateEnemies(dt);
    this.updateProjectiles(dt);

    this.ctx.player.x = this.player.x;
    this.ctx.player.y = this.player.y;
    this.ctx.stats = this.stats;
    this.ctx.evolutions = this.state.evolutions;
    this.ctx.relics = this.state.relics;
    for (const [id, b] of this.behaviors) {
      this.ctx.level = this.state.skills[id] ?? 1;
      b.update(dt, this.ctx);
    }
    if (this.ended) return;

    this.updateSparks(dt);
    this.updatePuffs(dt);
    if (this.stats.regen > 0 && !this.stats.regenDisabled) this.state.hp = Math.min(this.stats.maxHp, this.state.hp + this.stats.regen * dt);
    if (this.stats.hpDrainPerSec > 0) this.state.hp -= this.stats.hpDrainPerSec * dt;
    this.updateElite();
    this.chainFade = Math.max(0, this.chainFade - dt);
    this.chainGfx.setAlpha(this.chainFade / 0.2);
    this.invuln = Math.max(0, this.invuln - dt);
    if (this.state.hp <= 0) { this.endRun(false); return; }

    this.cameras.main.centerOn(this.player.x, this.player.y);
    this.ground.setTilePosition(this.cameras.main.scrollX / PIXEL, this.cameras.main.scrollY / PIXEL);
    this.playerGlow.setPosition(this.player.x, this.player.y);

    this.hudAcc += dt;
    if (this.hudAcc >= HUD_INTERVAL) { this.hudAcc = 0; this.emitHud(); }
    this.autosaveAcc += dt;
    if (this.autosaveAcc >= 5) { this.autosaveAcc = 0; this.opts.onAutosave(this.getState()); }

    if (this.state.pendingLevelUps > 0 && !this.inLevelUp && !this.inOverlay) this.openLevelUp();
    else this.checkOverlays();
  }

  // ---- parçalar ----

  private refreshStats(): void {
    this.stats = computeRunStats(this.opts.stats, this.state);
    if (this.stats.rerollsDisabled) this.state = { ...this.state, rerollsLeft: 0 };
    if (this.ctx) this.ctx.stats = this.stats;
  }

  private syncBehaviors(): void {
    // Birleşmede tüketilen yeteneğin davranışı kalkar.
    for (const [id, b] of this.behaviors) {
      if (this.state.skills[id] === undefined) { b.destroy(); this.behaviors.delete(id); }
    }
    for (const id of Object.keys(this.state.skills) as SkillId[]) {
      if (this.behaviors.has(id)) continue;
      const b = createSkillBehavior(id, this);
      if (b) this.behaviors.set(id, b);
    }
  }

  private movePlayer(dt: number): void {
    if (!this.joyOrigin) return;
    const v = joystickVector(this.joyOrigin, this.joyPointer, JOYSTICK_RADIUS);
    const speed = PLAYER_BASE.moveSpeed * this.stats.moveSpeedMult;
    this.player.x += v.x * speed * dt;
    this.player.y += v.y * speed * dt;
    if (Math.abs(v.x) > 0.15) this.player.setFlipX(v.x < 0);
  }

  private spawn(dt: number): void {
    const alive = this.enemies.filter(e => e.alive).length;
    this.spawnAcc += spawnRatePerSec(this.state.elapsedSec, this.state.zoneIndex) * dt;
    let room = MAX_ALIVE - alive;
    while (this.spawnAcc >= 1 && room > 0) {
      this.spawnAcc -= 1;
      room -= 1;
      this.spawnEnemy(pickEnemyType(this.rng, this.state.elapsedSec));
    }
    if (this.spawnAcc > 1) this.spawnAcc = 1;
    if (this.state.elapsedSec >= BOSS_AT_SEC && !this.state.bossSpawned) {
      this.state.bossSpawned = true;
      this.boss = this.spawnEnemy('mistHeart');
    } else if (this.state.bossSpawned && !this.boss) {
      // Devam edilen turda boss kaldığı canla geri gelir.
      this.boss = this.spawnEnemy('mistHeart');
      const ratio = this.state.bossHpRatio;
      if (ratio !== null && ratio !== undefined) this.boss.hp = Math.max(1, this.boss.maxHp * ratio);
    }
  }

  private spawnEnemy(type: EnemyId): Enemy {
    const def = ENEMIES[type];
    const m = zoneMult(this.state.zoneIndex);
    const look = theme.enemies[type];
    const a = this.rng.next() * Math.PI * 2;
    const x = this.player.x + Math.cos(a) * SPAWN_DISTANCE;
    const y = this.player.y + Math.sin(a) * SPAWN_DISTANCE;
    let e = this.enemies.find(en => !en.alive);
    if (!e) {
      e = { id: 0, def, hp: 0, maxHp: 0, damage: 0, x, y, radius: 0, shootCd: 0, flash: 0, burnUntil: 0, dazzleUntil: 0, elite: false, img: this.add.image(x, y, type).setDepth(4), mark: null, outline: null, alive: false };
      this.enemies.push(e);
    }
    this.byId.delete(e.id);
    e.id = this.nextEnemyId++;
    this.byId.set(e.id, e);
    e.def = def;
    e.maxHp = def.hp * m;
    e.hp = e.maxHp;
    e.damage = def.contactDamage * (1 + (m - 1) * 0.5);
    e.x = x; e.y = y;
    e.radius = look.radius;
    e.shootCd = def.ranged?.cooldownSec ?? 0;
    e.alive = true;
    e.flash = 0;
    e.burnUntil = 0;
    e.dazzleUntil = 0;
    e.elite = false;
    e.outline?.setVisible(false);
    e.mark?.setVisible(false);
    e.img.setTexture(type).setPosition(x, y).clearTint().setScale(PIXEL).setVisible(true).setAlpha(1).setDepth(def.isBoss ? 6 : 4);
    return e;
  }

  private rebuildGrid(): void {
    this.grid.clear();
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i]!;
      if (e.alive) this.grid.insert(i, e.x, e.y);
    }
  }

  private enemiesNear(x: number, y: number, r: number): EnemyRef[] {
    const out: EnemyRef[] = [];
    for (const i of this.grid.queryRadius(x, y, r + 50)) {
      const e = this.enemies[i]!;
      if (!e.alive) continue;
      const rr = r + e.radius;
      if ((e.x - x) ** 2 + (e.y - y) ** 2 <= rr * rr) out.push(this.ref(e));
    }
    return out;
  }

  private nearestEnemy(x: number, y: number, maxR: number): EnemyRef | null {
    let best: Enemy | null = null;
    let bestD = maxR * maxR;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d < bestD) { bestD = d; best = e; }
    }
    return best ? this.ref(best) : null;
  }

  private ref(e: Enemy): EnemyRef {
    const now = this.state.elapsedSec;
    return { id: e.id, x: e.x, y: e.y, burning: e.burnUntil > now, dazzled: e.dazzleUntil > now };
  }

  private info(e: Enemy): TargetInfo {
    const now = this.state.elapsedSec;
    return { burning: e.burnUntil > now, dazzled: e.dazzleUntil > now, elite: e.elite, boss: e.def.isBoss };
  }

  private combatCtx(): CombatCtx {
    return { stats: this.stats, relics: this.state.relics, evolutions: this.state.evolutions };
  }

  /** Bir yetenek isabeti: kurallar core/run/combat'ta çözülür, burada uygulanır. */
  private hitEnemy(id: number, baseDamage: number, source: SkillId): void {
    const e = this.byId.get(id);
    if (!e || !e.alive) return;
    this.applyEffects(resolveHit(this.combatCtx(), { source, baseDamage, targetId: id, target: this.info(e) }));
  }

  private applyEffects(fx: Effect[]): void {
    const now = this.state.elapsedSec;
    for (const f of fx) {
      switch (f.type) {
        case 'damage': this.damageEnemy(f.targetId, f.amount, f.source); break;
        case 'status': {
          const e = this.byId.get(f.targetId);
          if (!e || !e.alive) break;
          if (f.status === 'burn') e.burnUntil = Math.max(e.burnUntil, now + f.durationSec);
          else e.dazzleUntil = Math.max(e.dazzleUntil, now + f.durationSec);
          break;
        }
        case 'explode': {
          flash(this, f.x, f.y, f.radius, theme.player.light, 260, 2);
          for (const r of this.enemiesNear(f.x, f.y, f.radius)) {
            const e = this.byId.get(r.id);
            if (!e) continue;
            if (f.status === 'dazzle') e.dazzleUntil = Math.max(e.dazzleUntil, now + STATUS.dazzle.durationSec * this.stats.dazzleDurationMult);
            this.damageEnemy(r.id, f.damage * this.stats.damageMult * damageMultiplier(this.stats, this.state.relics, 'explode', this.info(e)), 'explode');
          }
          break;
        }
        case 'heal': this.state.hp = Math.min(this.stats.maxHp, this.state.hp + f.amount); break;
        case 'spreadBurn': {
          const n = this.nearestEnemy(f.x, f.y, 120);
          const e = n ? this.byId.get(n.id) : undefined;
          if (e) e.burnUntil = Math.max(e.burnUntil, now + STATUS.burn.durationSec);
          break;
        }
        case 'sparks':
          for (let i = 0; i < f.count; i++) this.dropSpark(f.x + (this.rng.next() - 0.5) * 20, f.y + (this.rng.next() - 0.5) * 20, 1);
          break;
      }
    }
  }

  private damageEnemy(id: number, amount: number, source: DamageSource): void {
    const e = this.byId.get(id);
    if (!e || !e.alive) return;
    e.hp -= amount;
    if (amount >= 3 && e.flash <= 0) { e.flash = 0.07; e.img.setTintFill(0xffe7a3); }
    if (e.hp > 0) return;
    const target = this.info(e);
    e.alive = false;
    e.img.setVisible(false);
    e.mark?.setVisible(false);
    e.outline?.setVisible(false);
    this.puff(e.x, e.y, e.def.isBoss ? 6 : (e.radius / 8) * (e.elite ? 1.5 : 1));
    this.state.kills += 1;
    if (e.def.xpValue > 0) this.dropSpark(e.x, e.y, e.def.xpValue * (e.elite ? 5 : 1));
    if (e === this.eliteEnemy) {
      this.eliteEnemy = null;
      this.state = onEliteKilled(this.state, this.rng, this.opts.accountLevel);
    }
    this.applyEffects(resolveKill(this.combatCtx(), { x: e.x, y: e.y, source, target }));
    if (e.def.isBoss) { this.boss = null; this.endRun(true); }
  }

  private spawnElite(type: EnemyId, hpRatio: number): void {
    const e = this.spawnEnemy(type);
    e.elite = true;
    e.maxHp *= EVENTS.eliteHpMult;
    e.hp = Math.max(1, e.maxHp * hpRatio);
    e.radius *= EVENTS.eliteScale;
    e.damage *= 1.5;
    e.img.setScale(PIXEL * EVENTS.eliteScale).setDepth(5);
    if (!e.outline) e.outline = this.add.image(e.x, e.y, type).setDepth(4.5);
    e.outline.setTexture(type).setTintFill(0xf0a040).setScale(PIXEL * EVENTS.eliteScale * 1.12).setVisible(true);
    this.eliteEnemy = e;
  }

  private updateElite(): void {
    const before = this.state.elite;
    this.state = expireElite(this.state);
    if (before && !this.state.elite && this.eliteEnemy) {
      // Süre doldu: elit sise karışır, ceza yok.
      const e = this.eliteEnemy;
      e.alive = false; e.img.setVisible(false); e.outline?.setVisible(false); e.mark?.setVisible(false);
      this.puff(e.x, e.y, 4);
      this.eliteEnemy = null;
    }
  }

  /** Fırtına Çekirdeği: küçük zincir, şimşeğin seviye 1 hasarıyla. */
  private miniChain(from: EnemyRef, jumps: number, baseDamage?: number): void {
    const range = evolvedParam('chainLightning', 'range', 1, []) * this.stats.areaMult;
    const dmg = baseDamage ?? evolvedParam('chainLightning', 'damage', 1, []);
    const hit = new Set<number>([from.id]);
    let cur: EnemyRef | null = from;
    this.chainGfx.clear().lineStyle(PIXEL, 0xb6ece6, 1).beginPath().moveTo(from.x, from.y);
    for (let i = 0; i < jumps && cur; i++) {
      const c: EnemyRef = cur;
      const next = this.enemiesNear(c.x, c.y, range).filter(e => !hit.has(e.id))
        .reduce<EnemyRef | null>((b, e) => (!b || (e.x - c.x) ** 2 + (e.y - c.y) ** 2 < (b.x - c.x) ** 2 + (b.y - c.y) ** 2 ? e : b), null);
      if (!next) break;
      hit.add(next.id);
      this.chainGfx.lineTo(next.x, next.y);
      this.hitEnemy(next.id, dmg, 'chainLightning');
      cur = next;
    }
    this.chainGfx.strokePath();
    this.chainFade = 0.2;
  }

  private puff(x: number, y: number, size: number): void {
    let p = this.puffs.find(q => !q.alive);
    if (!p) {
      if (this.puffs.length >= 60) return;
      p = { img: this.add.image(x, y, TEX.puff).setDepth(3), life: 0, alive: false };
      this.puffs.push(p);
    }
    p.alive = true;
    p.life = PUFF_LIFE;
    p.img.setPosition(x, y).setScale(PIXEL * size * 0.6).setAlpha(0.8).setVisible(true).setData('size', size);
  }

  private updatePuffs(dt: number): void {
    for (const p of this.puffs) {
      if (!p.alive) continue;
      p.life -= dt;
      const t = 1 - p.life / PUFF_LIFE;
      const size = p.img.getData('size') as number;
      // Basamaklı büyüme ve sönme: pixel hissini korur.
      const step = Math.floor(t * 4) / 4;
      p.img.setScale(PIXEL * size * (0.6 + step * 0.6)).setAlpha(0.8 * (1 - step));
      if (p.life <= 0) { p.alive = false; p.img.setVisible(false); }
    }
  }

  private dropSpark(x: number, y: number, value: number): void {
    let s = this.sparks.find(sp => !sp.alive);
    if (!s) {
      s = { x, y, value, pulled: false, img: this.add.image(x, y, TEX.spark).setScale(PIXEL).setDepth(3), alive: false };
      this.sparks.push(s);
    }
    s.x = x; s.y = y; s.value = value; s.pulled = false; s.alive = true;
    s.img.setPosition(x, y).setVisible(true);
  }

  private updateEnemies(dt: number): void {
    const px = this.player.x, py = this.player.y;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const dx = px - e.x, dy = py - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist > DESPAWN_DISTANCE && !e.def.isBoss) {
        // Çok uzakta kalanı oyuncunun yakınına geri getir.
        const a = this.rng.next() * Math.PI * 2;
        e.x = px + Math.cos(a) * SPAWN_DISTANCE;
        e.y = py + Math.sin(a) * SPAWN_DISTANCE;
      }
      const ranged = e.def.ranged;
      const keepDistance = ranged && dist < ranged.range * 0.8;
      const now = this.state.elapsedSec;
      const dazzled = e.dazzleUntil > now, burning = e.burnUntil > now;
      if (!keepDistance) {
        const speed = e.def.speed * this.stats.enemySpeedMult * (dazzled ? 1 - STATUS.dazzle.slow : 1);
        e.x += (dx / dist) * speed * dt;
        e.y += (dy / dist) * speed * dt;
      }
      if (ranged) {
        e.shootCd -= dt;
        if (e.shootCd <= 0 && dist <= ranged.range) {
          e.shootCd = ranged.cooldownSec;
          this.fireProjectile(e.x, e.y, dx / dist, dy / dist, ranged.projectileDamage * (1 + (zoneMult(this.state.zoneIndex) - 1) * 0.5));
        }
      }
      const step = e.def.isBoss ? 0 : (Math.floor(this.clock * 6 + e.id) % 2) * PIXEL * 0.5;
      e.img.setPosition(Math.round(e.x), Math.round(e.y - step)).setFlipX(dx < 0);
      if (e.outline) e.outline.setPosition(e.img.x, e.img.y).setFlipX(dx < 0);
      if (e.flash > 0) { e.flash -= dt; if (e.flash <= 0) e.img.clearTint(); }
      if (e.flash <= 0) { if (dazzled) e.img.setTint(0xe6d8b8); else e.img.clearTint(); }
      if (burning) {
        if (!e.mark) e.mark = this.add.image(0, 0, TEX.burnMark).setScale(PIXEL).setDepth(6);
        e.mark.setVisible(true).setPosition(e.img.x, e.img.y - e.radius - 6);
      } else e.mark?.setVisible(false);
      if (dist < e.radius + PLAYER_RADIUS) this.hurtPlayer(e.damage);
      if (burning) this.damageEnemy(e.id, burnTickDamage(this.combatCtx(), dt) * damageMultiplier(this.stats, this.state.relics, 'burn', this.info(e)), 'burn');
    }
  }

  private fireProjectile(x: number, y: number, nx: number, ny: number, dmg: number): void {
    let p = this.projectiles.find(pr => !pr.alive);
    if (!p) {
      p = { x, y, vx: 0, vy: 0, dmg, life: 0, img: this.add.image(x, y, TEX.bolt).setScale(PIXEL).setDepth(4), alive: false };
      this.projectiles.push(p);
    }
    Object.assign(p, { x, y, vx: nx * PROJECTILE_SPEED, vy: ny * PROJECTILE_SPEED, dmg, life: PROJECTILE_LIFE, alive: true });
    p.img.setPosition(x, y).setVisible(true);
  }

  private updateProjectiles(dt: number): void {
    for (const p of this.projectiles) {
      if (!p.alive) continue;
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      p.img.setPosition(p.x, p.y);
      const hit = Math.hypot(p.x - this.player.x, p.y - this.player.y) < PLAYER_RADIUS + 6;
      if (hit) this.hurtPlayer(p.dmg);
      if (hit || p.life <= 0) { p.alive = false; p.img.setVisible(false); }
    }
  }

  private hurtPlayer(amount: number): void {
    if (this.invuln > 0) return;
    const r = absorbHit(this.state, this.state.elapsedSec, amount);
    this.state = r.state;
    this.state.hp -= r.damage;
    this.invuln = INVULN_SEC;
    if (r.damage === 0) { this.player.setTintFill(0xb6ece6); this.time.delayedCall(120, () => this.player.clearTint()); }
    this.opts.onHaptic?.('hurt');
    this.player.setAlpha(0.4);
    this.time.delayedCall(INVULN_SEC * 1000, () => this.player.setAlpha(1));
  }

  private updateSparks(dt: number): void {
    const range = PLAYER_BASE.pickupRange * this.stats.pickupRangeMult;
    for (const s of this.sparks) {
      if (!s.alive) continue;
      const dx = this.player.x - s.x, dy = this.player.y - s.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= range) s.pulled = true;
      if (s.pulled && dist > 0) {
        const step = Math.min(dist, SPARK_PULL_SPEED * dt);
        s.x += (dx / dist) * step; s.y += (dy / dist) * step;
        s.img.setPosition(s.x, s.y);
      }
      if (dist <= COLLECT_RADIUS) {
        s.alive = false;
        s.img.setVisible(false);
        this.state = addRunXp(this.state, s.value * this.stats.xpGainMult);
        this.applyEffects(resolvePickup(this.combatCtx(), this.rng, { x: s.x, y: s.y }));
      }
    }
  }

  private rollChoices(): LevelUpChoice[] {
    return rollLevelUpChoices(this.state, this.rng, this.opts.unlocked, this.stats.choiceCount, this.stats.maxActives);
  }

  private openLevelUp(): void {
    this.inLevelUp = true;
    this.paused = true;
    this.joyOrigin = null;
    this.joyBase.setVisible(false);
    this.joyKnob.setVisible(false);
    this.emitHud();
    this.opts.onHaptic?.('levelUp');
    this.opts.onLevelUp(this.rollChoices(), this.getState());
  }

  private emitHud(): void {
    const need = xpToNextLevel(this.state.level);
    this.opts.onHud({
      elapsedSec: this.state.elapsedSec,
      level: this.state.level,
      xpRatio: Math.min(1, this.state.xp / need),
      hpRatio: Math.max(0, this.state.hp / this.stats.maxHp),
      bossHpRatio: this.boss ? Math.max(0, this.boss.hp / this.boss.maxHp) : null,
      eliteHpRatio: this.eliteEnemy ? Math.max(0, this.eliteEnemy.hp / this.eliteEnemy.maxHp) : null,
      relics: [...this.state.relics],
      curses: [...this.state.curses],
    });
  }

  private endRun(bossDefeated: boolean): void {
    if (this.ended) return;
    this.ended = true;
    this.paused = true;
    if (!bossDefeated) this.opts.onHaptic?.('death');
    this.opts.onEnd({
      zoneIndex: this.state.zoneIndex,
      survivedSec: Math.floor(this.state.elapsedSec),
      kills: this.state.kills,
      bossDefeated,
      skills: { ...this.state.skills },
      bonusKor: this.state.bonusKor ?? 0,
      relics: [...this.state.relics],
      evolved: [...this.state.evolved],
      evolutions: [...this.state.evolutions],
      korMult: this.stats.korMult,
    });
  }
}

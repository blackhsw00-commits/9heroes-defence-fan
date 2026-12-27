import { CONFIG } from '../data/config';
import { ENEMIES, type EnemyId } from '../data/enemies';
import { HEROES } from '../data/heroes';
import type { SkillDef, Team } from '../data/types';
import { STAGES, type SpawnGroup, type StageDef } from '../data/waves';
import { Base } from '../entities/Base';
import { Biho } from '../entities/Biho';
import { Projectile, type ShotOpts } from '../entities/Projectile';
import { Unit, type DamageKind } from '../entities/Unit';
import type { SfxName } from '../utils/audio';
import { Effects } from './Effects';

export type Outcome = 'playing' | 'win' | 'lose';
export interface Banner { text: string; sub: string; boss: boolean; t: number }

/** 한 스테이지의 전투 시뮬레이션. DOM/Canvas 에 의존하지 않음 */
export class World {
  readonly stage: StageDef;
  readonly allyBase: Base;
  readonly enemyBase: Base;
  readonly fx = new Effects();
  units: Unit[] = [];
  projectiles: Projectile[] = [];

  cost: number = CONFIG.cost.start;
  cooldowns: number[] = HEROES.map(() => 0);
  /** 켜져 있는 동안 코스트 10 유지 + 쿨타임 제거 */
  cheat = false;

  time = 0;
  waveIndex = -1;
  outcome: Outcome = 'playing';
  kills = 0;
  banner: Banner | null = null;
  bossSpawned = false;
  /** 화면 상단까지의 월드 높이. 렌더러가 갱신하며 비호의 강하 시작점으로 사용 */
  skyHeight = 620;

  private waveTimer = 3;
  private spawnQueue: { at: number; enemy: EnemyId }[] = [];

  constructor(readonly stageIndex: number, readonly sfx: (name: SfxName) => void = () => {}) {
    this.stage = STAGES[stageIndex]!;
    this.allyBase = new Base('ally', CONFIG.world.allyBaseX, CONFIG.allyBaseHp);
    this.enemyBase = new Base('enemy', CONFIG.world.enemyBaseX, this.stage.enemyBaseHp);
  }

  get waveCount(): number {
    return this.stage.waves.length;
  }

  update(dt: number): void {
    this.fx.update(dt);
    if (this.banner && (this.banner.t -= dt) <= 0) this.banner = null;
    for (const b of [this.allyBase, this.enemyBase]) b.hitFlash = Math.max(0, b.hitFlash - dt);
    if (this.outcome !== 'playing') return;

    this.time += dt;
    this.updateEconomy(dt);
    this.updateWaves(dt);
    for (const u of this.units) u.update(this, dt);
    for (const p of this.projectiles) if (p.update(dt)) this.resolveHit(p);
    this.projectiles = this.projectiles.filter((p) => !p.done);
    this.units = this.units.filter((u) => !u.dead);

    if (this.enemyBase.hp <= 0) this.finish('win');
    else if (this.allyBase.hp <= 0) this.finish('lose');
  }

  // ───────────────────────── 경제 / 소환 ─────────────────────────

  private updateEconomy(dt: number): void {
    this.addCost(CONFIG.cost.regenPerSec * dt);
    for (let i = 0; i < this.cooldowns.length; i++) this.cooldowns[i] = Math.max(0, this.cooldowns[i]! - dt);
    if (this.cheat) this.refill();
  }

  private addCost(v: number): void {
    this.cost = Math.min(CONFIG.cost.max, this.cost + v);
  }

  private refill(): void {
    this.cost = CONFIG.cost.max;
    this.cooldowns.fill(0);
  }

  setCheat(on: boolean): void {
    this.cheat = on;
    if (on) this.refill();
  }

  canSummon(i: number): boolean {
    const h = HEROES[i];
    return !!h && this.outcome === 'playing' && this.cost >= h.cost && this.cooldowns[i]! <= 0;
  }

  summon(i: number): boolean {
    const h = HEROES[i];
    if (!h || !this.canSummon(i)) {
      this.sfx('denied');
      return false;
    }
    this.cost -= h.cost;
    this.cooldowns[i] = h.cooldown;
    if (h.skill?.type === 'biho') {
      this.units.push(new Biho(h, this));
    } else {
      const u = new Unit(h, 'ally', CONFIG.world.allyBaseX - 20);
      this.units.push(u);
      this.fx.ring(u.x, 4, 6, 34 + h.cost * 4, h.color, 0.4, 5);
    }
    this.sfx('summon');
    return true;
  }

  // ───────────────────────── 웨이브 ─────────────────────────

  private updateWaves(dt: number): void {
    this.waveTimer -= dt;
    if (this.waveTimer <= 0) {
      const wave = this.stage.waves[this.waveIndex + 1];
      if (wave) {
        this.waveIndex++;
        this.waveTimer = wave.duration;
        this.enqueue(wave.groups);
        const last = this.waveIndex === this.waveCount - 1;
        this.announce(`웨이브 ${this.waveIndex + 1}`, last ? '최종 웨이브' : '', false);
        if (last) this.spawnBoss();
      } else {
        this.waveTimer = CONFIG.reinforceInterval;
        this.enqueue(this.stage.reinforcement);
      }
    }
    if (this.enemyBase.hp <= this.enemyBase.maxHp * CONFIG.bossCastleTrigger) this.spawnBoss();

    const due = this.spawnQueue.filter((s) => s.at <= this.time);
    if (due.length) {
      this.spawnQueue = this.spawnQueue.filter((s) => s.at > this.time);
      for (const s of due) this.spawnEnemy(s.enemy);
    }
  }

  private enqueue(groups: readonly SpawnGroup[]): void {
    for (const g of groups) {
      for (let i = 0; i < g.count; i++) this.spawnQueue.push({ at: this.time + (g.delay ?? 0) + i * g.interval, enemy: g.enemy });
    }
  }

  private spawnBoss(): void {
    if (this.bossSpawned) return;
    this.bossSpawned = true;
    this.spawnEnemy(this.stage.boss);
    this.announce('보스 출현', ENEMIES[this.stage.boss].name, true);
    this.fx.shake(6);
    this.sfx('bossWarn');
  }

  spawnEnemy(id: EnemyId): Unit {
    const u = new Unit(ENEMIES[id], 'enemy', CONFIG.world.enemyBaseX + 20, this.stage.hpMul, this.stage.atkMul);
    this.units.push(u);
    return u;
  }

  private announce(text: string, sub: string, boss: boolean): void {
    this.banner = { text, sub, boss, t: boss ? 2.6 : 1.8 };
  }

  private finish(o: Outcome): void {
    this.outcome = o;
    this.banner = null;
    this.projectiles = [];
    const b = o === 'win' ? this.enemyBase : this.allyBase;
    this.fx.shake(16);
    this.fx.burst(b.x, 60, 60, ['#ffd257', '#ff7a2e', '#8b8fa3', '#4b4f63'], 480, { size: 9, life: 1.3 });
    this.fx.ring(b.x, 20, 20, 320, '#ffe9a8', 0.8, 12);
    this.sfx('impact');
    this.sfx(o === 'win' ? 'win' : 'lose');
  }

  // ───────────────────────── 탐색 ─────────────────────────

  baseOf(team: Team): Base {
    return team === 'ally' ? this.allyBase : this.enemyBase;
  }

  nearestFoe(u: Unit, slack = 0): Unit | null {
    let best: Unit | null = null;
    let bestGap = u.def.range + slack;
    for (const o of this.units) {
      if (o.team === u.team || !o.targetable) continue;
      const gap = u.gapTo(o);
      if (gap <= bestGap) {
        best = o;
        bestGap = gap;
      }
    }
    return best;
  }

  mostWounded(u: Unit): Unit | null {
    let best: Unit | null = null;
    let bestRatio = 0.97;
    for (const o of this.units) {
      if (o.team !== u.team || !o.targetable || u.gapTo(o) > u.def.range) continue;
      const r = o.hp / o.maxHp;
      if (r < bestRatio) {
        best = o;
        bestRatio = r;
      }
    }
    return best;
  }

  healerMayAdvance(h: Unit): boolean {
    let front = -Infinity;
    for (const o of this.units) {
      if (o.team === h.team && o.def.attack.kind !== 'heal' && !o.dead) front = Math.max(front, o.x * h.dir);
    }
    return front === -Infinity || h.x * h.dir < front - 70;
  }

  /** 아군 성에 가장 가까운(=최전방) 적의 x */
  frontEnemyX(): number | null {
    let x: number | null = null;
    for (const u of this.units) if (u.team === 'enemy' && u.targetable && (x === null || u.x < x)) x = u.x;
    return x;
  }

  frontAllyX(): number | null {
    let x: number | null = null;
    for (const u of this.units) if (u.team === 'ally' && !u.dead && (x === null || u.x > x)) x = u.x;
    return x;
  }

  foesWithin(team: Team, x: number, radius: number): Unit[] {
    return this.units.filter((o) => o.team !== team && o.targetable && Math.abs(o.x - x) - o.def.radius <= radius);
  }

  /** reach 안에서 반경 radius 에 적이 가장 많이 모인 적의 x */
  densestEnemyX(x: number, reach: number, radius: number): number | null {
    let bestX: number | null = null;
    let bestN = 0;
    for (const c of this.foesWithin('ally', x, reach)) {
      const n = this.foesWithin('ally', c.x, radius).length;
      if (n > bestN) {
        bestN = n;
        bestX = c.x;
      }
    }
    return bestX;
  }

  // ───────────────────────── 전투 ─────────────────────────

  damageUnit(t: Unit, raw: number, kind: DamageKind, opts: { crit?: boolean } = {}): void {
    if (!t.targetable) return;
    let dmg = kind === 'burn' ? raw : (raw * 100) / (100 + t.def.def);
    if (kind === 'projectile' && t.def.skill?.type === 'guard') dmg *= 1 - t.def.skill.projectileReduction;
    dmg = Math.max(1, Math.round(dmg));

    const absorbed = Math.min(t.shield, dmg);
    t.shield -= absorbed;
    t.hp -= dmg - absorbed;
    t.hitFlash = kind === 'burn' ? t.hitFlash : 0.11;
    this.fx.text(t.x, t.height + 6, String(dmg), opts.crit ? 'crit' : t.team === 'ally' ? 'allyDamage' : 'damage');
    if (kind !== 'burn') {
      this.fx.burst(t.x, t.height * 0.5, 3, ['#fff3c9', '#ffc86b'], 130, { size: 3, life: 0.25 });
      this.sfx('hit');
    }
    if (t.hp <= 0) this.kill(t);
  }

  private kill(t: Unit): void {
    t.hp = 0;
    t.dead = true;
    this.fx.burst(t.x, t.height * 0.4, 12, t.team === 'enemy' ? ['#5d4a78', '#8a6fae', '#2f2540'] : ['#dfe7ff', '#9db1e8', '#6c7fb8'], 190, { size: 6, life: 0.6, g: 100 });
    if (t.team !== 'enemy') return;
    this.kills++;
    const def = ENEMIES[t.def.id as EnemyId];
    this.addCost(def.bounty);
    this.fx.text(t.x, t.height + 48, `+${def.bounty}`, 'cost');
    if (def.boss) {
      this.fx.shake(12);
      this.fx.ring(t.x, 10, 20, 260, '#ffd257', 0.7, 10);
      this.sfx('explode');
    }
  }

  healUnit(t: Unit, amount: number): void {
    const v = Math.round(Math.min(amount, t.maxHp - t.hp));
    if (v <= 0 || t.dead) return;
    t.hp += v;
    this.fx.text(t.x, t.height + 8, `+${v}`, 'heal');
    this.fx.burst(t.x, t.height * 0.5, 5, ['#b8ffca', '#7dff9a'], 80, { g: -80, size: 4 });
    this.sfx('heal');
  }

  damageBase(b: Base, raw: number): void {
    const dmg = Math.max(1, Math.round(raw));
    b.hp = Math.max(0, b.hp - dmg);
    b.hitFlash = 0.1;
    this.fx.text(b.x, 110, String(dmg), b.team === 'ally' ? 'allyDamage' : 'damage');
    this.fx.burst(b.x, 40, 4, ['#b9bdd0', '#7d8196'], 160, { size: 5 });
    this.sfx('baseHit');
  }

  shoot(u: Unit, target: Unit | Base, opts: ShotOpts): void {
    this.projectiles.push(new Projectile(u.team, u.def.attack, u.atk, u.x + u.facing * 14, u.height * 0.55, u.lane, target, opts));
    this.sfx('shoot');
  }

  private resolveHit(p: Projectile): void {
    p.done = true;
    const { splash, slow, burn } = p.attack;
    const dmg = p.atk * p.opts.mult;
    const hit = (u: Unit): void => {
      this.damageUnit(u, dmg, 'projectile', { crit: p.opts.crit });
      if (u.dead) return;
      if (slow) u.applySlow(slow);
      if (burn) u.applyBurn(p.atk * burn.dps, burn.duration);
      if (p.opts.stun) {
        u.applyStun(p.opts.stun);
        this.fx.text(u.x, u.height + 22, '빙결', 'status');
      }
    };
    if (splash) {
      this.fx.splash(p.x, p.y, splash, p.look);
      for (const u of this.foesWithin(p.team, p.x, splash)) hit(u);
      this.sfx(p.look === 'ice' ? 'freeze' : 'explode');
    } else if (p.target instanceof Unit) {
      hit(p.target);
    }
    if (p.target instanceof Base) this.damageBase(p.target, dmg);
  }

  /** 전방 범위 내 모든 적을 동시에 타격 */
  cleave(u: Unit, baseInReach: boolean): void {
    const { attack, range } = u.def;
    for (const o of this.foesWithin(u.team, u.x, range + u.def.radius)) {
      if ((o.x - u.x) * u.facing < -30) continue;
      this.damageUnit(o, u.atk, 'melee');
      if (o.dead) continue;
      if (attack.knockback) o.knockback(attack.knockback, u.facing);
      if (attack.burn) o.applyBurn(u.atk * attack.burn.dps, attack.burn.duration);
    }
    if (baseInReach) this.damageBase(this.baseOf(u.team === 'ally' ? 'enemy' : 'ally'), u.atk);

    const kind = attack.fx ?? 'slash';
    const color = kind === 'claw' ? '#ffd257' : kind === 'breath' ? (u.team === 'ally' ? '#ff9a3c' : '#b05cff') : u.team === 'ally' ? '#fff3b8' : '#ff9a86';
    const size = kind === 'breath' ? range + 30 : range + 25;
    this.fx.slash(u.x + u.facing * u.def.radius, u.height * 0.55, u.facing, size, kind, color, kind === 'breath' ? 0.38 : 0.26);
    this.sfx(kind === 'claw' ? 'claw' : kind === 'breath' ? 'explode' : 'hit');
    if (u.team === 'enemy') this.fx.shake(3.5);
  }

  quake(u: Unit, s: Extract<SkillDef, { type: 'quake' }>): void {
    for (const o of this.foesWithin(u.team, u.x, s.radius)) {
      this.damageUnit(o, u.atk * (s.mult - 1), 'magic', { crit: true });
      if (o.dead) continue;
      o.knockback(s.knockback, u.dir);
      o.applyStun(s.stun);
    }
    this.fx.ring(u.x, 4, 20, s.radius, '#ff6b4a', 0.5, 11);
    this.fx.burst(u.x, 6, 20, ['#a98b62', '#6b5638', '#ff8a5c'], 320, { size: 6, life: 0.7, g: 700 });
    this.fx.shake(8);
    this.sfx('quake');
  }

  holyNova(u: Unit, s: Extract<SkillDef, { type: 'holyNova' }>): void {
    for (const o of this.foesWithin(u.team, u.x, s.radius)) this.damageUnit(o, u.atk * s.mult, 'magic', { crit: true });
    for (const a of this.units) {
      if (a.team === u.team && a.targetable && Math.abs(a.x - u.x) <= s.radius) this.healUnit(a, u.atk * s.healRatio);
    }
    this.fx.ring(u.x, 30, 20, s.radius, '#fff6cf', 0.55, 9, false);
    this.fx.burst(u.x, 40, 18, ['#fff6cf', '#ffd45c'], 260, { g: -40, size: 5 });
    this.sfx('nova');
  }
}

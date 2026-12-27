import { ARMOR_MUL, BASE_UPGRADES, FIELD, LANE_H, LANES, SKILLS, formOf, levelMul } from '../data/config';
import { ZOMBIES } from '../data/enemies';
import { HEROES, SUPERS } from '../data/heroes';
import type { BihoSkill, SuperDef, Team, UnitDef, ZombieLook } from '../data/types';
import { CURVE, makeStage, type StageDef } from '../data/waves';
import { Base } from '../entities/Base';
import { Biho } from '../entities/Biho';
import { Projectile } from '../entities/Projectile';
import { Unit } from '../entities/Unit';
import type { SfxName } from '../utils/audio';
import { Effects } from './Effects';
import type { SaveData } from './Save';

export type Outcome = 'playing' | 'win' | 'lose';
export type DamageKind = 'melee' | 'shot' | 'blast' | 'burn';
export interface Loadout { save: SaveData; heroes: boolean[]; skills: boolean[]; supers: number[] }

const MOUSE: UnitDef = {
  id: 'mouse', name: '생쥐 창병', look: 'mouse', hp: 1, atk: 0.09, armor: 'light', type: 'melee',
  interval: 1.1, range: 30, speed: 0, body: 10, size: 0.8, resist: 1, attack: { kind: 'melee' },
};

/** 한 스테이지의 전투 시뮬레이션. DOM/Canvas 에 의존하지 않음 */
export class World {
  readonly stage: StageDef;
  readonly allyBase: Base;
  readonly enemyBase: Base;
  readonly fx = new Effects();
  units: Unit[] = [];
  projectiles: Projectile[] = [];
  /** 불바다가 타오르는 라인별 남은 시간 */
  fires = Array.from({ length: LANES }, () => ({ t: 0, dps: 0 }));
  meteors: { x: number; lane: number; t: number; dmg: number }[] = [];

  potion: number;
  readonly potionMax: number;
  readonly potionRegen: number;
  cooldowns = HEROES.map(() => 0);
  skillCd = SKILLS.map(() => 0);
  supersLeft: number[];
  cheat = false;

  time = 0;
  waveIndex = -1;
  outcome: Outcome = 'playing';
  kills = 0;
  food = 0;
  banner: { text: string; boss: boolean; t: number } | null = null;
  bossSpawned = false;
  skyHeight = 420;

  private waveTimer = 1.5;
  private queue: { at: number; zombie: ZombieLook; lane: number }[] = [];
  private loops = 0;

  constructor(stageIndex: number, readonly load: Loadout, readonly sfx: (n: SfxName) => void = () => {}) {
    this.stage = makeStage(stageIndex);
    const up = (i: number): number => BASE_UPGRADES[i]!.value(load.save.baseLv[i]!);
    this.potionMax = up(0);
    this.potionRegen = up(1);
    this.potion = Math.min(this.potionMax, 30);
    this.allyBase = new Base('ally', FIELD.allyBaseX, up(2));
    this.enemyBase = new Base('enemy', FIELD.enemyBaseX, this.stage.enemyBaseHp);
    this.supersLeft = [...load.supers];
    for (let l = 0; l < LANES; l++) this.units.push(new Unit(MOUSE, 'ally', FIELD.guardX, l, { hpMul: up(3), atkMul: up(3), fixed: true }));
  }

  laneY(lane: number): number { return LANE_H * (lane + 0.5) + 14; }
  get waveCount(): number { return this.stage.waves.length; }

  update(dt: number): void {
    this.fx.update(dt);
    if (this.banner && (this.banner.t -= dt) <= 0) this.banner = null;
    for (const b of [this.allyBase, this.enemyBase]) b.hitFlash = Math.max(0, b.hitFlash - dt);
    if (this.outcome !== 'playing') return;
    this.time += dt;
    this.potion = Math.min(this.potionMax, this.potion + this.potionRegen * dt);
    this.cooldowns = this.cooldowns.map((c) => Math.max(0, c - dt));
    this.skillCd = this.skillCd.map((c) => Math.max(0, c - dt));
    if (this.cheat) this.refill();
    this.updateWaves(dt);
    this.updateHazards(dt);
    for (const u of this.units) if (!u.dead) u.update(this, dt);
    for (const p of this.projectiles) this.updateProjectile(p, dt);
    this.projectiles = this.projectiles.filter((p) => !p.done);
    this.units = this.units.filter((u) => !u.dead);
    if (this.enemyBase.hp <= 0) this.finish('win');
    else if (this.allyBase.hp <= 0) this.finish('lose');
  }

  // ───────────── 소환 / 스킬 ─────────────

  private refill(): void {
    this.potion = this.potionMax;
    this.cooldowns.fill(0);
    this.skillCd.fill(0);
  }

  setCheat(on: boolean): void {
    this.cheat = on;
    if (on) this.refill();
  }

  heroCost(i: number): number { return this.cheat ? 0 : HEROES[i]!.cost; }

  canSummon(i: number): boolean {
    return this.outcome === 'playing' && !!this.load.heroes[i] && this.potion >= this.heroCost(i) && this.cooldowns[i]! <= 0;
  }

  summon(i: number, lane: number): boolean {
    if (!this.canSummon(i)) {
      this.sfx('denied');
      return false;
    }
    const h = HEROES[i]!;
    this.potion -= this.heroCost(i);
    this.cooldowns[i] = h.cooldown;
    const lv = this.load.save.heroLv[i]!;
    const o = { hpMul: levelMul(lv), atkMul: levelMul(lv), form: formOf(lv) };
    if (h.biho) this.units.push(new Biho(h, this, lane, o));
    else {
      this.units.push(new Unit(h, 'ally', FIELD.allyBaseX - 10, lane, o));
      this.fx.burst(FIELD.allyBaseX, this.laneY(lane), 8, 8, ['#ffffff', '#d9f4ff'], 110, { size: 6, life: 0.4 });
    }
    this.sfx('summon');
    return true;
  }

  summonSuper(slot: number, lane: number): boolean {
    const id = this.supersLeft[slot];
    if (id === undefined || id < 0 || this.outcome !== 'playing') {
      this.sfx('denied');
      return false;
    }
    if (!this.cheat) this.supersLeft[slot] = -1;
    const s = SUPERS[id]!;
    const m = levelMul(this.load.save.superLv[id]!) * 1.5;
    this.units.push(new Unit(s, 'ally', FIELD.allyBaseX, lane, { hpMul: m, atkMul: m, form: 4, burst: s.burst }));
    this.fx.ring(FIELD.allyBaseX, this.laneY(lane), 4, 10, 160, '#ffd257', 0.7, 10);
    this.announce(`${s.name} 등장!`, false);
    this.fx.shake(6);
    this.sfx('nova');
    return true;
  }

  canCast(i: number): boolean { return this.outcome === 'playing' && !!this.load.skills[i] && this.skillCd[i]! <= 0; }

  castSkill(i: number, lane: number): boolean {
    if (!this.canCast(i)) {
      this.sfx('denied');
      return false;
    }
    const s = SKILLS[i]!;
    this.skillCd[i] = s.cooldown;
    const dmg = s.dmg * levelMul(this.load.save.skillLv[i]!);
    const x = this.frontZombieX(lane);
    if (s.id === 'fire') {
      this.fires[lane] = { t: 4, dps: dmg };
      this.sfx('explode');
    } else if (s.id === 'burst') {
      this.blast('ally', x ?? FIELD.width / 2, lane, 70, dmg, { stun: 1.2, knock: 30, sameLane: true });
      this.fx.explosion(x ?? FIELD.width / 2, this.laneY(lane), 70, 'light');
      this.fx.shake(5);
      this.sfx('explode');
    } else {
      this.meteors.push({ x: this.densestInLane(lane) ?? FIELD.width / 2, lane, t: 0.7, dmg });
      this.sfx('dive');
    }
    return true;
  }

  private updateHazards(dt: number): void {
    this.fires.forEach((f, lane) => {
      if (f.t <= 0) return;
      f.t -= dt;
      for (const u of this.units) if (u.team === 'enemy' && u.targetable && u.covers(lane)) u.applyBurn(f.dps, 0.6);
    });
    for (const m of this.meteors) {
      m.t -= dt;
      if (m.t > 0) continue;
      this.blast('ally', m.x, m.lane, 135, m.dmg, { knock: 70, stun: 0.6 });
      this.fx.explosion(m.x, this.laneY(m.lane), 135, 'fire');
      this.fx.shake(13);
      this.sfx('impact');
    }
    this.meteors = this.meteors.filter((m) => m.t > 0);
  }

  // ───────────── 웨이브 ─────────────

  private updateWaves(dt: number): void {
    this.waveTimer -= dt;
    if (this.waveTimer <= 0) {
      const { waves } = this.stage;
      const next = this.waveIndex + 1;
      // 준비된 웨이브가 끝나면 마지막 두 웨이브를 반복하며 점점 늘어남
      const wave = waves[next] ?? waves[waves.length - 1 - (this.loops % 2)]!;
      if (next < waves.length) this.waveIndex = next;
      else this.loops++;
      this.waveTimer = Math.max(8, wave.duration - this.loops * 0.5);
      for (const s of wave.spawns) this.queue.push({ at: this.time + s.t, zombie: s.zombie, lane: s.lane });
      if (wave.label) this.announce(wave.label, false);
      if (next === waves.length - 1) this.spawnBoss();
    }
    if (this.enemyBase.hp <= this.enemyBase.maxHp * 0.5) this.spawnBoss();
    if (this.queue.some((s) => s.at <= this.time)) {
      for (const s of this.queue) if (s.at <= this.time) this.spawnZombie(s.zombie, s.lane);
      this.queue = this.queue.filter((s) => s.at > this.time);
    }
  }

  private spawnBoss(): void {
    if (this.bossSpawned || !this.stage.boss) return;
    this.bossSpawned = true;
    this.spawnZombie(this.stage.boss, 1 + Math.round(Math.random()));
    this.announce(ZOMBIES[this.stage.boss].name, true);
    this.fx.shake(6);
    this.sfx('bossWarn');
  }

  spawnZombie(id: ZombieLook, lane: number): Unit {
    const d = ZOMBIES[id];
    const u = new Unit(d, 'enemy', FIELD.enemyBaseX + 10, lane, { hpMul: this.stage.hpMul, atkMul: this.stage.atkMul, boss: d.boss });
    this.units.push(u);
    return u;
  }

  private announce(text: string, boss: boolean): void { this.banner = { text, boss, t: boss ? 2.4 : 1.6 }; }

  private finish(o: Outcome): void {
    this.outcome = o;
    this.banner = null;
    this.projectiles = [];
    const b = o === 'win' ? this.enemyBase : this.allyBase;
    this.fx.shake(16);
    for (let l = 0; l < LANES; l++) this.fx.explosion(b.x, this.laneY(l), 90, 'fire');
    this.sfx('impact');
    this.sfx(o === 'win' ? 'win' : 'lose');
  }

  // ───────────── 탐색 ─────────────

  private foeBase(t: Team): Base { return t === 'ally' ? this.enemyBase : this.allyBase; }

  baseInReach(u: Unit, slack = 0): boolean {
    return (this.foeBase(u.team).x - u.x) * u.dir - u.def.body <= u.def.range + slack;
  }

  /** 근접 유닛은 공중 유닛을 때릴 수 없음(보스·슈퍼히어로·비호 제외) */
  private canHit(u: Unit, o: Unit): boolean {
    return !o.flying || u.def.type !== 'melee' || u.boss || u.form === 4 || u instanceof Biho || o.boss;
  }

  nearestFoe(u: Unit, slack = 0): Unit | null {
    let best: Unit | null = null;
    let bestGap = u.def.range + slack;
    for (const o of this.units) {
      if (o.team === u.team || !o.targetable || !(o.covers(u.lane) || u.covers(o.lane)) || !this.canHit(u, o)) continue;
      // 이미 지나친 적은 바로 옆에 있을 때만 상대
      if ((o.x - u.x) * u.dir < -(u.def.body + o.def.body + 6)) continue;
      const gap = u.gapTo(o);
      if (gap <= bestGap) {
        best = o;
        bestGap = gap;
      }
    }
    return best;
  }

  frontZombieX(lane?: number): number | null {
    let x: number | null = null;
    for (const u of this.units) if (u.team === 'enemy' && u.targetable && (lane === undefined || u.covers(lane)) && (x === null || u.x < x)) x = u.x;
    return x;
  }

  frontAllyX(): number | null {
    let x: number | null = null;
    for (const u of this.units) if (u.team === 'ally' && !u.dead && !u.fixed && (x === null || u.x > x)) x = u.x;
    return x;
  }

  /** 라인 간격까지 포함한 거리 안의 적 */
  foesNear(team: Team, x: number, lane: number, r: number): Unit[] {
    return this.units.filter((o) => {
      if (o.team === team || !o.targetable) return false;
      const dl = Math.max(0, Math.abs(o.lane - lane) - (o.boss ? 1 : 0)) * LANE_H;
      return Math.hypot(Math.max(0, Math.abs(o.x - x) - o.def.body), dl) <= r;
    });
  }

  densestSpot(x: number, lane: number, reach: number, r: number): { x: number; lane: number } | null {
    let best: { x: number; lane: number } | null = null;
    let n = 0;
    for (const c of this.foesNear('ally', x, lane, reach)) {
      const k = this.foesNear('ally', c.x, c.lane, r).length;
      if (k > n) {
        n = k;
        best = { x: c.x, lane: c.lane };
      }
    }
    return best;
  }

  private densestInLane(lane: number): number | null {
    let best: number | null = null;
    let n = 0;
    for (const c of this.units) {
      if (c.team !== 'enemy' || !c.covers(lane) || !c.targetable) continue;
      const k = this.foesNear('ally', c.x, lane, 135).length;
      if (k > n) {
        n = k;
        best = c.x;
      }
    }
    return best;
  }

  // ───────────── 전투 ─────────────

  /** 공격의 타격 순간. 무언가 맞혔으면 true */
  strike(u: Unit, mult: number): boolean {
    const { attack, range } = u.def;
    const foe = this.nearestFoe(u, 22);
    const reach = !u.fixed && this.baseInReach(u, 5);
    if (!foe && !reach) return false;
    const base = this.foeBase(u.team);
    const y = this.laneY(u.lane);

    if (attack.kind === 'melee' || attack.kind === 'cleave') {
      const targets = attack.kind === 'melee' ? (foe ? [foe] : []) : this.units.filter((o) =>
        o.team !== u.team && o.targetable && (o.covers(u.lane) || u.covers(o.lane)) && this.canHit(u, o) && u.gapTo(o) <= range + 8 && (o.x - u.x) * u.facing > -20);
      for (const o of targets) {
        this.damageUnit(o, u.atk * mult, 'melee', mult > 1);
        if (attack.knockback) o.knockback(attack.knockback * (mult > 1 ? 3 : 1), u.facing);
      }
      if (!targets.length && reach) this.damageBase(base, u.atk * mult, u.lane);
      const claw = u instanceof Biho;
      if (claw || u.boss || u.form === 4 || attack.kind === 'cleave') {
        this.fx.slash(u.x + u.facing * u.def.body, y, u.height * 0.5, u.facing, range + 26, claw ? 'claw' : 'slash', claw ? '#ffd257' : u.team === 'ally' ? '#fff3b8' : '#ffb0a0');
      }
      if (claw) this.sfx('claw');
      if (u.boss) this.fx.shake(5);
      return true;
    }

    this.projectiles.push(new Projectile(u.team, attack, u.atk * mult, u.facing, u.x + u.facing * (u.def.body + 8), u.boss ? 60 : 24 * u.def.size + u.alt, u.lane, foe, base, range + 60, u.form));
    this.sfx(attack.projectile === 'cannonball' || attack.projectile === 'rocket' ? 'cannon' : attack.projectile === 'bolt' || attack.projectile === 'laser' ? 'zap' : 'shoot');
    return true;
  }

  private updateProjectile(p: Projectile, dt: number): void {
    const end = p.update(dt);
    if (p.attack.kind === 'pierce') {
      for (const u of this.units) {
        if (u.team === p.team || !u.targetable || !u.covers(p.lane) || p.hitSet.has(u) || Math.abs(u.x - p.x) > u.def.body + 10) continue;
        p.hitSet.add(u);
        this.damageUnit(u, p.atk, 'shot');
      }
      if ((p.x - p.base.x) * p.dir >= 0) {
        this.damageBase(p.base, p.atk, p.lane);
        p.done = true;
      } else if (end) p.done = true;
      return;
    }
    if (!end) return;
    p.done = true;
    if (p.attack.kind === 'splash') {
      const r = p.attack.radius ?? 60;
      this.blast(p.team, p.x, p.lane, r, p.atk, { knock: p.attack.knockback });
      this.fx.explosion(p.x, this.laneY(p.lane), r, p.look === 'breath' ? (p.form === 4 ? 'fire' : 'ice') : 'fire');
      this.sfx(p.look === 'breath' ? 'freeze' : 'explode');
    } else if (p.target) this.damageUnit(p.target, p.atk, 'shot');
    if (!p.target) this.damageBase(p.base, p.atk, p.lane);
  }

  private blast(team: Team, x: number, lane: number, r: number, dmg: number, o: { knock?: number; stun?: number; sameLane?: boolean } = {}): void {
    for (const u of this.foesNear(team, x, lane, r)) {
      if (o.sameLane && !u.covers(lane)) continue;
      this.damageUnit(u, dmg, 'blast');
      if (u.dead) continue;
      if (o.knock) u.knockback(o.knock, team === 'ally' ? 1 : -1);
      if (o.stun) u.applyStun(o.stun);
    }
  }

  damageUnit(t: Unit, raw: number, kind: DamageKind, crit = false): void {
    if (!t.targetable) return;
    const m = ARMOR_MUL[t.def.armor];
    const dmg = Math.max(1, Math.round(raw * (kind === 'melee' || kind === 'shot' ? m : (1 + m) / 2)));
    const absorbed = Math.min(t.shield, dmg);
    t.shield -= absorbed;
    t.hp -= dmg - absorbed;
    if (kind !== 'burn') t.hitFlash = 0.11;
    const y = this.laneY(t.lane);
    this.fx.text(t.x, y, Math.min(t.height, 120) + 4, String(dmg), crit ? 'crit' : t.team === 'ally' ? 'allyDamage' : 'damage');
    if (kind !== 'burn') {
      this.fx.burst(t.x, y, t.height * 0.5, 3, t.team === 'enemy' ? ['#8fd14a', '#5f9e2f'] : ['#fff3c9', '#ffc86b'], 130, { size: 4, life: 0.3 });
      this.sfx('hit');
    }
    if (t.hp <= 0) this.kill(t);
  }

  private kill(t: Unit): void {
    t.hp = 0;
    t.dead = true;
    const y = this.laneY(t.lane);
    this.fx.burst(t.x, y, t.height * 0.4, t.boss ? 40 : 10, t.team === 'enemy' ? ['#7fae3f', '#4d6b7a', '#2f4150'] : ['#ffffff', '#dfe7ff'], t.boss ? 300 : 170, { size: t.boss ? 10 : 6, life: 0.6 });
    this.fx.poof(t.x, y, t.boss ? 60 : 24);
    if (t.team !== 'enemy') return;
    this.kills++;
    const f = Math.round(ZOMBIES[t.def.id as ZombieLook].food * CURVE.atkWorld ** this.stage.world);
    this.food += f;
    this.fx.text(t.x, y, 30, `+${f}`, 'food');
    if (t.boss) {
      this.fx.shake(14);
      this.fx.explosion(t.x, y, 140, 'fire');
      this.sfx('impact');
    }
  }

  heal(t: Unit, amount: number): void {
    const v = Math.round(Math.min(amount, t.maxHp - t.hp));
    if (v <= 0 || t.dead) return;
    t.hp += v;
    this.fx.text(t.x, this.laneY(t.lane), t.height + 6, `+${v}`, 'heal');
  }

  private damageBase(b: Base, raw: number, lane: number): void {
    const dmg = Math.max(1, Math.round(raw));
    b.hp = Math.max(0, b.hp - dmg);
    b.hitFlash = 0.1;
    const y = this.laneY(lane);
    this.fx.text(b.x, y, 50, String(dmg), b.team === 'ally' ? 'allyDamage' : 'damage');
    this.fx.burst(b.x, y, 26, 4, b.team === 'ally' ? ['#b07a45', '#7d4e2a'] : ['#aab3c4', '#6c7688'], 160, { size: 6 });
    this.sfx('baseHit');
  }

  superBurst(u: Unit, b: SuperDef['burst']): void {
    const y = this.laneY(u.lane);
    for (const o of this.foesNear(u.team, u.x, u.lane, b.radius)) {
      this.damageUnit(o, u.atk * b.mult, 'blast', true);
      if (o.dead) continue;
      if (b.effect === 'stun') o.applyStun(1.4);
      if (b.effect === 'knock') o.knockback(110, u.dir);
      if (b.effect === 'burn') o.applyBurn(u.atk * 0.4, 3);
      if (b.effect === 'slow') o.applySlow({ move: 0.5, attack: 0.4, duration: 3 });
    }
    if (b.effect === 'heal') for (const a of this.units) if (a.team === u.team && Math.abs(a.x - u.x) <= b.radius) this.heal(a, u.atk * 1.6);
    const color = { stun: '#ffe75c', knock: '#ffffff', burn: '#ff7a2e', slow: '#7fd8ff', heal: '#7dff9a' }[b.effect];
    this.fx.ring(u.x, y, 6, 20, b.radius, color, 0.55, 12);
    this.fx.ring(u.x, y, 6, 10, b.radius * 0.7, '#ffffff', 0.45, 6);
    if (b.effect === 'burn') this.fx.explosion(u.x + u.dir * 60, y, 110, 'fire');
    this.fx.shake(7);
    this.sfx('quake');
  }

  // ───────────── 비호 ─────────────

  bihoSlam(u: Biho, s: { radius: number; mult: number; knockback: number }, stun: number): void {
    for (const o of this.foesNear('ally', u.x, u.lane, s.radius)) {
      this.damageUnit(o, u.atk * s.mult, 'blast', true);
      if (o.dead) continue;
      o.knockback(s.knockback, 1);
      if (stun) o.applyStun(stun, true);
    }
    if (Math.abs(this.enemyBase.x - u.x) <= s.radius) this.damageBase(this.enemyBase, u.atk * s.mult, u.lane);
    const y = this.laneY(u.lane);
    this.fx.shake(stun ? 14 : 9);
    this.fx.ring(u.x, y, 4, 20, s.radius, '#ffe9a8', 0.5, 12);
    this.fx.ring(u.x, y, 4, 10, s.radius * 0.72, '#ff9d2e', 0.62, 8);
    this.fx.burst(u.x, y, 6, stun ? 30 : 20, ['#ffd257', '#ff9d2e', '#a98b62', '#6b5638'], stun ? 380 : 300, { size: 7, life: 0.7, g: 700 });
    this.sfx('impact');
  }

  bihoRoar(u: Biho, r: BihoSkill['roar'], alt: number): void {
    const y = this.laneY(u.lane);
    for (const o of this.foesNear('ally', u.x, u.lane, r.radius)) {
      o.applySlow(r.slow);
      this.fx.text(o.x, this.laneY(o.lane), Math.min(120, o.height) + 14, '위압', 'status');
    }
    for (let i = 0; i < 3; i++) this.fx.ring(u.x, y, alt + 34, 20 + i * 24, r.radius * (0.6 + i * 0.15), i === 1 ? '#fff2c2' : '#ffb52e', 0.5 + i * 0.12, 7 - i, false);
    this.fx.shake(4);
    this.sfx('roar');
  }
}

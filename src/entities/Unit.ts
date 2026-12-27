import type { SlowDef, Team, UnitDef } from '../data/types';
import type { World } from '../engine/World';
import { CONFIG } from '../data/config';
import { clamp, rand } from '../utils/math';
import type { Base } from './Base';

export type DamageKind = 'melee' | 'projectile' | 'magic' | 'burn';

const KNOCK_DECAY = 8;
let nextId = 1;

export class Unit {
  readonly id = nextId++;
  readonly maxHp: number;
  readonly atk: number;
  readonly dir: 1 | -1;
  /** 겹쳐 보이지 않도록 하는 시각적 깊이. 판정에는 영향 없음 */
  lane: number;
  hp: number;
  shield = 0;
  /** 지면으로부터의 높이 */
  alt = 0;
  facing: 1 | -1;
  dead = false;
  /** 무적이면 적의 타겟에서도 제외(어그로 해제) */
  invulnerable = false;

  attackCd = 0;
  /** 0 = 대기, 0~1 = 공격 모션 진행도 */
  attackAnim = 0;
  attackCount = 0;
  moving = false;
  animT = rand(0, 10);
  hitFlash = 0;
  stun = 0;
  slows: SlowDef[] = [];
  burnDps = 0;
  burnT = 0;

  private animDur = 0.4;
  private struck = false;
  private knockV = 0;
  private burnTick = 0;
  private ambushReady = true;

  constructor(readonly def: UnitDef, readonly team: Team, public x: number, hpMul = 1, atkMul = 1) {
    this.maxHp = Math.round(def.hp * hpMul);
    this.hp = this.maxHp;
    this.atk = def.atk * atkMul;
    this.dir = team === 'ally' ? 1 : -1;
    this.facing = this.dir;
    this.lane = rand(-16, 22);
  }

  get targetable(): boolean {
    return !this.dead && !this.invulnerable;
  }

  /** 여러 둔화가 겹치면 가장 강한 것만 적용 */
  get moveMul(): number {
    return 1 - this.slows.reduce((m, s) => Math.max(m, s.move), 0);
  }

  get attackMul(): number {
    return 1 - this.slows.reduce((m, s) => Math.max(m, s.attack), 0);
  }

  get height(): number {
    return 62 * this.def.size;
  }

  gapTo(o: Unit): number {
    return Math.abs(o.x - this.x) - this.def.radius - o.def.radius;
  }

  gapToBase(b: Base): number {
    return Math.max(0, (b.x - this.x) * this.dir - this.def.radius);
  }

  knockback(distance: number, dir: number): void {
    const d = distance * (1 - this.def.resist);
    if (d > 1) this.knockV = d * KNOCK_DECAY * dir;
  }

  /** 군중제어. 저항이 높아도 최소 일부 시간은 적용됨. pierce 면 저항을 무시 */
  applyStun(sec: number, pierce = false): void {
    const t = pierce ? sec : sec * (1 - this.def.resist * 0.7);
    this.stun = Math.max(this.stun, t);
    // 아직 타격 전인 공격 모션은 취소
    if (this.attackAnim > 0 && !this.struck) this.attackAnim = 0;
  }

  applySlow(s: SlowDef): void {
    this.slows.push({ ...s });
  }

  applyBurn(dps: number, dur: number): void {
    this.burnDps = Math.max(this.burnT > 0 ? this.burnDps : 0, dps);
    this.burnT = Math.max(this.burnT, dur);
  }

  update(w: World, dt: number): void {
    this.updateStatus(w, dt);
    if (this.dead) return;
    if (this.stun > 0) {
      this.moving = false;
      return;
    }
    this.act(w, dt);
  }

  protected updateStatus(w: World, dt: number): void {
    this.animT += dt * (this.stun > 0 ? 0 : this.moveMul);
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.stun = Math.max(0, this.stun - dt);
    if (this.slows.length) {
      for (const s of this.slows) s.duration -= dt;
      this.slows = this.slows.filter((s) => s.duration > 0);
    }
    if (this.burnT > 0) {
      this.burnT -= dt;
      this.burnTick += dt;
      if (this.burnTick >= 0.5) {
        this.burnTick -= 0.5;
        w.damageUnit(this, this.burnDps * 0.5, 'burn');
      }
    }
    if (this.knockV !== 0) {
      this.x += this.knockV * dt;
      this.knockV *= Math.exp(-KNOCK_DECAY * dt);
      if (Math.abs(this.knockV) < 4) this.knockV = 0;
    }
    this.x = clamp(this.x, CONFIG.world.allyBaseX - 30, CONFIG.world.enemyBaseX + 30);
  }

  protected act(w: World, dt: number): void {
    this.attackCd = Math.max(0, this.attackCd - dt * this.attackMul);
    if (this.attackAnim > 0) {
      this.moving = false;
      this.attackAnim += (dt * this.attackMul) / this.animDur;
      if (!this.struck && this.attackAnim >= 0.5) {
        this.struck = true;
        this.strike(w);
      }
      if (this.attackAnim >= 1) this.attackAnim = 0;
      return;
    }

    const healTarget = this.def.attack.kind === 'heal' ? w.mostWounded(this) : null;
    const target = healTarget ?? w.nearestFoe(this);
    const base = w.baseOf(this.team === 'ally' ? 'enemy' : 'ally');
    if (target || this.gapToBase(base) <= this.def.range) {
      this.moving = false;
      this.facing = target && target !== this ? (target.x >= this.x ? 1 : -1) : this.dir;
      if (this.attackCd <= 0) {
        this.attackCd = this.def.attackInterval;
        this.animDur = Math.min(0.5, this.def.attackInterval * 0.65);
        this.attackAnim = 0.001;
        this.struck = false;
      }
      return;
    }

    this.facing = this.dir;
    // 힐러는 전투원보다 앞서 나가지 않음
    if (this.def.attack.kind === 'heal' && !w.healerMayAdvance(this)) {
      this.moving = false;
      return;
    }
    this.moving = true;
    this.x += this.dir * this.def.speed * this.moveMul * dt;
  }

  /** 공격 모션의 타격 순간. 대상은 이 시점에 다시 판정 */
  private strike(w: World): void {
    const { attack, skill, range } = this.def;
    this.attackCount++;

    if (attack.kind === 'heal') {
      const t = w.mostWounded(this);
      if (t) {
        w.healUnit(t, this.atk * (attack.healRatio ?? 1));
        return;
      }
    }

    const foe = w.nearestFoe(this, 25);
    const foeBase = w.baseOf(this.team === 'ally' ? 'enemy' : 'ally');
    const baseInReach = this.gapToBase(foeBase) <= range + 5;
    if (!foe && !baseInReach) return;

    if (attack.kind === 'cleave') {
      w.cleave(this, baseInReach);
      if (skill?.type === 'quake' && this.attackCount % skill.every === 0) w.quake(this, skill);
      if (skill?.type === 'holyNova' && this.attackCount % skill.every === 0) w.holyNova(this, skill);
      return;
    }

    if (attack.kind === 'single') {
      if (foe) {
        const ambush = skill?.type === 'ambush' && this.ambushReady;
        const mult = ambush && skill?.type === 'ambush' ? skill.mult : 1;
        if (ambush) this.ambushReady = false;
        w.damageUnit(foe, this.atk * mult, 'melee', { crit: ambush });
        w.fx.slash(foe.x, foe.height * 0.5, this.facing, ambush ? 46 : 24, 'slash', ambush ? '#d9b3ff' : '#ffffff');
        if (attack.knockback) foe.knockback(attack.knockback, this.facing);
        if (foe.dead) this.ambushReady = true;
      } else {
        w.damageBase(foeBase, this.atk);
      }
      return;
    }

    // projectile, 그리고 회복 대상이 없는 힐러의 약한 공격
    const power = skill?.type === 'powerShot' && this.attackCount % skill.every === 0;
    const freeze = skill?.type === 'deepFreeze' && this.attackCount % skill.every === 0;
    w.shoot(this, foe ?? foeBase, {
      mult: power && skill?.type === 'powerShot' ? skill.mult : 1,
      crit: power,
      stun: freeze && skill?.type === 'deepFreeze' ? skill.stun : 0,
    });
  }
}

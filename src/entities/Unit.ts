import { FIELD } from '../data/config';
import type { Slow, SuperDef, Team, UnitDef } from '../data/types';
import type { World } from '../engine/World';
import { clamp, rand } from '../utils/math';

const KNOCK_DECAY = 8;

export interface UnitOpts { hpMul?: number; atkMul?: number; form?: number; boss?: boolean; fixed?: boolean; burst?: SuperDef['burst'] }

export class Unit {
  readonly maxHp: number;
  readonly atk: number;
  readonly dir: 1 | -1;
  /** 변신 단계 0~3, 슈퍼히어로는 4 */
  readonly form: number;
  readonly boss: boolean;
  /** 제자리를 지키는 수비대 */
  readonly fixed: boolean;
  /** 같은 라인에서 겹쳐 보이지 않게 하는 시각적 위치 차 */
  jitter = rand(-7, 7);
  hp: number;
  shield = 0;
  alt = 0;
  facing: 1 | -1;
  dead = false;
  /** 무적이면 적의 타겟에서도 제외(어그로 해제) */
  invulnerable = false;

  attackCd = 0;
  attackAnim = 0;
  moving = false;
  animT = rand(0, 10);
  hitFlash = 0;
  stun = 0;
  slows: Slow[] = [];
  burnDps = 0;
  burnT = 0;

  private animDur = 0.4;
  private struck = false;
  private knockV = 0;
  private burnTick = 0;
  private charged: boolean;
  private readonly burst?: SuperDef['burst'];
  private burstT = 0;

  constructor(readonly def: UnitDef, readonly team: Team, public x: number, public lane: number, o: UnitOpts = {}) {
    this.maxHp = Math.round(def.hp * (o.hpMul ?? 1));
    this.hp = this.maxHp;
    this.atk = def.atk * (o.atkMul ?? 1);
    this.form = o.form ?? 0;
    this.boss = o.boss ?? false;
    this.fixed = o.fixed ?? false;
    this.burst = o.burst;
    this.burstT = o.burst ? o.burst.every * 0.6 : 0;
    this.dir = team === 'ally' ? 1 : -1;
    this.facing = this.dir;
    this.charged = !!def.charge;
    if (def.type === 'air') this.alt = 24;
  }

  get targetable(): boolean { return !this.dead && !this.invulnerable; }
  get flying(): boolean { return this.def.type === 'air'; }
  get moveMul(): number { return 1 - this.slows.reduce((m, s) => Math.max(m, s.move), 0); }
  get attackMul(): number { return 1 - this.slows.reduce((m, s) => Math.max(m, s.attack), 0); }
  get height(): number { return 56 * this.def.size + (this.flying ? this.alt : 0); }

  /** 보스는 이웃 라인까지 막아서고 공격받음 */
  covers(lane: number): boolean {
    return Math.abs(lane - this.lane) <= (this.boss ? 1 : 0);
  }

  gapTo(o: Unit): number { return Math.abs(o.x - this.x) - this.def.body - o.def.body; }

  knockback(distance: number, dir: number): void {
    const d = distance * (1 - this.def.resist);
    if (d > 1 && !this.fixed) this.knockV = d * KNOCK_DECAY * dir;
  }

  applyStun(sec: number, pierce = false): void {
    this.stun = Math.max(this.stun, pierce ? sec : sec * (1 - this.def.resist * 0.7));
    if (this.attackAnim > 0 && !this.struck) this.attackAnim = 0;
  }

  applySlow(s: Slow): void { this.slows.push({ ...s }); }

  applyBurn(dps: number, dur: number): void {
    this.burnDps = Math.max(this.burnT > 0 ? this.burnDps : 0, dps);
    this.burnT = Math.max(this.burnT, dur);
  }

  update(w: World, dt: number): void {
    this.updateStatus(w, dt);
    if (this.dead) return;
    if (this.stun > 0) this.moving = false;
    else this.act(w, dt);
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
    this.x = clamp(this.x, FIELD.allyBaseX - 40, FIELD.enemyBaseX + 40);
  }

  protected act(w: World, dt: number): void {
    this.attackCd = Math.max(0, this.attackCd - dt * this.attackMul);
    if (this.burst) {
      this.burstT -= dt;
      if (this.burstT <= 0 && w.foesNear(this.team, this.x, this.lane, this.burst.radius).length) {
        this.burstT = this.burst.every;
        w.superBurst(this, this.burst);
      }
    }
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
    const foe = w.nearestFoe(this);
    if (foe || (!this.fixed && w.baseInReach(this))) {
      this.moving = false;
      this.facing = foe ? (foe.x >= this.x ? 1 : -1) : this.dir;
      if (this.attackCd <= 0) {
        this.attackCd = this.def.interval;
        this.animDur = Math.min(0.5, this.def.interval * 0.65);
        this.attackAnim = 0.001;
        this.struck = false;
      }
      return;
    }
    this.facing = this.dir;
    this.moving = !this.fixed;
    if (this.moving) this.x += this.dir * this.def.speed * this.moveMul * dt;
  }

  private strike(w: World): void {
    const mult = this.charged ? this.def.charge ?? 1 : 1;
    if (w.strike(this, mult)) this.charged = false;
  }
}

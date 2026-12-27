import type { AttackDef, ProjectileLook, Team } from '../data/types';
import { lerp } from '../utils/math';
import { Base } from './Base';
import type { Unit } from './Unit';

export interface ShotOpts { mult: number; crit: boolean; stun: number }

export class Projectile {
  readonly look: ProjectileLook;
  x: number;
  y: number;
  angle = 0;
  done = false;
  private t = 0;
  private tx: number;
  private ty: number;

  constructor(
    readonly team: Team,
    readonly attack: AttackDef,
    readonly atk: number,
    private readonly sx: number,
    private readonly sy: number,
    readonly lane: number,
    readonly target: Unit | Base,
    readonly opts: ShotOpts,
  ) {
    this.look = attack.projectile ?? 'arrow';
    this.x = sx;
    this.y = sy;
    this.tx = target.x;
    this.ty = target instanceof Base ? 50 : target.height * 0.5;
  }

  /** 목표를 추적하며 전진. 도착한 프레임에 true */
  update(dt: number): boolean {
    if (this.target instanceof Base || this.target.targetable) this.tx = this.target.x;
    const dist = Math.max(30, Math.abs(this.tx - this.sx));
    this.t = Math.min(1, this.t + ((this.attack.projectileSpeed ?? 500) * dt) / dist);
    const arc = this.attack.splash ? dist * 0.08 : dist * 0.14;
    const nx = lerp(this.sx, this.tx, this.t);
    const ny = lerp(this.sy, this.ty, this.t) + Math.sin(this.t * Math.PI) * arc;
    if (nx !== this.x || ny !== this.y) this.angle = Math.atan2(-(ny - this.y), nx - this.x);
    this.x = nx;
    this.y = ny;
    return this.t >= 1;
  }
}

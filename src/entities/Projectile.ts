import type { AttackDef, ProjectileLook, Team } from '../data/types';
import { lerp } from '../utils/math';
import type { Base } from './Base';
import type { Unit } from './Unit';

/** 투사체. pierce 는 직선으로 라인을 관통하고, 나머지는 목표를 추적 */
export class Projectile {
  readonly look: ProjectileLook;
  readonly hitSet = new Set<Unit>();
  x: number;
  y: number;
  angle = 0;
  done = false;
  private t = 0;
  private tx: number;

  constructor(
    readonly team: Team, readonly attack: AttackDef, readonly atk: number, readonly dir: number,
    private readonly sx: number, private readonly sy: number, readonly lane: number,
    readonly target: Unit | null, readonly base: Base, readonly maxDist: number, readonly form: number,
  ) {
    this.look = attack.projectile ?? 'bullet';
    this.x = sx;
    this.y = sy;
    this.tx = target?.x ?? base.x;
  }

  /** 도착(또는 관통탄의 사거리 끝)하면 true */
  update(dt: number): boolean {
    const v = this.attack.speed ?? 500;
    if (this.attack.kind === 'pierce') {
      this.x += v * dt * this.dir;
      this.angle = this.dir > 0 ? 0 : Math.PI;
      return Math.abs(this.x - this.sx) >= this.maxDist;
    }
    if (this.target?.targetable) this.tx = this.target.x;
    const dist = Math.max(30, Math.abs(this.tx - this.sx));
    this.t = Math.min(1, this.t + (v * dt) / dist);
    const arc = this.look === 'cannonball' ? dist * 0.22 : this.look === 'arrow' ? dist * 0.08 : 0;
    const ty = this.target ? Math.min(60, this.target.height * 0.5) : 40;
    const nx = lerp(this.sx, this.tx, this.t);
    const ny = lerp(this.sy, ty, this.t) + Math.sin(this.t * Math.PI) * arc;
    if (nx !== this.x || ny !== this.y) this.angle = Math.atan2(-(ny - this.y), nx - this.x);
    this.x = nx;
    this.y = ny;
    return this.t >= 1;
  }
}

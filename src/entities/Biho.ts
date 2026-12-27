import { FIELD } from '../data/config';
import type { BihoSkill, HeroDef } from '../data/types';
import type { World } from '../engine/World';
import { easeIn, easeOut, lerp } from '../utils/math';
import { Unit, type UnitOpts } from './Unit';

export type BihoPhase = 'entry' | 'ground' | 'rise' | 'hover' | 'redive';
const HOVER_ALT = 120;

/**
 * 10번째 히어로 비호.
 *   entry(급강하) → ground(근접 광역) → rise → hover(포효) → redive(내려찍기) → ground …
 * 공중에서는 invulnerable = true: 무적이면서 좀비의 타겟에서도 빠집니다.
 */
export class Biho extends Unit {
  phase: BihoPhase = 'entry';
  phaseT = 0;
  sinceLanding = 0;
  tilt = 0;
  /** 강하 중 라인 사이를 이동할 때의 시각적 라인 위치 */
  laneF: number;

  private readonly skill: BihoSkill;
  private hpArmed = true;
  private from: { x: number; lane: number; alt: number };
  private targetX: number;
  private ghostT = 0;

  constructor(def: HeroDef, w: World, lane: number, o: UnitOpts) {
    const targetX = w.frontZombieX(lane) ?? FIELD.width / 2;
    super(def, 'ally', targetX - 220, lane, o);
    this.skill = def.biho!;
    this.laneF = lane;
    this.jitter = 8;
    this.from = { x: this.x, lane, alt: w.skyHeight };
    this.targetX = targetX;
    this.alt = this.from.alt;
    this.invulnerable = true;
    w.sfx('dive');
  }

  override update(w: World, dt: number): void {
    this.updateStatus(w, dt);
    if (this.dead) return;
    this.phaseT += dt;
    switch (this.phase) {
      case 'entry':
        this.targetX = w.frontZombieX(this.lane) ?? this.targetX;
        if (this.fly(w, dt, this.skill.entry.duration)) this.land(w, true);
        break;
      case 'ground':
        this.sinceLanding += dt;
        if (this.stun <= 0) {
          if (this.shouldLeap(w)) this.setPhase('rise');
          else this.act(w, dt);
        }
        break;
      case 'rise': {
        const t = Math.min(1, this.phaseT / this.skill.leap.rise);
        this.alt = HOVER_ALT * easeOut(t);
        this.tilt = -0.35 * (1 - t);
        if (t >= 1) {
          this.setPhase('hover');
          w.bihoRoar(this, this.skill.roar, HOVER_ALT);
        }
        break;
      }
      case 'hover':
        this.alt = HOVER_ALT + Math.sin(this.phaseT * 14) * 4;
        this.tilt = -0.12;
        if (this.phaseT >= this.skill.leap.hover) {
          const spot = w.densestSpot(this.x, this.lane, this.skill.leap.reach, this.skill.slam.radius);
          this.from = { x: this.x, lane: this.lane, alt: this.alt };
          this.targetX = spot?.x ?? this.x;
          this.lane = spot?.lane ?? this.lane;
          this.setPhase('redive');
          w.sfx('dive');
        }
        break;
      case 'redive':
        if (this.fly(w, dt, this.skill.leap.dive)) this.land(w, false);
        break;
    }
  }

  private setPhase(p: BihoPhase): void {
    this.phase = p;
    this.phaseT = 0;
    this.invulnerable = p !== 'ground';
    this.moving = false;
    if (p === 'rise') {
      this.attackAnim = 0;
      this.stun = 0;
      this.burnT = 0;
    }
  }

  private shouldLeap(w: World): boolean {
    const { interval, hpTrigger, hpRearm, minGap, reach } = this.skill.leap;
    const ratio = this.hp / this.maxHp;
    if (ratio >= hpRearm) this.hpArmed = true;
    if (this.sinceLanding < minGap) return false;
    if (this.hpArmed && ratio <= hpTrigger) {
      this.hpArmed = false;
      return true;
    }
    return this.sinceLanding >= interval && w.densestSpot(this.x, this.lane, reach, 1) !== null;
  }

  private fly(w: World, dt: number, duration: number): boolean {
    const t = Math.min(1, this.phaseT / duration);
    this.x = lerp(this.from.x, this.targetX, t);
    this.laneF = lerp(this.from.lane, this.lane, t);
    this.alt = this.from.alt * (1 - easeIn(t));
    this.facing = this.targetX >= this.from.x ? 1 : -1;
    this.tilt = 0.75;
    this.ghostT += dt;
    if (this.ghostT > 0.045) {
      this.ghostT = 0;
      w.fx.ghost({ x: this.x, alt: this.alt, lane: this.laneF, rot: this.tilt, dir: this.facing, size: this.def.size });
    }
    return t >= 1;
  }

  private land(w: World, entry: boolean): void {
    this.x = this.targetX;
    this.laneF = this.lane;
    this.alt = 0;
    this.tilt = 0;
    this.facing = this.dir;
    this.sinceLanding = 0;
    this.setPhase('ground');
    const s = entry ? this.skill.entry : this.skill.slam;
    w.bihoSlam(this, s, entry ? this.skill.entry.stun : 0);
    if (!entry) {
      const gained = this.maxHp * this.skill.slam.shieldRatio;
      this.shield = Math.max(this.shield, gained);
      w.fx.text(this.x, w.laneY(this.lane), this.height + 30, `보호막 +${Math.round(gained)}`, 'shield');
    }
  }
}

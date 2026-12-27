import type { BihoSkill, HeroDef } from '../data/types';
import type { World } from '../engine/World';
import { CONFIG } from '../data/config';
import { easeIn, easeOut, lerp } from '../utils/math';
import { Unit } from './Unit';

export type BihoPhase = 'entry' | 'ground' | 'rise' | 'hover' | 'redive';

const HOVER_ALT = 190;

/**
 * 10코스트 비호. 상태 흐름:
 *   entry(급강하) → ground(근접 광역) → rise → hover(포효) → redive(내려찍기) → ground …
 * 공중 상태에서는 invulnerable = true 라서 무적이면서 적의 타겟에서도 빠집니다.
 */
export class Biho extends Unit {
  phase: BihoPhase = 'entry';
  phaseT = 0;
  /** 마지막 착지 이후 지난 시간 */
  sinceLanding = 0;
  /** 그리기용 기울기(라디안) */
  tilt = 0;

  private readonly skill: BihoSkill;
  private hpArmed = true;
  private fromX: number;
  private fromAlt: number;
  private targetX: number;
  private ghostT = 0;

  constructor(def: HeroDef, w: World) {
    const targetX = w.frontEnemyX() ?? CONFIG.world.width / 2;
    super(def, 'ally', targetX - 300);
    if (def.skill?.type !== 'biho') throw new Error('biho skill data missing');
    this.skill = def.skill;
    this.fromX = this.x;
    this.fromAlt = w.skyHeight;
    this.targetX = targetX;
    this.alt = this.fromAlt;
    // 난전 속에서도 항상 앞쪽에 보이도록
    this.lane = 24;
    this.invulnerable = true;
    w.sfx('dive');
  }

  override update(w: World, dt: number): void {
    this.updateStatus(w, dt);
    if (this.dead) return;
    this.phaseT += dt;

    switch (this.phase) {
      case 'entry':
        // 강하 중에도 최전방 적을 계속 추적
        this.targetX = w.frontEnemyX() ?? this.targetX;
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
          this.roar(w);
        }
        break;
      }
      case 'hover':
        this.alt = HOVER_ALT + Math.sin(this.phaseT * 14) * 4;
        this.tilt = -0.12;
        if (this.phaseT >= this.skill.leap.hover) {
          this.fromX = this.x;
          this.fromAlt = this.alt;
          this.targetX = w.densestEnemyX(this.x, this.skill.leap.reach, this.skill.slam.radius) ?? this.x;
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
    // 주기 발동은 근처에 적이 있을 때만(전투 중)
    return this.sinceLanding >= interval && w.densestEnemyX(this.x, reach, 1) !== null;
  }

  /** 목표 지점으로 가속 강하. 도착하면 true */
  private fly(w: World, dt: number, duration: number): boolean {
    const t = Math.min(1, this.phaseT / duration);
    this.x = lerp(this.fromX, this.targetX, t);
    this.alt = this.fromAlt * (1 - easeIn(t));
    this.facing = this.targetX >= this.fromX ? 1 : -1;
    this.tilt = 0.75;
    this.ghostT += dt;
    if (this.ghostT > 0.05) {
      this.ghostT = 0;
      w.fx.ghost({ x: this.x, alt: this.alt, lane: this.lane, rot: this.tilt, dir: this.facing, size: this.def.size });
    }
    return t >= 1;
  }

  private land(w: World, entry: boolean): void {
    this.x = this.targetX;
    this.alt = 0;
    this.tilt = 0;
    this.facing = this.dir;
    this.sinceLanding = 0;
    this.setPhase('ground');

    const s = entry ? this.skill.entry : this.skill.slam;
    for (const e of w.foesWithin('ally', this.x, s.radius)) {
      w.damageUnit(e, this.atk * s.mult, 'magic', { crit: true });
      // 적은 항상 적 성 방향으로 밀어내 전선을 회복
      e.knockback(s.knockback, this.dir);
      if (entry) e.applyStun(this.skill.entry.stun, true);
    }
    const base = w.enemyBase;
    if (Math.abs(base.x - this.x) <= s.radius) w.damageBase(base, this.atk * s.mult);

    if (!entry) {
      const gained = this.maxHp * this.skill.slam.shieldRatio;
      this.shield = Math.max(this.shield, gained);
      w.fx.text(this.x, this.height + 30, `보호막 +${Math.round(gained)}`, 'shield');
    }

    w.fx.shake(entry ? 14 : 9);
    w.fx.ring(this.x, 4, 20, s.radius, '#ffe9a8', 0.5, 12);
    w.fx.ring(this.x, 4, 10, s.radius * 0.72, '#ff9d2e', 0.62, 8);
    w.fx.burst(this.x, 6, entry ? 34 : 22, ['#ffd257', '#ff9d2e', '#a98b62', '#6b5638'], entry ? 420 : 320, { size: 7, life: 0.8, g: 700 });
    w.sfx('impact');
  }

  private roar(w: World): void {
    const { radius, slow } = this.skill.roar;
    for (const e of w.foesWithin('ally', this.x, radius)) {
      e.applySlow(slow);
      w.fx.text(e.x, e.height + 14, '위압', 'status');
    }
    const y = HOVER_ALT + 40;
    for (let i = 0; i < 3; i++) w.fx.ring(this.x, y, 20 + i * 30, radius * (0.7 + i * 0.15), i === 1 ? '#fff2c2' : '#ffb52e', 0.5 + i * 0.12, 7 - i, false);
    w.fx.shake(4);
    w.sfx('roar');
  }
}

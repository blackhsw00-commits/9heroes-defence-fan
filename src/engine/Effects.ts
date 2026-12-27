import type { ProjectileLook } from '../data/types';
import { rand } from '../utils/math';

export interface Particle { x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; size: number; color: string }
export interface Ring { x: number; y: number; r0: number; r1: number; life: number; max: number; color: string; width: number; flat: boolean }
export interface Slash { x: number; y: number; dir: number; size: number; life: number; max: number; kind: 'slash' | 'claw' | 'breath'; color: string }
export interface FloatText { x: number; y: number; text: string; color: string; size: number; life: number; max: number; vx: number }
export interface Ghost { x: number; alt: number; lane: number; rot: number; dir: number; size: number; life: number; max: number }

export type TextStyle = 'damage' | 'allyDamage' | 'crit' | 'heal' | 'cost' | 'shield' | 'status';

const TEXT: Record<TextStyle, { color: string; size: number }> = {
  damage: { color: '#ffffff', size: 15 },
  allyDamage: { color: '#ff8d7c', size: 14 },
  crit: { color: '#ffd23e', size: 20 },
  heal: { color: '#7dff9a', size: 15 },
  cost: { color: '#7cd4ff', size: 14 },
  shield: { color: '#ffe28a', size: 17 },
  status: { color: '#bfe6ff', size: 15 },
};

const LIMIT = { particles: 260, texts: 70, rings: 40, slashes: 40, ghosts: 40 };

function age<T extends { life: number }>(list: T[], dt: number): void {
  let n = 0;
  for (const e of list) {
    e.life -= dt;
    if (e.life > 0) list[n++] = e;
  }
  list.length = n;
}

/** y 는 지면 기준 높이(위쪽이 +) */
export class Effects {
  particles: Particle[] = [];
  rings: Ring[] = [];
  slashes: Slash[] = [];
  texts: FloatText[] = [];
  ghosts: Ghost[] = [];
  shakeMag = 0;

  update(dt: number): void {
    age(this.particles, dt);
    age(this.rings, dt);
    age(this.slashes, dt);
    age(this.texts, dt);
    age(this.ghosts, dt);
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy -= p.g * dt;
      if (p.y < 0) { p.y = 0; p.vy *= -0.3; p.vx *= 0.6; }
    }
    for (const t of this.texts) {
      const k = t.life / t.max;
      t.y += 70 * k * dt;
      t.x += t.vx * dt;
    }
    this.shakeMag *= Math.exp(-6.5 * dt);
    if (this.shakeMag < 0.15) this.shakeMag = 0;
  }

  shake(mag: number): void {
    this.shakeMag = Math.min(16, Math.max(this.shakeMag, mag));
  }

  text(x: number, y: number, text: string, style: TextStyle): void {
    if (this.texts.length >= LIMIT.texts) this.texts.shift();
    this.texts.push({ x: x + rand(-14, 14), y: y + rand(-8, 12), text, ...TEXT[style], life: 0.85, max: 0.85, vx: rand(-14, 14) });
  }

  ring(x: number, y: number, r0: number, r1: number, color: string, dur = 0.45, width = 6, flat = true): void {
    if (this.rings.length < LIMIT.rings) this.rings.push({ x, y, r0, r1, life: dur, max: dur, color, width, flat });
  }

  slash(x: number, y: number, dir: number, size: number, kind: Slash['kind'], color: string, dur = 0.22): void {
    if (this.slashes.length < LIMIT.slashes) this.slashes.push({ x, y, dir, size, life: dur, max: dur, kind, color });
  }

  ghost(g: Omit<Ghost, 'life' | 'max'>): void {
    if (this.ghosts.length < LIMIT.ghosts) this.ghosts.push({ ...g, life: 0.32, max: 0.32 });
  }

  burst(x: number, y: number, n: number, colors: readonly string[], speed: number, opts: { g?: number; size?: number; life?: number } = {}): void {
    const { g = 420, size = 4, life = 0.5 } = opts;
    for (let i = 0; i < n && this.particles.length < LIMIT.particles; i++) {
      const a = rand(0, Math.PI * 2);
      const v = rand(0.3, 1) * speed;
      const l = rand(0.6, 1) * life;
      this.particles.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 + speed * 0.35, g,
        life: l, max: l, size: rand(0.6, 1.2) * size, color: colors[i % colors.length]!,
      });
    }
  }

  splash(x: number, y: number, radius: number, look: ProjectileLook): void {
    if (look === 'fire') {
      this.ring(x, 6, 10, radius, '#ff8a3c', 0.35, 7);
      this.burst(x, y, 14, ['#ffd257', '#ff7a2e', '#d9381e'], 210, { g: 120, size: 6 });
    } else if (look === 'ice') {
      this.ring(x, 6, 10, radius, '#a6e6ff', 0.45, 7);
      this.burst(x, y, 14, ['#ffffff', '#9fdcff', '#5cb8ee'], 200, { size: 5 });
    } else {
      this.ring(x, 6, 8, radius, '#b56bff', 0.35, 6);
      this.burst(x, y, 10, ['#d9a6ff', '#8b3fe0', '#40206b'], 170, { g: 60, size: 5 });
    }
  }
}

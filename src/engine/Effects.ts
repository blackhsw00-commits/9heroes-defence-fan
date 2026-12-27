import { rand } from '../utils/math';

export interface Particle { x: number; gy: number; y: number; vx: number; vy: number; g: number; life: number; max: number; size: number; color: string }
export interface Ring { x: number; gy: number; y: number; r0: number; r1: number; life: number; max: number; color: string; width: number; flat: boolean }
export interface Slash { x: number; gy: number; y: number; dir: number; size: number; life: number; max: number; kind: 'slash' | 'claw'; color: string }
export interface FloatText { x: number; gy: number; y: number; text: string; color: string; size: number; life: number; max: number; vx: number }
export interface Ghost { x: number; alt: number; lane: number; rot: number; dir: number; size: number; life: number; max: number }

export interface Boom { x: number; gy: number; r: number; life: number; max: number; kind: 'fire' | 'ice' | 'light' | 'poof'; seed: number }

export type TextStyle = 'damage' | 'allyDamage' | 'crit' | 'heal' | 'food' | 'shield' | 'status';

const TEXT: Record<TextStyle, { color: string; size: number }> = {
  damage: { color: '#ffffff', size: 15 },
  allyDamage: { color: '#ff8d7c', size: 14 },
  crit: { color: '#ffd23e', size: 20 },
  heal: { color: '#7dff9a', size: 15 },
  food: { color: '#ffb0a0', size: 13 },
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
  booms: Boom[] = [];
  shakeMag = 0;

  update(dt: number): void {
    age(this.particles, dt);
    age(this.rings, dt);
    age(this.slashes, dt);
    age(this.texts, dt);
    age(this.ghosts, dt);
    age(this.booms, dt);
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

  text(x: number, gy: number, y: number, text: string, style: TextStyle): void {
    if (this.texts.length >= LIMIT.texts) this.texts.shift();
    this.texts.push({ x: x + rand(-14, 14), gy, y: y + rand(-6, 10), text, ...TEXT[style], life: 0.85, max: 0.85, vx: rand(-14, 14) });
  }

  ring(x: number, gy: number, y: number, r0: number, r1: number, color: string, dur = 0.45, width = 6, flat = true): void {
    if (this.rings.length < LIMIT.rings) this.rings.push({ x, gy, y, r0, r1, life: dur, max: dur, color, width, flat });
  }

  slash(x: number, gy: number, y: number, dir: number, size: number, kind: Slash['kind'], color: string, dur = 0.22): void {
    if (this.slashes.length < LIMIT.slashes) this.slashes.push({ x, gy, y, dir, size, life: dur, max: dur, kind, color });
  }

  ghost(g: Omit<Ghost, 'life' | 'max'>): void {
    if (this.ghosts.length < LIMIT.ghosts) this.ghosts.push({ ...g, life: 0.32, max: 0.32 });
  }

  burst(x: number, gy: number, y: number, n: number, colors: readonly string[], speed: number, opts: { g?: number; size?: number; life?: number } = {}): void {
    const { g = 420, size = 4, life = 0.5 } = opts;
    for (let i = 0; i < n && this.particles.length < LIMIT.particles; i++) {
      const a = rand(0, Math.PI * 2);
      const v = rand(0.3, 1) * speed;
      const l = rand(0.6, 1) * life;
      this.particles.push({
        x, gy, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 + speed * 0.35, g,
        life: l, max: l, size: rand(0.6, 1.2) * size, color: colors[i % colors.length]!,
      });
    }
  }

  explosion(x: number, gy: number, r: number, kind: 'fire' | 'ice' | 'light'): void {
    if (this.booms.length < 40) this.booms.push({ x, gy, r, life: 0.42, max: 0.42, kind, seed: rand(0, 6) });
    const colors = kind === 'fire' ? ['#ffe36b', '#ff8a2e', '#d9381e'] : kind === 'ice' ? ['#ffffff', '#9ff0ff', '#58c0ff'] : ['#ffffff', '#fff3a8', '#ffd257'];
    this.burst(x, gy, 14, 10, colors, 180 + r, { size: 6, g: 260 });
  }

  poof(x: number, gy: number, r: number): void {
    if (this.booms.length < 40) this.booms.push({ x, gy, r, life: 0.35, max: 0.35, kind: 'poof', seed: rand(0, 6) });
  }
}

import { FIELD, LANE_H, LANES } from '../data/config';
import { Biho } from '../entities/Biho';
import type { Projectile } from '../entities/Projectile';
import { E, INK, L, P, at, type Ctx, type Pose } from '../entities/art';
import { setSpriteScale, sprite } from '../entities/sprites';
import type { Unit } from '../entities/Unit';
import { text } from '../ui/draw';
import { TAU, easeOut, lerp } from '../utils/math';
import type { Camera } from './Camera';
import type { Effects } from './Effects';
import { drawScenery, drawShip, drawTomb } from './scenery';
import type { Viewport } from './Viewport';
import type { World } from './World';

export class Renderer {
  private readonly c: Ctx;
  private readonly flash = document.createElement('canvas');
  private readonly fc: Ctx;
  private readonly bg = document.createElement('canvas');
  private bgKey = '';

  constructor(private readonly vp: Viewport) {
    this.c = vp.canvas.getContext('2d', { alpha: false })!;
    this.fc = this.flash.getContext('2d')!;
  }

  get ctx(): Ctx { return this.c; }

  /** 배경은 스테이지·화면 크기가 바뀔 때만 다시 그림 */
  private background(w: World, x0: number, x1: number, top: number, bottom: number, px: number): void {
    const key = [w.stage.theme, Math.round(x0), Math.round(x1), Math.round(top), Math.round(bottom), px.toFixed(3)].join();
    if (key === this.bgKey) return;
    this.bgKey = key;
    this.bg.width = Math.ceil((x1 - x0) * px);
    this.bg.height = Math.ceil((bottom - top) * px);
    const g = this.bg.getContext('2d')!;
    g.setTransform(px, 0, 0, px, -x0 * px, -top * px);
    drawScenery(g, w.stage.theme, x0, x1, top, bottom);
  }

  drawWorld(w: World, cam: Camera, time: number, aim: number | null): void {
    const { c } = this;
    const { dpr, layout: l } = this.vp;
    const s = l.scale;
    setSpriteScale(s * dpr);
    w.skyHeight = Math.min(620, l.horizon / s + 160);

    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#1b1420';
    c.fillRect(0, 0, l.w, l.h);
    c.save();
    c.beginPath();
    c.rect(0, 0, l.field.w, l.field.h);
    c.clip();
    const m = w.fx.shakeMag;
    c.translate(-cam.x * s + (m ? Math.sin(time * 71) * m * 0.7 : 0), l.horizon + (m ? Math.cos(time * 93) * m * 0.7 : 0));
    c.scale(s, s);

    const v = cam.visible(l);
    const extra = Math.max(0, (v - FIELD.width) / 2) + 24;
    const x0 = -extra;
    const x1 = FIELD.width + extra;
    const top = -l.horizon / s - 24;
    const bottom = (l.field.h - l.horizon) / s + 24;
    // 큰 화면에서 배경 캔버스가 지나치게 커지지 않도록 해상도 제한
    const px = Math.min(s * dpr, 4000 / (x1 - x0));
    this.background(w, x0, x1, top, bottom, px);
    c.drawImage(this.bg, x0, top, x1 - x0, bottom - top);

    if (aim !== null) {
      c.fillStyle = `rgba(255,236,120,${0.2 + Math.sin(time * 7) * 0.07})`;
      if (aim >= 0) c.fillRect(x0, 8 + aim * LANE_H, x1 - x0, LANE_H);
      else for (let i = 0; i < LANES; i++) { c.globalAlpha = i % 2 ? 0.75 : 0.45; c.fillRect(x0, 8 + i * LANE_H, x1 - x0, LANE_H); }
      c.globalAlpha = 1;
    }

    this.baseSprite(w, time);
    this.fires(w, time, cam.x - 40, cam.x + v + 40);
    for (const r of w.fx.rings) if (r.flat) this.ring(r);

    const vis = w.units.filter((u) => u.x > cam.x - 150 && u.x < cam.x + v + 150);
    const depth = (u: Unit): number => (u instanceof Biho ? u.laneF : u.lane) * 100 + u.jitter;
    vis.sort((a, b) => depth(a) - depth(b));
    for (const u of vis) this.shadow(w, u);
    this.ghosts(w);
    for (const u of vis) this.unit(w, u, time);
    for (const p of w.projectiles) this.projectile(w, p, time);
    for (const mt of w.meteors) this.meteor(w, mt);
    this.effects(w.fx);
    for (const u of vis) this.healthBar(w, u);
    this.floatTexts(w.fx, s);
    c.restore();
  }

  private baseSprite(w: World, time: number): void {
    const { c } = this;
    for (const b of [w.allyBase, w.enemyBase]) {
      c.save();
      c.translate(b.x + (b.team === 'ally' ? -14 : 14) + (b.hitFlash > 0 ? Math.sin(time * 90) * 3 : 0), 0);
      if (b.team === 'ally') drawShip(c, b.hp <= 0);
      else drawTomb(c, b.hp <= 0, time);
      c.restore();
      const hurt = b.hp / b.maxHp;
      if (hurt < 0.6 && hurt > 0) {
        const n = hurt < 0.3 ? 3 : 1;
        for (let i = 0; i < n; i++) this.flame(b.x + (b.team === 'ally' ? -1 : 1) * (50 + i * 34), 30 + i * 60, 1.5, time + i);
      }
    }
  }

  private flame(x: number, y: number, k: number, t: number): void {
    const f = Math.sin(t * 13) * 3;
    const { c } = this;
    // 원작처럼 겹겹의 물방울 모양 불꽃
    at(c, x, y, 0, () => {
      for (const [q, col] of [[1, '#c8380a'], [0.88, '#ff8a14'], [0.62, '#ffd42a'], [0.34, '#fffbd0']] as const) {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(-11 * q, -3 * q);
        c.bezierCurveTo(-15 * q, -16 * q, -4 * q, -20 * q, (-1 + f) * q, -36 * q);
        c.bezierCurveTo(3 * q, -26 * q, 6 * q, -26 * q, (9 + f * 0.6) * q, -25 * q);
        c.bezierCurveTo(8 * q, -18 * q, 16 * q, -12 * q, 11 * q, -3 * q);
        c.quadraticCurveTo(0, 4 * q, -11 * q, -3 * q);
        c.fill();
      }
    }, k);
  }

  private fires(w: World, time: number, x0: number, x1: number): void {
    w.fires.forEach((f, lane) => {
      if (f.t <= 0) return;
      const y = w.laneY(lane) + 10;
      this.c.globalAlpha = Math.min(1, f.t * 2) * 0.35;
      this.c.fillStyle = '#ff7a1f';
      this.c.fillRect(x0, 8 + lane * LANE_H, x1 - x0, LANE_H);
      this.c.globalAlpha = Math.min(1, f.t * 2);
      for (let x = Math.floor(x0 / 44) * 44; x < x1; x += 44) if (x > FIELD.guardX) this.flame(x + 20, y + Math.sin(x) * 8, 1 + Math.sin(time * 6 + x) * 0.2, time + x);
      this.c.globalAlpha = 1;
    });
  }

  // ───────────── 유닛 ─────────────

  private groundY(w: World, u: Unit): number {
    return w.laneY(u instanceof Biho ? u.laneF : u.lane) + u.jitter + (u.boss ? 16 : 6);
  }

  private shadow(w: World, u: Unit): void {
    const k = Math.max(0.35, 1 - u.alt / 500);
    this.c.globalAlpha = 0.55 * k;
    E(this.c, u.x, this.groundY(w, u), u.def.body * 1.3 * k, 5 * k * u.def.size, '#000000', 0);
    this.c.globalAlpha = 1;
  }

  private pose(u: Unit): Pose {
    const c = u.moving ? u.animT * (0.7 + u.def.speed / 65) : u.animT * 0.55;
    return { c: c % 1, moving: u.moving, atk: u.attackAnim, f: u.form, phase: u instanceof Biho ? u.phase : undefined };
  }

  private unit(w: World, u: Unit, time: number): void {
    const { c } = this;
    const y = this.groundY(w, u) - u.alt;
    const z = u.def.size;
    if (u.shield > 0) {
      c.globalAlpha = 0.22;
      E(c, u.x, y - 32 * z, 48 * z, 42 * z, '#ffe28a', 0);
      c.globalAlpha = 0.85;
      c.strokeStyle = '#ffe28a';
      c.lineWidth = 2.5;
      c.stroke();
      c.globalAlpha = 1;
    }
    const p = this.pose(u);
    const sp = sprite(u.def.look, p, z > 1.5);
    c.save();
    c.translate(u.x, y);
    c.scale(u.facing * z, z);
    if (u instanceof Biho && u.tilt) {
      c.translate(0, -30);
      c.rotate(u.tilt);
      c.translate(0, 30);
    }
    c.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h);
    if (u.hitFlash > 0) {
      c.globalAlpha = Math.min(0.85, u.hitFlash * 9);
      c.drawImage(this.white(sp.img), 0, 0, sp.img.width, sp.img.height, sp.x, sp.y, sp.w, sp.h);
    }
    c.restore();

    if (u.slows.length) {
      c.globalAlpha = 0.6;
      c.strokeStyle = '#5fc8ff';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(u.x, y, u.def.body * 1.3, 6, 0, 0, TAU);
      c.stroke();
      c.globalAlpha = 1;
    }
    if (u.burnT > 0) for (let i = 0; i < 2; i++) this.flame(u.x + (i ? 8 : -8) * z, y + 2, 0.55 * Math.min(1.6, z), time + i * 2 + u.x);
    if (u.stun > 0) {
      for (let i = 0; i < 3; i++) {
        const a = u.stun * 7 + (i * TAU) / 3;
        at(c, u.x + Math.cos(a) * 15 * z, y - 64 * z + Math.sin(a) * 4, a, () => P(c, 'M0,-6 L1.7,-1.9 L6,-1.8 L2.6,1 L3.8,5.4 L0,2.9 L-3.8,5.4 L-2.6,1 L-6,-1.8 L-1.7,-1.9 Z', '#ffe75c', 1.2));
      }
    }
  }

  /** 스프라이트를 흰 실루엣으로 */
  private white(img: HTMLCanvasElement): HTMLCanvasElement {
    const { fc, flash } = this;
    if (flash.width < img.width || flash.height < img.height) {
      flash.width = Math.max(flash.width, img.width);
      flash.height = Math.max(flash.height, img.height);
    }
    fc.globalCompositeOperation = 'copy';
    fc.drawImage(img, 0, 0);
    fc.globalCompositeOperation = 'source-in';
    fc.fillStyle = '#ffffff';
    fc.fillRect(0, 0, flash.width, flash.height);
    return flash;
  }

  private healthBar(w: World, u: Unit): void {
    if (u.invulnerable || (!u.boss && u.hp >= u.maxHp && u.shield <= 0)) return;
    const { c } = this;
    const bw = u.boss || u.form === 4 ? 78 : 30;
    const y = this.groundY(w, u) + (u.boss ? 6 : 3);
    c.fillStyle = INK;
    c.fillRect(u.x - bw / 2 - 1.5, y - 1.5, bw + 3, 7);
    c.fillStyle = u.team === 'ally' ? '#58d36f' : '#f2403a';
    c.fillRect(u.x - bw / 2, y, (bw * u.hp) / u.maxHp, 4);
    if (u.shield > 0) {
      c.fillStyle = '#ffe28a';
      c.fillRect(u.x - bw / 2, y, bw * Math.min(1, u.shield / u.maxHp), 2);
    }
  }

  // ───────────── 투사체 / 이펙트 ─────────────

  private projectile(w: World, p: Projectile, time: number): void {
    const { c } = this;
    c.save();
    c.translate(p.x, w.laneY(p.lane) + 6 - p.y);
    c.rotate(p.angle);
    const hero = p.form === 4 ? 1.7 : 1 + p.form * 0.12;
    c.scale(hero, hero);
    switch (p.look) {
      case 'bullet': P(c, 'M-20,0 L2,-3 L2,3 Z', '#ffe9a0', 0); E(c, 3, 0, 5, 3.4, '#ffb52e', 1.6); break;
      case 'arrow': L(c, 'M-14,0 L8,0', INK, 4); L(c, 'M-14,0 L8,0', '#c99a55', 2); P(c, 'M7,-4 L15,0 L7,4 Z', '#e4ecf7', 1.4); break;
      case 'cannonball': E(c, 0, 0, 10.5, 10.5, p.form >= 3 ? '#2fae5a' : '#1f3f78', 2.4); E(c, 3, 3, 4.4, 4, 'rgba(255,255,255,.85)', 0); break;
      case 'rocket': P(c, `M-12,-4 L-26,${Math.sin(time * 50) * 4} L-12,4 Z`, '#ffb52e', 0); P(c, 'M-12,-5 L5,-5 Q14,0 5,5 L-12,5 Z', '#d8332c', 2); break;
      case 'bolt': case 'laser': {
        const col = p.look === 'laser' ? ['#ff4a4a', '#ffd0d0'] : [['#ffd83a', '#58c8ff', '#b06aff', '#ffe36b', '#4aeaa0'][p.form]!, '#ffffff'];
        const j = Math.sin(time * 70) * 5;
        const d = new Path2D(`M-34,0 L-20,${-j} L-8,${j} L6,${-j * 0.6} L16,0`);
        c.lineJoin = 'round';
        c.strokeStyle = col[0]!;
        c.lineWidth = 9;
        c.stroke(d);
        c.strokeStyle = col[1]!;
        c.lineWidth = 3.4;
        c.stroke(d);
        break;
      }
      case 'breath': {
        const col = p.form === 4 ? ['#ff5a1f', '#ffe36b'] : p.form === 3 ? ['#3fd07a', '#e8ffd8'] : ['#58c0ff', '#ffffff'];
        c.globalAlpha = 0.55;
        P(c, 'M-34,0 Q-10,-13 2,-9 L2,9 Q-10,13 -34,0 Z', col[0]!, 0);
        c.globalAlpha = 1;
        E(c, 0, 0, 10 + Math.sin(time * 40), 9.5, col[0]!, 2);
        E(c, 2, -1, 5, 4.6, col[1]!, 0);
      }
    }
    c.restore();
  }

  private meteor(w: World, m: World['meteors'][number]): void {
    const { c } = this;
    const k = m.t / 0.7;
    const y = w.laneY(m.lane);
    c.globalAlpha = 0.35;
    E(c, m.x, y, 120 * (1 - k * 0.6), 30 * (1 - k * 0.6), '#3a0f0f', 0);
    c.globalAlpha = 1;
    at(c, m.x - k * 260, y - k * 480 - 20, 1.07, () => {
      P(c, 'M-150,0 Q-50,-34 0,-32 L0,32 Q-50,34 -150,0 Z', '#ff7a1f', 0);
      P(c, 'M-96,0 Q-40,-22 0,-22 L0,22 Q-40,22 -96,0 Z', '#ffd84a', 0);
      E(c, 0, 0, 33, 33, '#7a4438', 3.4);
      E(c, 8, -10, 8, 7, '#5a2f2a', 0);
      E(c, -8, 10, 6, 5, '#5a2f2a', 0);
    });
  }

  private ghosts(w: World): void {
    const { c } = this;
    const g = w.fx.ghosts;
    if (!g.length) return;
    const biho = w.units.find((u) => u instanceof Biho);
    const sp = sprite('biho', { c: 0, moving: false, atk: 0, f: biho?.form ?? 0, phase: 'entry' });
    c.lineCap = 'round';
    g.forEach((b, i) => {
      const k = b.life / b.max;
      const y = w.laneY(b.lane) + 14 - b.alt;
      const a = g[i - 1];
      if (a && Math.abs(a.x - b.x) < 160 && b.alt < a.alt) {
        c.globalAlpha = k * 0.55;
        c.strokeStyle = '#ffd257';
        c.lineWidth = 18 * k;
        c.beginPath();
        c.moveTo(a.x, w.laneY(a.lane) - 18 - a.alt);
        c.lineTo(b.x, y - 32);
        c.stroke();
      }
      c.save();
      c.globalAlpha = k * 0.45;
      c.translate(b.x, y);
      c.scale(b.dir * b.size, b.size);
      c.translate(0, -30);
      c.rotate(b.rot);
      c.translate(0, 30);
      c.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h);
      c.restore();
    });
    c.globalAlpha = 1;
  }

  private ring(r: Effects['rings'][number]): void {
    const { c } = this;
    const k = r.life / r.max;
    const rad = lerp(r.r0, r.r1, easeOut(1 - k));
    c.globalAlpha = k;
    c.strokeStyle = r.color;
    c.lineWidth = r.width * k + 1;
    c.beginPath();
    c.ellipse(r.x, r.gy - r.y, rad, r.flat ? rad * 0.5 : rad, 0, 0, TAU);
    c.stroke();
    c.globalAlpha = 1;
  }

  private effects(fx: Effects): void {
    const { c } = this;
    for (const r of fx.rings) if (!r.flat) this.ring(r);
    for (const b of fx.booms) this.boom(b);
    for (const s of fx.slashes) {
      const k = s.life / s.max;
      c.save();
      c.translate(s.x, s.gy - s.y);
      c.scale(s.dir, 1);
      c.globalAlpha = Math.min(1, k * 1.6);
      if (s.kind === 'claw') {
        for (let i = -1; i <= 1; i++) {
          const ox = s.size * 0.4 + i * 15;
          const y2 = lerp(-38, 32, easeOut(Math.min(1, (1 - k) * 2)));
          const mid = (y2 - 38) / 2;
          const d = new Path2D(`M${ox + 11},-38 Q${ox + 25},${mid} ${ox - 8},${y2} Q${ox + 11},${mid} ${ox + 11},-38 Z`);
          c.fillStyle = i === 0 ? '#fffbe8' : s.color;
          c.fill(d);
          c.strokeStyle = '#a8480c';
          c.lineWidth = 1.6;
          c.stroke(d);
        }
      } else {
        const a = lerp(-1.3, 0.9, easeOut(1 - k));
        c.fillStyle = s.color;
        c.beginPath();
        c.arc(0, 0, s.size, a - 1.1, a);
        c.arc(-s.size * 0.22, 0, s.size * 0.82, a, a - 1.1, true);
        c.fill();
      }
      c.restore();
    }
    for (const p of fx.particles) {
      c.globalAlpha = Math.min(1, (p.life / p.max) * 1.5);
      c.fillStyle = p.color;
      c.beginPath();
      c.arc(p.x, p.gy + 6 - p.y, p.size * 0.6, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  }

  /** 만화풍 뭉게구름 폭발 */
  private boom(b: Effects['booms'][number]): void {
    const { c } = this;
    const k = 1 - b.life / b.max;
    const r = b.r * (0.35 + easeOut(k) * 0.55);
    const cols = { fire: ['#ffc42e', '#fff08a', '#ffffff'], ice: ['#58c0ff', '#b8ecff', '#ffffff'], light: ['#ffd257', '#fff3a8', '#ffffff'], poof: ['#e8e4dc', '#ffffff', '#ffffff'] }[b.kind];
    c.globalAlpha = Math.min(1, (1 - k) * 2.2);
    const cy = b.gy - (b.kind === 'poof' ? 20 : r * 0.4);
    cols.forEach((col, layer) => {
      const q = r * (1 - layer * 0.27);
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = b.seed + (i * TAU) / 8;
        const rr = q * (0.42 + 0.1 * Math.sin(i * 2.4 + b.seed));
        c.moveTo(b.x + Math.cos(a) * q * 0.55 + rr, cy + Math.sin(a) * q * 0.42);
        c.arc(b.x + Math.cos(a) * q * 0.55, cy + Math.sin(a) * q * 0.42, rr, 0, TAU);
      }
      if (layer === 0) { c.strokeStyle = b.kind === 'poof' ? '#8a8890' : b.kind === 'ice' ? '#2a5a9a' : '#a8480c'; c.lineWidth = 3; c.stroke(); }
      c.fill();
      c.fillRect(b.x - q * 0.5, cy - q * 0.35, q, q * 0.7);
    });
    c.globalAlpha = 1;
  }

  private floatTexts(fx: Effects, scale: number): void {
    const boost = Math.max(1, 0.85 / scale);
    for (const t of fx.texts) {
      const k = t.life / t.max;
      this.c.globalAlpha = Math.min(1, k * 2.5);
      const pop = 1 + Math.max(0, k - 0.8) * 2;
      text(this.c, t.text, t.x, t.gy - t.y, t.size * 0.85 * boost * pop, t.color, { align: 'center', weight: 900, outline: INK });
    }
    this.c.globalAlpha = 1;
  }
}

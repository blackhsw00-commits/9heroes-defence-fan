import type { StageDef } from '../data/waves';
import { Base } from '../entities/Base';
import { Biho } from '../entities/Biho';
import type { Projectile } from '../entities/Projectile';
import { drawLook, ell, limb, poly, type Pose } from '../entities/sprites';
import type { Unit } from '../entities/Unit';
import { text, type Ctx } from '../ui/draw';
import { TAU, easeOut, lerp } from '../utils/math';
import type { Camera } from './Camera';
import type { Effects } from './Effects';
import type { Viewport } from './Viewport';
import type { World } from './World';

interface Theme { sky: [string, string]; sun: string; far: string; near: string; ground: string; path: string; tuft: string }

const THEMES: Record<StageDef['theme'], Theme> = {
  meadow: { sky: ['#4aa3e8', '#cdeffc'], sun: '#fff6c9', far: '#8cc3c9', near: '#5fa66a', ground: '#6fb552', path: '#d2ab6b', tuft: '#4f9440' },
  canyon: { sky: ['#e8824a', '#ffe0a8'], sun: '#fff2c0', far: '#d08a62', near: '#a9573d', ground: '#c47a4a', path: '#e6b27a', tuft: '#93512f' },
  snow: { sky: ['#6e92c9', '#e6f1ff'], sun: '#ffffff', far: '#b9cbe6', near: '#8aa6cc', ground: '#e4eefb', path: '#bccbe2', tuft: '#a3b8d8' },
  dusk: { sky: ['#2b2558', '#d9718a'], sun: '#ffd0a0', far: '#5c4482', near: '#3f2f63', ground: '#56496f', path: '#85718f', tuft: '#3c3154' },
  inferno: { sky: ['#1d0f1f', '#9c2f25'], sun: '#ff8a4a', far: '#4d2030', near: '#341622', ground: '#4a2a2c', path: '#7c4636', tuft: '#ff7a2e' },
};

/** 잔상 이미지 절반 크기(스프라이트 단위) */
const GHOST_HALF = 100;

export class Renderer {
  private readonly c: Ctx;
  /** 피격 시 흰색 실루엣을 만드는 보조 캔버스 */
  private readonly flash = document.createElement('canvas');
  private readonly fc: Ctx;
  private ghostImg: HTMLCanvasElement | null = null;

  constructor(private readonly vp: Viewport) {
    this.c = vp.canvas.getContext('2d', { alpha: false })!;
    this.fc = this.flash.getContext('2d')!;
  }

  get ctx(): Ctx {
    return this.c;
  }

  drawWorld(w: World, cam: Camera, time: number): void {
    const { c } = this;
    const { dpr, layout: l } = this.vp;
    const theme = THEMES[w.stage.theme];
    const s = l.scale;
    w.skyHeight = (l.groundY - l.field.y) / s + 90;

    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = '#12162b';
    c.fillRect(0, 0, l.w, l.h);
    c.save();
    c.beginPath();
    c.rect(l.field.x, l.field.y, l.field.w, l.field.h);
    c.clip();

    const m = w.fx.shakeMag;
    const sx = m ? Math.sin(time * 71) * m * 0.7 : 0;
    const sy = m ? Math.cos(time * 93) * m * 0.7 : 0;
    // 월드 좌표계: 원점 = 월드 x 0, 지면 y 0
    c.translate(-cam.x * s + sx, l.groundY + sy);
    c.scale(s, s);

    const x0 = cam.x - 40;
    const x1 = cam.x + cam.visible(l) + 40;
    this.background(theme, l, cam.x, x0, x1, time);
    this.base(w.allyBase, time);
    this.base(w.enemyBase, time);

    this.flatRings(w.fx);
    const units = [...w.units].sort((a, b) => a.lane - b.lane);
    for (const u of units) if (u.x > x0 - 80 && u.x < x1 + 80) this.shadow(u);
    this.ghosts(w.fx);
    for (const u of units) if (u.x > x0 - 80 && u.x < x1 + 80) this.unit(u);
    for (const p of w.projectiles) this.projectile(p, time);
    this.effects(w.fx);
    for (const u of units) this.healthBar(u);
    this.floatTexts(w.fx, s);
    c.restore();
  }

  // ───────────────────────── 배경 / 성 ─────────────────────────

  private background(t: Theme, l: Viewport['layout'], camX: number, x0: number, x1: number, time: number): void {
    const { c } = this;
    const top = (l.field.y - l.groundY) / l.scale - 30;
    const bottom = (l.field.y + l.field.h - l.groundY) / l.scale + 30;
    const w = x1 - x0;
    const sky = c.createLinearGradient(0, top, 0, 0);
    sky.addColorStop(0, t.sky[0]);
    sky.addColorStop(1, t.sky[1]);
    c.fillStyle = sky;
    c.fillRect(x0, top, w, -top + 10);

    c.globalAlpha = 0.35;
    const sunX = camX * 0.9 + w * 0.68;
    ell(c, sunX, top * 0.68, 62, 62, t.sun);
    c.globalAlpha = 0.9;
    ell(c, sunX, top * 0.68, 40, 40, t.sun);
    c.globalAlpha = 0.5;
    for (let i = 0; i < 8; i++) {
      const cx = ((i * 337 + time * 7 * (1 + (i % 3) * 0.4)) % 2200) - 250 + camX * 0.7;
      const cy = top * (0.5 + ((i * 37) % 40) / 100);
      ell(c, cx, cy, 44, 11, '#ffffff');
      ell(c, cx + 14, cy - 8, 22, 12, '#ffffff');
    }
    c.globalAlpha = 1;

    this.hills(t.far, camX * 0.75, x0, x1, 150, 70, 0.011);
    this.hills(t.near, camX * 0.45, x0, x1, 78, 34, 0.017);

    c.fillStyle = t.ground;
    c.fillRect(x0, -14, w, bottom + 14);
    c.fillStyle = t.path;
    c.beginPath();
    c.moveTo(x0, -6);
    for (let x = Math.floor(x0 / 40) * 40; x <= x1 + 40; x += 40) c.lineTo(x, -5 + Math.sin(x * 0.03) * 3);
    for (let x = Math.ceil(x1 / 40) * 40 + 40; x >= x0 - 40; x -= 40) c.lineTo(x, 34 + Math.sin(x * 0.021) * 4);
    c.closePath();
    c.fill();
    // 풀/자갈
    for (let i = Math.floor(x0 / 46); i * 46 < x1; i++) {
      const h = Math.abs(Math.sin(i * 127.1) * 43758.5) % 1;
      const y = 48 + h * Math.max(10, bottom - 60);
      const x = i * 46 + h * 30;
      poly(c, [x - 6, y, x - 4, y - 8, x - 1, y - 2, x + 1, y - 11, x + 3, y - 2, x + 6, y - 7, x + 7, y], t.tuft, 0);
    }
  }

  private hills(color: string, off: number, x0: number, x1: number, base: number, amp: number, f: number): void {
    const { c } = this;
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x0, 0);
    for (let x = Math.floor(x0 / 24) * 24; x <= x1 + 24; x += 24) {
      const u = x - off;
      c.lineTo(x, -(base + Math.sin(u * f) * amp * 0.6 + Math.sin(u * f * 2.7 + 1.3) * amp * 0.4));
    }
    c.lineTo(x1 + 24, 0);
    c.closePath();
    c.fill();
  }

  private base(b: Base, time: number): void {
    const { c } = this;
    const ally = b.team === 'ally';
    const wall = ally ? '#b9c4dc' : '#6e5a70';
    const dark = ally ? '#8e9cbb' : '#4e3f52';
    const roof = ally ? '#3f7fe0' : '#b8303a';
    c.save();
    c.translate(b.x + (b.hitFlash > 0 ? Math.sin(time * 90) * 2.5 : 0), 0);
    if (ally) c.scale(-1, 1);
    // 이하 +x = 성 안쪽(화면 밖 방향)
    const ruined = b.hp <= 0;
    if (ruined) {
      poly(c, [-10, 14, -6, -36, 12, -22, 30, -66, 52, -30, 80, -58, 104, -20, 150, 14], dark);
      c.restore();
      return;
    }
    const tower = (x: number, w: number, h: number): void => {
      poly(c, [x, 14, x, -h, x + w, -h, x + w, 14], wall);
      for (let i = 0; i < 3; i++) poly(c, [x - 3 + (i * (w - 4)) / 2.3, -h, x - 3 + (i * (w - 4)) / 2.3, -h - 10, x + 6 + (i * (w - 4)) / 2.3, -h - 10, x + 6 + (i * (w - 4)) / 2.3, -h], dark);
    };
    tower(60, 80, 150);
    poly(c, [52, -150, 100, -215, 148, -150], roof);
    const f = Math.sin(time * 4) * 4;
    limb(c, 100, -215, 100, -244, 2, '#5b4630');
    poly(c, [100, -244, 128, -236 + f, 100, -226], roof, 1.5);
    poly(c, [20, 14, 20, -84, 90, -84, 90, 14], wall);
    tower(-6, 38, 112);
    poly(c, [-13, -112, 13, -154, 39, -112], roof);
    // 성문과 창문
    c.fillStyle = '#2a2335';
    c.beginPath();
    c.arc(58, -28, 17, Math.PI, 0);
    c.lineTo(75, 14);
    c.lineTo(41, 14);
    c.fill();
    c.fillStyle = ally ? '#ffe28a' : '#ff7a4a';
    c.fillRect(8, -92, 9, 14);
    c.fillRect(92, -124, 12, 18);
    // 손상 균열
    const dmg = 1 - b.hp / b.maxHp;
    c.strokeStyle = '#2a2335';
    c.lineWidth = 2.5;
    for (let i = 0; i < Math.floor(dmg * 6); i++) {
      const cx = 4 + ((i * 41) % 110);
      const cy = -20 - ((i * 29) % 70);
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx + 7, cy + 9);
      c.lineTo(cx + 2, cy + 17);
      c.lineTo(cx + 11, cy + 27);
      c.stroke();
    }
    if (b.hitFlash > 0) {
      c.globalAlpha = b.hitFlash * 5;
      poly(c, [-6, 14, -6, -112, 60, -112, 60, -150, 140, -150, 140, 14], '#ffffff', 0);
      c.globalAlpha = 1;
    }
    c.restore();
  }

  // ───────────────────────── 유닛 ─────────────────────────

  private shadow(u: Unit): void {
    const k = Math.max(0.35, 1 - u.alt / 500);
    this.c.globalAlpha = 0.28 * k;
    ell(this.c, u.x, u.lane, u.def.radius * 1.45 * k, 6 * k * u.def.size, '#000000');
    this.c.globalAlpha = 1;
  }

  private pose(u: Unit): Pose {
    return { t: u.animT, moving: u.moving, atk: u.attackAnim, phase: u instanceof Biho ? u.phase : undefined };
  }

  private paint(c: Ctx, u: Unit): void {
    c.scale(u.facing * u.def.size, u.def.size);
    if (u instanceof Biho && u.tilt) {
      c.translate(0, -30);
      c.rotate(u.tilt);
      c.translate(0, 30);
    }
    drawLook(c, u.def.look, this.pose(u));
  }

  private unit(u: Unit): void {
    const { c } = this;
    const y = u.lane - u.alt;
    if (u.shield > 0) {
      const r = u.height * 0.72;
      c.globalAlpha = 0.22;
      ell(c, u.x, y - u.height * 0.5, r * 1.15, r, '#ffe28a');
      c.globalAlpha = 0.8;
      c.strokeStyle = '#ffe28a';
      c.lineWidth = 2.5;
      c.stroke();
      c.globalAlpha = 1;
    }
    c.save();
    c.translate(u.x, y);
    this.paint(c, u);
    c.restore();

    if (u.hitFlash > 0) this.whiteFlash(u, y);
    this.statusFx(u, y);
  }

  /** 유닛을 보조 캔버스에 그린 뒤 source-atop 으로 하얗게 칠해 겹쳐 그림 */
  private whiteFlash(u: Unit, y: number): void {
    const { c, fc, flash } = this;
    const px = this.vp.layout.scale * this.vp.dpr;
    const half = 105 * u.def.size;
    const size = Math.ceil(half * 2 * px);
    if (flash.width < size) flash.width = flash.height = size;
    fc.setTransform(1, 0, 0, 1, 0, 0);
    fc.globalCompositeOperation = 'source-over';
    fc.globalAlpha = 1;
    fc.clearRect(0, 0, size, size);
    fc.setTransform(px, 0, 0, px, half * px, half * 1.5 * px);
    fc.save();
    this.paint(fc, u);
    fc.restore();
    fc.setTransform(1, 0, 0, 1, 0, 0);
    fc.globalCompositeOperation = 'source-atop';
    fc.fillStyle = '#ffffff';
    fc.fillRect(0, 0, size, size);
    c.globalAlpha = Math.min(0.9, u.hitFlash * 9);
    c.drawImage(flash, 0, 0, size, size, u.x - half, y - half * 1.5, half * 2, half * 2);
    c.globalAlpha = 1;
  }

  private statusFx(u: Unit, y: number): void {
    const { c } = this;
    const t = u.animT;
    if (u.slows.length) {
      c.globalAlpha = 0.55;
      c.strokeStyle = '#8fdcff';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(u.x, y, u.def.radius * 1.3, 6, 0, 0, TAU);
      c.stroke();
      c.globalAlpha = 1;
    }
    if (u.burnT > 0) {
      for (let i = 0; i < 3; i++) {
        const k = (t * 1.8 + i / 3) % 1;
        c.globalAlpha = 1 - k;
        ell(c, u.x + Math.sin(i * 5 + t * 6) * u.def.radius * 0.7, y - u.height * (0.25 + k * 0.6), 4 * (1 - k) + 1.5, 6 * (1 - k) + 1.5, i % 2 ? '#ffd257' : '#ff7a2e');
      }
      c.globalAlpha = 1;
    }
    if (u.stun > 0) {
      for (let i = 0; i < 3; i++) {
        const a = u.stun * 7 + (i * TAU) / 3;
        ell(c, u.x + Math.cos(a) * 15 * u.def.size, y - u.height - 10 + Math.sin(a) * 4, 3.5, 3.5, '#ffe75c');
      }
    }
  }

  private healthBar(u: Unit): void {
    const boss = u.team === 'enemy' && u.def.size > 1.5;
    if (u.invulnerable || (!boss && u.hp >= u.maxHp && u.shield <= 0)) return;
    const { c } = this;
    const w = boss ? 90 : 26 + u.def.size * 10;
    const h = boss ? 8 : 5;
    const x = u.x - w / 2;
    const y = u.lane - u.height - (boss ? 26 : 14);
    c.fillStyle = '#10131f';
    c.fillRect(x - 1.5, y - 1.5, w + 3, h + 3);
    c.fillStyle = u.team === 'ally' ? '#58d36f' : '#ff5a4f';
    c.fillRect(x, y, (w * u.hp) / u.maxHp, h);
    if (u.shield > 0) {
      c.fillStyle = '#ffe28a';
      c.fillRect(x, y, w * Math.min(1, u.shield / u.maxHp), h * 0.5);
    }
  }

  // ───────────────────────── 투사체 / 이펙트 ─────────────────────────

  private projectile(p: Projectile, time: number): void {
    const { c } = this;
    c.save();
    c.translate(p.x, p.lane - p.y);
    c.rotate(p.angle);
    const big = p.opts.crit ? 1.5 : 1;
    c.scale(big, big);
    switch (p.look) {
      case 'arrow':
      case 'bone':
        limb(c, -13, 0, 7, 0, 2, p.opts.crit ? '#ffd23e' : p.look === 'bone' ? '#ece7d6' : '#b98246');
        poly(c, [6, -4, 15, 0, 6, 4], '#eef2fb', 1.2);
        break;
      case 'ice':
        poly(c, [-12, 0, 0, -6, 15, 0, 0, 6], '#bff0ff', 1.5);
        break;
      default: {
        const col = p.look === 'fire' ? ['#ff5a1f', '#ffd257'] : p.look === 'dark' ? ['#8d1fe0', '#f0b8ff'] : ['#ffe28a', '#ffffff'];
        const r = 8 + Math.sin(time * 40);
        c.globalAlpha = 0.5;
        poly(c, [-28, 0, 0, -r, 0, r], col[0]!, 0);
        c.globalAlpha = 1;
        ell(c, 0, 0, r, r, col[0]!);
        ell(c, 1, 0, r * 0.55, r * 0.55, col[1]!);
      }
    }
    c.restore();
  }

  /** 강하 자세의 비호를 금빛 실루엣으로 한 번만 그려 두고 재사용 */
  private ghostSprite(): HTMLCanvasElement {
    if (this.ghostImg) return this.ghostImg;
    const img = document.createElement('canvas');
    img.width = img.height = GHOST_HALF * 4;
    const g = img.getContext('2d')!;
    g.setTransform(2, 0, 0, 2, GHOST_HALF * 2, GHOST_HALF * 2.8);
    drawLook(g, 'biho', { t: 0, moving: false, atk: 0, phase: 'entry' });
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(255, 205, 70, .88)';
    g.fillRect(0, 0, img.width, img.height);
    this.ghostImg = img;
    return img;
  }

  /** 급강하 궤적 잔상 */
  private ghosts(fx: Effects): void {
    const { c } = this;
    if (!fx.ghosts.length) return;
    const img = this.ghostSprite();
    for (const g of fx.ghosts) {
      c.save();
      c.globalAlpha = (g.life / g.max) * 0.5;
      c.translate(g.x, g.lane - g.alt);
      c.scale(g.dir * g.size, g.size);
      c.translate(0, -30);
      c.rotate(g.rot);
      c.translate(0, 30);
      c.drawImage(img, -GHOST_HALF, -GHOST_HALF * 1.4, GHOST_HALF * 2, GHOST_HALF * 2);
      c.restore();
    }
    if (fx.ghosts.length > 1) {
      // 잔상을 잇는 금빛 궤적
      c.lineCap = 'round';
      for (let i = 1; i < fx.ghosts.length; i++) {
        const a = fx.ghosts[i - 1]!;
        const b = fx.ghosts[i]!;
        if (Math.abs(a.x - b.x) > 160 || b.alt > a.alt) continue;
        c.globalAlpha = (b.life / b.max) * 0.6;
        c.strokeStyle = '#ffd257';
        c.lineWidth = 16 * (b.life / b.max);
        c.beginPath();
        c.moveTo(a.x, a.lane - a.alt - 32);
        c.lineTo(b.x, b.lane - b.alt - 32);
        c.stroke();
      }
    }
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
    c.ellipse(r.x, -r.y, rad, r.flat ? rad * 0.24 : rad, 0, 0, TAU);
    c.stroke();
    c.globalAlpha = 1;
  }

  private flatRings(fx: Effects): void {
    for (const r of fx.rings) if (r.flat) this.ring(r);
  }

  private effects(fx: Effects): void {
    const { c } = this;
    for (const r of fx.rings) if (!r.flat) this.ring(r);
    for (const s of fx.slashes) {
      const k = s.life / s.max;
      const e = 1 - k;
      c.save();
      c.translate(s.x, -s.y);
      c.scale(s.dir, 1);
      c.globalAlpha = Math.min(1, k * 1.6);
      if (s.kind === 'breath') {
        const len = s.size * easeOut(Math.min(1, e * 1.8));
        poly(c, [10, -18, len, -14 - len * 0.16, len + 12, 14, len * 0.95, 34, 10, -6], s.color, 0);
        poly(c, [10, -15, len * 0.8, -8, len * 0.85, 14, 10, -8], '#fff0b8', 0);
      } else if (s.kind === 'claw') {
        // 세 줄 발톱 자국
        for (let i = -1; i <= 1; i++) {
          const ox = s.size * 0.45 + i * 17;
          const y1 = -44;
          const y2 = lerp(-44, 40, easeOut(Math.min(1, e * 2)));
          c.fillStyle = i === 0 ? '#fffbe8' : s.color;
          c.beginPath();
          c.moveTo(ox + 12, y1);
          c.quadraticCurveTo(ox + 26, (y1 + y2) / 2, ox - 8, y2);
          c.quadraticCurveTo(ox + 12, (y1 + y2) / 2, ox + 12, y1);
          c.fill();
          c.strokeStyle = '#b4540f';
          c.lineWidth = 1.2;
          c.stroke();
        }
      } else {
        const r = s.size;
        const a = lerp(-1.3, 0.9, easeOut(e));
        c.fillStyle = s.color;
        c.beginPath();
        c.arc(0, 0, r, a - 1.1, a);
        c.arc(-r * 0.22, 0, r * 0.82, a, a - 1.1, true);
        c.fill();
      }
      c.restore();
    }
    for (const p of fx.particles) {
      c.globalAlpha = Math.min(1, (p.life / p.max) * 1.5);
      c.fillStyle = p.color;
      c.fillRect(p.x - p.size / 2, -p.y - p.size / 2, p.size, p.size);
    }
    c.globalAlpha = 1;
  }

  private floatTexts(fx: Effects, scale: number): void {
    // 작은 화면에서도 읽히도록 최소 11px 정도를 보장
    const boost = Math.max(1, 0.75 / scale);
    for (const t of fx.texts) {
      const k = t.life / t.max;
      this.c.globalAlpha = Math.min(1, k * 2.5);
      const pop = 1 + Math.max(0, k - 0.8) * 2;
      text(this.c, t.text, t.x, -t.y, t.size * boost * pop, t.color, { align: 'center', weight: 800, outline: '#171a2c' });
    }
    this.c.globalAlpha = 1;
  }

}

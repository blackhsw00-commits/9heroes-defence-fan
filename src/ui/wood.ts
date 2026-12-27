import { E, INK, L, P, at, type Ctx } from '../entities/art';
import { clamp } from '../utils/math';
import { text, type Rect } from './draw';

/** 원작풍 나무판·양피지 UI 부품 */
export const W = {
  wood: '#c98d45', woodHi: '#e6b061', woodDark: '#7a4a22', plank: '#6b4423', plankDark: '#523216',
  paper: '#f3e5bf', ink: INK, cream: '#fff3d0', yellow: '#ffd23e', panel: '#2a1c14', dim: '#c9b08a',
};

const rnd = (i: number): number => Math.abs(Math.sin(i * 91.7 + 1.7) * 9301.3) % 1;

/** 결이 굵은 어두운 나무벽. 정적이라 한 번만 그려 두고 재사용 */
let wall: { key: string; img: HTMLCanvasElement } | null = null;
export function plankWall(c: Ctx, r: Rect): void {
  const k = Math.min(2, c.getTransform().a);
  const key = [Math.round(r.w), Math.round(r.h), k].join();
  if (wall?.key !== key) {
    const img = document.createElement('canvas');
    img.width = Math.ceil(r.w * k);
    img.height = Math.ceil(r.h * k);
    const g = img.getContext('2d')!;
    g.scale(k, k);
    paintWall(g, r.w, r.h);
    wall = { key, img };
  }
  c.drawImage(wall.img, r.x, r.y, r.w, r.h);
}

function paintWall(c: Ctx, w: number, h: number): void {
  c.fillStyle = '#4a3022';
  c.fillRect(0, 0, w, h);
  const n = Math.max(6, Math.round(h / 52));
  const ph = h / n;
  c.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const y = i * ph;
    c.fillStyle = ['#6a4a34', '#5e4030', '#735238'][i % 3]!;
    c.fillRect(0, y + 1.5, w, ph - 3);
    // 옆으로 흐르는 나뭇결과 옹이
    for (let q = 0; q < 6; q++) {
      const yy = y + ph * (0.14 + q * 0.145);
      let d = `M0,${yy}`;
      for (let x = 0; x < w; x += 90) d += ` q${30 + rnd(x + i) * 20},${(rnd(x + q + i * 7) - 0.5) * 9} 90,0`;
      L(c, d, q % 3 ? 'rgba(48,26,16,.5)' : 'rgba(150,108,72,.4)', 1 + rnd(q + i) * 2);
    }
    for (let q = 0; q < w / 340; q++) {
      const x = 60 + rnd(i * 5 + q) * w;
      E(c, x, y + ph * 0.5, 15, ph * 0.17, '#432b1d', 0);
      E(c, x, y + ph * 0.5, 8, ph * 0.09, '#2c1a12', 0);
      L(c, `M${x - 26},${y + ph * 0.5} Q${x},${y + ph * 0.12} ${x + 28},${y + ph * 0.5} Q${x},${y + ph * 0.88} ${x - 26},${y + ph * 0.5}`, 'rgba(40,22,14,.6)', 1.6);
    }
    L(c, `M0,${y} L${w},${y}`, '#1e120c', 3.4);
    L(c, `M0,${y + 3} L${w},${y + 3}`, 'rgba(190,140,96,.35)', 1.4);
  }
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(0,0,0,.1)');
  g.addColorStop(1, 'rgba(0,0,0,.42)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

/** 모서리가 뜯긴 나무 팻말 */
export function woodBoard(c: Ctx, r: Rect, rad = 7, fill: string = W.wood): void {
  const { x, y, w, h } = r;
  const j = Math.min(4, h * 0.1);
  const q = Math.min(rad, h * 0.2);
  const d = `M${x + q},${y + j * 0.4} L${x + w * 0.3},${y} L${x + w * 0.62},${y + j * 0.5} L${x + w - q},${y} L${x + w},${y + q} L${x + w - j * 0.7},${y + h * 0.4} L${x + w},${y + h * 0.7} L${x + w - q * 0.7},${y + h} L${x + w * 0.55},${y + h - j * 0.4} L${x + w * 0.24},${y + h} L${x + q * 0.6},${y + h - j * 0.2} L${x},${y + h - q} L${x + j * 0.7},${y + h * 0.56} L${x},${y + h * 0.3} L${x + j * 0.3},${y + q} Z`;
  const p = new Path2D(d);
  c.lineJoin = 'round';
  c.strokeStyle = INK;
  c.lineWidth = 4;
  c.stroke(p);
  c.fillStyle = fill;
  c.fill(p);
  c.save();
  c.clip(p);
  c.fillStyle = 'rgba(70,26,0,.3)';
  c.fillRect(x, y + h * 0.82, w, h);
  c.fillStyle = 'rgba(255,240,190,.42)';
  c.fillRect(x, y, w, Math.max(2, h * 0.1));
  // 나뭇결
  c.globalAlpha *= 0.42;
  for (let i = 0; i < 3; i++) {
    const yy = y + h * (0.3 + i * 0.2);
    L(c, `M${x},${yy} Q${x + w * 0.25},${yy + (i - 1) * 4} ${x + w * 0.5},${yy} T${x + w},${yy + (i - 1) * 2}`, '#7a4416', 1.3);
  }
  L(c, `M${x + w * 0.04},${y + h * 0.5} l${Math.min(18, w * 0.1)},0 M${x + w * 0.96},${y + h * 0.36} l${-Math.min(14, w * 0.09)},1`, '#4a2408', 2);
  c.restore();
}

/** 못으로 박은 누런 양피지 */
export function paper(c: Ctx, r: Rect): void {
  const pts: string[] = [];
  const e = (i: number): number => rnd(i + 3) * 8;
  const n = 12;
  for (let i = 0; i <= n; i++) pts.push(`${r.x + (r.w * i) / n},${r.y + e(i)}`);
  for (let i = 1; i <= n; i++) pts.push(`${r.x + r.w - e(i + 20)},${r.y + (r.h * i) / n}`);
  for (let i = n - 1; i >= 0; i--) pts.push(`${r.x + (r.w * i) / n},${r.y + r.h - e(i + 40)}`);
  for (let i = n - 1; i > 0; i--) pts.push(`${r.x + e(i + 60)},${r.y + (r.h * i) / n}`);
  const p = new Path2D(`M${pts.join(' L')} Z`);
  c.save();
  c.translate(3, 5);
  c.fillStyle = 'rgba(0,0,0,.45)';
  c.fill(p);
  c.restore();
  c.fillStyle = '#f1e8c4';
  c.fill(p);
  c.save();
  c.clip(p);
  c.strokeStyle = 'rgba(176,136,70,.35)';
  c.lineWidth = 22;
  c.stroke(p);
  c.strokeStyle = 'rgba(150,110,50,.3)';
  c.lineWidth = 9;
  c.stroke(p);
  c.restore();
  c.strokeStyle = '#4a3018';
  c.lineWidth = 2.4;
  c.stroke(p);
  for (const [x, y] of [[r.x + 15, r.y + 15], [r.x + r.w - 15, r.y + 15], [r.x + 15, r.y + r.h - 15], [r.x + r.w - 15, r.y + r.h - 15]] as const) {
    E(c, x, y, 7, 7, '#8a8a90', 2);
    E(c, x - 2, y - 2, 2, 1.6, '#ffffff', 0);
  }
}

export function food(c: Ctx, x: number, y: number, s: number): void {
  at(c, x, y, -0.42, () => {
    P(c, 'M-14,3 Q-15,-7 -2,-8.6 Q12,-10 14,-2 Q14,6 2,7 Q-11,9.6 -14,3 Z', '#8a3a3e', 2.2);
    P(c, 'M-12,0 Q-12,-7 -1,-8 Q11,-9 12,-3 Q11,3 1,4 Q-9,6 -12,0 Z', '#e08a8c', 1.2);
    P(c, 'M-7,-0.6 Q-7,-4 0,-5 Q7,-5.4 7,-2.6 Q5,0.6 0,1 Q-5,2 -7,-0.6 Z', '#f6b8b4', 0);
  }, s / 12);
}

export function superFood(c: Ctx, x: number, y: number, s: number): void {
  at(c, x, y, 0.7, () => {
    P(c, 'M-3,6 L-3,14 Q-7,17 -3,19 Q0,21 3,19 Q7,17 3,14 L3,6 Z', '#fff6e6', 2);
    P(c, 'M-10,-3 Q-10,-14 0,-14 Q10,-14 10,-3 Q9,8 0,9 Q-9,8 -10,-3 Z', '#a83a2a', 2.2);
    L(c, 'M-5,-5 Q-5,-10 0,-10', '#f0a080', 2.4);
  }, s / 15);
}

/** 생명 포션 게이지 */
export function potionOrb(c: Ctx, x: number, y: number, r: number, v: number, max: number, time: number): void {
  // 풀숲
  for (const [a, k] of [[-2.7, 1], [-2.1, 1.15], [-1.1, 1.1], [-0.5, 1], [2.8, 1], [0.2, 0.95]] as const) {
    at(c, x + Math.cos(a) * r * 1.02, y + Math.sin(a) * r * 1.02, a, () => P(c, 'M-4,-8 Q12,-14 24,0 Q12,12 -4,8 Z', '#7fc23a', 2), (r / 42) * k);
  }
  // 갈색·크림색이 번갈아 박힌 나무 테
  E(c, x, y, r * 1.14, r * 1.14, '#8a5630', 3);
  for (let i = 0; i < 12; i += 1) {
    const a0 = (i * Math.PI) / 6 + 0.13;
    c.beginPath();
    c.arc(x, y, r * 1.09, a0, a0 + 0.3);
    c.arc(x, y, r * 0.93, a0 + 0.3, a0, true);
    c.closePath();
    c.fillStyle = i % 2 ? '#f0dcae' : '#5e3418';
    c.fill();
    c.strokeStyle = 'rgba(40,16,4,.7)';
    c.lineWidth = 1;
    c.stroke();
  }
  E(c, x, y, r * 0.89, r * 0.89, '#0d3a4c', 2.6);
  c.save();
  c.beginPath();
  c.arc(x, y, r * 0.86, 0, Math.PI * 2);
  c.clip();
  const top = y + r * 0.86 - r * 1.72 * clamp(v / max, 0, 1);
  const g = c.createRadialGradient(x, y, r * 0.1, x, y, r);
  g.addColorStop(0, '#e6ffff');
  g.addColorStop(0.55, '#7ce8f4');
  g.addColorStop(1, '#1fa4c8');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(x - r, y + r);
  c.lineTo(x - r, top);
  for (let i = 0; i <= 8; i++) c.lineTo(x - r + (r * 2 * i) / 8, top + Math.sin(time * 4 + i * 1.2) * 1.6);
  c.lineTo(x + r, y + r);
  c.fill();
  c.restore();
  E(c, x - r * 0.42, y - r * 0.5, r * 0.18, r * 0.1, 'rgba(255,255,255,.85)', 0, -0.6);
  at(c, x, y - r * 0.95, 0, () => { P(c, 'M0,-13 Q9,0 7,5 Q0,12 -7,5 Q-9,0 0,-13 Z', '#8ff0ff', 2); E(c, -2.4, 2, 1.6, 2.6, '#ffffff', 0); }, r / 36);
  text(c, String(Math.floor(v + 1e-6)), x, y - r * 0.16, r * 0.62, W.yellow, { align: 'center', weight: 900, outline: '#6a3a08' });
  text(c, String(max), x, y + r * 0.42, r * 0.46, '#2a3fae', { align: 'center', weight: 900, outline: '#e6fbff' });
}

export function lock(c: Ctx, x: number, y: number, s: number): void {
  at(c, x, y, 0, () => {
    c.strokeStyle = W.ink; c.lineWidth = 6; c.beginPath(); c.arc(0, -4, 6.5, Math.PI, 0); c.stroke();
    c.strokeStyle = '#cfd6e2'; c.lineWidth = 2.8; c.beginPath(); c.arc(0, -4, 6.5, Math.PI, 0); c.stroke();
    P(c, 'M-10,-4 L10,-4 L9,11 L-9,11 Z', '#d9a63c', 2.2);
    E(c, 0, 2, 2.2, 2.2, W.ink, 0);
  }, s / 12);
}

export function crown(c: Ctx, x: number, y: number, s: number): void {
  at(c, x, y, 0, () => P(c, 'M-11,6 L-13,-7 L-5,-1 L0,-11 L5,-1 L13,-7 L11,6 Z', '#ffd23e', 2.2), s / 12);
}

/** 두꺼운 검은 테를 두른 유리 구슬: 별빛 폭발, 불꽃 라인, 유성 */
export function skillIcon(c: Ctx, i: number, x: number, y: number, r: number): void {
  at(c, x, y, 0, () => {
    E(c, 0, 0, 21.5, 21.5, '#0e0b10', 0);
    c.save();
    c.beginPath();
    c.arc(0, 0, 18, 0, Math.PI * 2);
    c.clip();
    const g = c.createRadialGradient(-5, -6, 2, 0, 0, 20);
    for (const [o, col] of ([[[0, '#ffffff'], [0.35, '#fff2b0'], [0.75, '#c08a2a'], [1, '#3a2408']], [[0, '#ffd23a'], [0.4, '#f2701a'], [0.72, '#b8241a'], [1, '#2a1a4a']], [[0, '#8a94c8'], [0.4, '#3a4478'], [1, '#0c0c1c']]] as const)[i]!) g.addColorStop(o, col);
    c.fillStyle = g;
    c.fillRect(-20, -20, 40, 40);
    if (i === 0) {
      P(c, 'M0,-17 L3.6,-6 L13,-12 L7,-2 L18,1 L7,4 L12,14 L2,7 L-2,17 L-4,7 L-14,11 L-8,2 L-18,-2 L-7,-4 L-11,-14 L-3,-7 Z', '#fffbe0', 0);
      E(c, 0, 0, 5.4, 5.4, '#ffffff', 0);
    } else if (i === 1) {
      P(c, 'M-12,18 Q-20,2 -6,-13 Q-6,-3 0,-7 Q0,-14 7,-17 Q6,-7 12,-2 Q19,8 10,19 Z', '#ff9a1e', 0);
      P(c, 'M-7,18 Q-11,6 -1,-4 Q1,4 6,3 Q12,10 5,19 Z', '#ffe45a', 0);
      P(c, 'M-3,18 Q-4,10 1,6 Q5,12 2,19 Z', '#ffffff', 0);
    } else {
      P(c, 'M-20,-20 Q0,-14 10,0 L0,12 Q-14,2 -20,-20 Z', '#ff7a1e', 0);
      P(c, 'M-15,-14 Q0,-9 7,1 L1,8 Q-9,0 -15,-14 Z', '#ffe04a', 0);
      E(c, 5, 6, 8.6, 8.6, '#7a4a3a', 1.8);
      E(c, 7.6, 3.6, 2.2, 2, '#4a2a24', 0);
      E(c, 2, 9, 1.6, 1.4, '#4a2a24', 0);
    }
    c.restore();
    E(c, -7, -11, 6.4, 3.4, 'rgba(255,255,255,.7)', 0, -0.6);
    c.strokeStyle = 'rgba(255,255,255,.28)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(0, 0, 16, 0.3, 1.4);
    c.stroke();
  }, r / 21.5);
}

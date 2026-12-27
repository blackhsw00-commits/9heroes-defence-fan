import { E, INK, L, P, at, type Ctx } from '../entities/art';
import { box, rr, text, type Rect } from './draw';

/** 원작풍 나무판·양피지 UI 부품 */
export const W = {
  wood: '#c98d45', woodHi: '#e6b061', woodDark: '#7a4a22', plank: '#6b4423', plankDark: '#523216',
  paper: '#f3e5bf', ink: INK, cream: '#fff3d0', yellow: '#ffd23e', panel: '#2a1c14', dim: '#c9b08a',
};

export function plankWall(c: Ctx, r: Rect): void {
  c.save();
  c.beginPath();
  c.rect(r.x, r.y, r.w, r.h);
  c.clip();
  const n = Math.max(6, Math.round(r.h / 46));
  const h = r.h / n;
  for (let i = 0; i < n; i++) {
    c.fillStyle = i % 2 ? W.plank : '#74492a';
    c.fillRect(r.x, r.y + i * h, r.w, h);
    c.strokeStyle = W.plankDark;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(r.x, r.y + i * h);
    c.lineTo(r.x + r.w, r.y + i * h);
    c.stroke();
    c.lineWidth = 1.4;
    c.globalAlpha = 0.6;
    for (let k = 0; k < 2; k++) {
      const y = r.y + (i + 0.35 + k * 0.32) * h;
      c.beginPath();
      c.moveTo(r.x, y);
      for (let x = 0; x <= r.w; x += 60) c.quadraticCurveTo(r.x + x + 30, y + Math.sin(i * 3 + x * 0.02 + k) * 6, r.x + x + 60, y);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  c.restore();
}

export function woodBoard(c: Ctx, r: Rect, rad = 7, fill: string = W.wood): void {
  box(c, r, rad, fill, W.ink, 2.6);
  c.save();
  rr(c, r, rad);
  c.clip();
  c.fillStyle = 'rgba(255,240,190,.35)';
  c.fillRect(r.x, r.y, r.w, Math.max(2, r.h * 0.12));
  c.fillStyle = 'rgba(60,25,0,.22)';
  c.fillRect(r.x, r.y + r.h * 0.84, r.w, r.h * 0.16);
  c.restore();
}

export function paper(c: Ctx, r: Rect): void {
  const j = 7;
  c.beginPath();
  c.moveTo(r.x + 4, r.y + 3);
  for (let i = 1; i <= 8; i++) c.lineTo(r.x + (r.w * i) / 8, r.y + (i % 2 ? j : 2));
  for (let i = 1; i <= 6; i++) c.lineTo(r.x + r.w - (i % 2 ? j : 2), r.y + (r.h * i) / 6);
  for (let i = 7; i >= 0; i--) c.lineTo(r.x + (r.w * i) / 8, r.y + r.h - (i % 2 ? j : 2));
  for (let i = 5; i > 0; i--) c.lineTo(r.x + (i % 2 ? j : 2), r.y + (r.h * i) / 6);
  c.closePath();
  c.fillStyle = W.paper;
  c.fill();
  c.strokeStyle = W.ink;
  c.lineWidth = 3;
  c.stroke();
}

export function food(c: Ctx, x: number, y: number, s: number): void {
  at(c, x, y, -0.3, () => {
    P(c, 'M-11,2 Q-13,-8 -1,-9 Q11,-10 12,-1 Q12,8 1,7 Q-9,9 -11,2 Z', '#e8867a', 2.2);
    P(c, 'M-7,1 Q-7,-4 0,-5 Q7,-5 8,-1 Q6,3 0,3 Q-5,4 -7,1 Z', '#ffc2b4', 0);
    E(c, 4, -1.6, 2.2, 1.7, '#fff6e6', 1.3);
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
  E(c, x, y, r * 1.12, r * 1.12, '#d9a860', 2.8);
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; c.strokeStyle = '#8a5a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92); c.lineTo(x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 1.1); c.stroke(); }
  E(c, x, y, r * 0.88, r * 0.88, '#12495c', 2.4);
  c.save();
  c.beginPath();
  c.arc(x, y, r * 0.86, 0, Math.PI * 2);
  c.clip();
  const top = y + r * 0.86 - r * 1.72 * Math.min(1, v / max);
  c.fillStyle = '#3fd0e8';
  c.beginPath();
  c.moveTo(x - r, y + r);
  c.lineTo(x - r, top);
  for (let i = 0; i <= 8; i++) c.lineTo(x - r + (r * 2 * i) / 8, top + Math.sin(time * 4 + i * 1.2) * 1.6);
  c.lineTo(x + r, y + r);
  c.fill();
  c.restore();
  E(c, x - r * 0.4, y - r * 0.46, r * 0.17, r * 0.11, 'rgba(255,255,255,.75)', 0, -0.6);
  at(c, x, y - r * 0.93, 0, () => P(c, 'M0,-9 Q7,0 5,4 Q0,9 -5,4 Q-7,0 0,-9 Z', '#8ff0ff', 1.8), r / 38);
  text(c, String(Math.floor(v + 1e-6)), x, y - r * 0.2, r * 0.56, W.yellow, { align: 'center', weight: 900, outline: W.ink });
  text(c, String(max), x, y + r * 0.38, r * 0.4, '#ffffff', { align: 'center', weight: 900, outline: '#1f3f9a' });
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

export function skillIcon(c: Ctx, i: number, x: number, y: number, r: number): void {
  at(c, x, y, 0, () => {
    E(c, 0, 0, 20, 20, ['#fff0b0', '#d9441f', '#3a2f5a'][i]!, 3);
    if (i === 0) { P(c, 'M0,-16 L4,-6 L14,-9 L7,0 L15,8 L4,6 L0,16 L-4,6 L-15,8 L-7,0 L-14,-9 L-4,-6 Z', '#ffc23a', 1.6); E(c, 0, 0, 5, 5, '#ffffff', 0); }
    else if (i === 1) { P(c, 'M-10,12 Q-15,-2 -4,-14 Q-3,-5 3,-9 Q2,-15 7,-17 Q7,-8 12,-3 Q15,8 8,13 Q0,18 -10,12 Z', '#ffa02e', 1.8); P(c, 'M-5,12 Q-7,3 1,-4 Q3,3 7,4 Q7,12 2,14 Q-2,15 -5,12 Z', '#ffe36b', 0); }
    else { P(c, 'M-16,-14 Q-2,-10 6,0 L0,7 Q-10,0 -16,-14 Z', '#ff8a2e', 1.6); P(c, 'M-11,-10 Q-2,-7 4,0 L0,4 Q-7,-2 -11,-10 Z', '#ffe36b', 0); E(c, 6, 6, 8, 8, '#8a5a4a', 2); E(c, 8, 4, 2, 2, '#5a3a30', 0); }
    E(c, -8, -11, 5, 2.6, 'rgba(255,255,255,.55)', 0, -0.6);
  }, r / 21.5);
}

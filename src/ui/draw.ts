import type { Role } from '../data/types';
import { TAU } from '../utils/math';

export type Ctx = CanvasRenderingContext2D;
export interface Rect { x: number; y: number; w: number; h: number }

export const FONT = `"Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR", system-ui, sans-serif`;

export const C = {
  bg: '#12162b', panel: '#1b2140', panelHi: '#2a3260', line: '#46508a',
  text: '#f4f6ff', dim: '#a9b2d8', gold: '#ffc53d', energy: '#4fc3ff',
  ally: '#4f9dff', enemy: '#ff5a4f', good: '#5fd17a',
};

export function text(
  c: Ctx, s: string, x: number, y: number, size: number, color: string = C.text,
  o: { align?: CanvasTextAlign; weight?: number; outline?: string; max?: number } = {},
): void {
  c.font = `${o.weight ?? 700} ${size}px ${FONT}`;
  c.textAlign = o.align ?? 'left';
  c.textBaseline = 'middle';
  if (o.outline) {
    c.strokeStyle = o.outline;
    c.lineWidth = Math.max(2.5, size * 0.22);
    c.lineJoin = 'round';
    c.strokeText(s, x, y, o.max);
  }
  c.fillStyle = color;
  c.fillText(s, x, y, o.max);
}

export function rr(c: Ctx, r: Rect, rad: number): void {
  const k = Math.min(rad, r.w / 2, r.h / 2);
  c.beginPath();
  c.moveTo(r.x + k, r.y);
  c.arcTo(r.x + r.w, r.y, r.x + r.w, r.y + r.h, k);
  c.arcTo(r.x + r.w, r.y + r.h, r.x, r.y + r.h, k);
  c.arcTo(r.x, r.y + r.h, r.x, r.y, k);
  c.arcTo(r.x, r.y, r.x + r.w, r.y, k);
  c.closePath();
}

export function box(c: Ctx, r: Rect, rad: number, fill: string, stroke?: string, lw = 1.5): void {
  rr(c, r, rad);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
}

export function bar(c: Ctx, r: Rect, ratio: number, color: string, back = '#0b0e1e'): void {
  box(c, r, r.h / 2, back);
  if (ratio > 0) {
    c.save();
    rr(c, r, r.h / 2);
    c.clip();
    c.fillStyle = color;
    c.fillRect(r.x, r.y, r.w * Math.min(1, ratio), r.h);
    c.fillStyle = 'rgba(255,255,255,.22)';
    c.fillRect(r.x, r.y, r.w * Math.min(1, ratio), r.h * 0.4);
    c.restore();
  }
  rr(c, r, r.h / 2);
  c.strokeStyle = 'rgba(255,255,255,.25)';
  c.lineWidth = 1;
  c.stroke();
}

/** 역할 아이콘. (x, y) 중심, r 반경 */
export function roleIcon(c: Ctx, role: Role, x: number, y: number, r: number): void {
  c.save();
  c.translate(x, y);
  c.scale(r / 10, r / 10);
  ellipse(c, 0, 0, 10, 'rgba(11,14,30,.78)');
  c.strokeStyle = c.fillStyle = '#ffffff';
  c.lineWidth = 2;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  switch (role) {
    case 'vanguard': // 검
      c.moveTo(-5, 5); c.lineTo(5, -5); c.moveTo(-5, 0); c.lineTo(0, 5); c.stroke(); break;
    case 'ranged': // 활
      c.arc(-3, 0, 6, -1.2, 1.2); c.moveTo(-5, 0); c.lineTo(6, 0); c.moveTo(3, -2.5); c.lineTo(6, 0); c.lineTo(3, 2.5); c.stroke(); break;
    case 'tank': // 방패
      c.moveTo(0, -6); c.lineTo(5, -4); c.lineTo(5, 1); c.lineTo(0, 6.5); c.lineTo(-5, 1); c.lineTo(-5, -4); c.closePath(); c.fill(); break;
    case 'healer': // 십자
      c.fillStyle = '#8dffa6'; c.fillRect(-2, -6, 4, 12); c.fillRect(-6, -2, 12, 4); break;
    case 'mage': // 불꽃
      c.fillStyle = '#ffab3d'; c.moveTo(0, -7); c.quadraticCurveTo(7, 0, 3.5, 5); c.quadraticCurveTo(0, 8, -3.5, 5); c.quadraticCurveTo(-7, 1, -2, -2); c.closePath(); c.fill(); break;
    case 'assassin': // 쌍단검
      c.moveTo(-5, -5); c.lineTo(5, 5); c.moveTo(5, -5); c.lineTo(-5, 5); c.stroke(); break;
    case 'control': // 눈꽃
      c.strokeStyle = '#a8e8ff';
      for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 3 + Math.PI / 6; c.moveTo(-Math.cos(a) * 6.5, -Math.sin(a) * 6.5); c.lineTo(Math.cos(a) * 6.5, Math.sin(a) * 6.5); }
      c.stroke(); break;
    case 'dragon': // 용 날개
      c.moveTo(-6, 4); c.lineTo(-4, -5); c.lineTo(6, -5); c.lineTo(3, -1); c.lineTo(4, 3); c.lineTo(0, 1); c.lineTo(-1, 5); c.closePath(); c.fill(); break;
    case 'paragon': // 별
      c.fillStyle = '#ffe27a';
      for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10 - Math.PI / 2; const q = i % 2 ? 3 : 7; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
      c.closePath(); c.fill(); break;
    case 'biho': // 발톱 자국
      c.strokeStyle = '#ffd257'; c.lineWidth = 2.2;
      for (const d of [-4, 0, 4]) { c.moveTo(d + 2, -5.5); c.quadraticCurveTo(d + 1, 1, d - 2, 5.5); }
      c.stroke(); break;
  }
  c.restore();
}

function ellipse(c: Ctx, x: number, y: number, r: number, fill: string): void {
  c.fillStyle = fill;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

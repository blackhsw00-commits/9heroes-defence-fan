import { TAU } from '../utils/math';

export type Ctx = CanvasRenderingContext2D;

/** 원점 = 발밑, +x = 정면, 위쪽이 -y */
export interface Pose {
  /** 걷기/대기 위상 0~1 (반복) */
  c: number;
  moving: boolean;
  /** 0 = 대기, 0~1 = 공격 진행도(0.5 가 타격 순간) */
  atk: number;
  /** 변신 단계 0~3, 4 = 슈퍼히어로 */
  f: number;
  phase?: 'entry' | 'ground' | 'rise' | 'hover' | 'redive';
}

export const INK = '#211a22';
const cache = new Map<string, Path2D>();
const path = (d: string): Path2D => {
  let p = cache.get(d);
  if (!p) cache.set(d, (p = new Path2D(d)));
  return p;
};

/** SVG 경로를 만화풍 굵은 외곽선으로 그림 */
export function P(c: Ctx, d: string, fill: string, lw = 2.4): void {
  const p = path(d);
  c.fillStyle = fill;
  c.fill(p);
  if (lw > 0) {
    c.strokeStyle = INK;
    c.lineWidth = lw;
    c.lineJoin = c.lineCap = 'round';
    c.stroke(p);
  }
}

/** 채우지 않는 선 */
export function L(c: Ctx, d: string, color = INK, lw = 1.6): void {
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.lineCap = c.lineJoin = 'round';
  c.stroke(path(d));
}

export function E(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, lw = 2.4, rot = 0): void {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, TAU);
  c.fillStyle = fill;
  c.fill();
  if (lw > 0) {
    c.strokeStyle = INK;
    c.lineWidth = lw;
    c.stroke();
  }
}

export function limb(c: Ctx, x1: number, y1: number, x2: number, y2: number, w: number, color: string): void {
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.strokeStyle = INK;
  c.lineWidth = w + 3.6;
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}

/** 휘어진 팔·꼬리·목 */
export function bend(c: Ctx, x1: number, y1: number, qx: number, qy: number, x2: number, y2: number, w: number, color: string): void {
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x1, y1);
  c.quadraticCurveTo(qx, qy, x2, y2);
  c.strokeStyle = INK;
  c.lineWidth = w + 3.6;
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}

/** 원작처럼 눈동자 없는 흰 눈. mad 면 눈썹을 찌푸림. 눈동자는 샴고양이만 있음 */
export function eye(c: Ctx, x: number, y: number, r: number, mad = false, pupil = false): void {
  E(c, x, y, r, r, '#ffffff', 2);
  if (pupil) E(c, x + r * 0.2, y, r * 0.5, r * 0.62, INK, 0);
  if (mad) {
    c.strokeStyle = INK;
    c.lineWidth = 2.2;
    c.beginPath();
    c.moveTo(x - r * 1.2, y - r * 1.25);
    c.lineTo(x + r * 1.1, y - r * 0.55);
    c.stroke();
  }
}

/** 무기 휘두르기 각도: 뒤로 젖힘 → 내려침 → 복귀 */
export function swing(a: number): number {
  if (a <= 0) return 0;
  if (a < 0.35) return (-a / 0.35) * 1.1;
  if (a < 0.55) return -1.1 + ((a - 0.35) / 0.2) * 2.5;
  return 1.4 * (1 - (a - 0.55) / 0.45);
}

/** 앞으로 내지르는 정도 0~1 */
export const thrust = (a: number): number => (a <= 0 ? 0 : a < 0.35 ? -a * 0.8 : a < 0.55 ? -0.28 + ((a - 0.35) / 0.2) * 1.28 : 1 - (a - 0.55) / 0.45);
export const wave = (p: Pose, k = 1, off = 0): number => Math.sin((p.c * k + off) * TAU);

export function at(c: Ctx, x: number, y: number, rot: number, fn: () => void, s = 1): void {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  if (s !== 1) c.scale(s, s);
  fn();
  c.restore();
}

export function muzzle(c: Ctx, x: number, y: number, r: number, color = '#ffd84a'): void {
  at(c, x, y, 0, () => {
    P(c, 'M0,-3 L6,-9 L8,-3 L18,0 L8,3 L6,9 L0,3 Z', color, 1.6);
    E(c, 3, 0, 3, 2.4, '#ffffff', 0);
  }, r);
}

/** 뼈대 깃털 날개(비호용) */
export function wing(c: Ctx, len: number, angle: number, color: string, tip: string, spread = 0.2): void {
  const n = 6;
  c.lineJoin = 'round';
  for (let i = n - 1; i >= 0; i--) {
    const l = len * (1 - i * 0.1);
    const w = len * 0.15;
    c.save();
    c.rotate(angle - i * spread);
    c.beginPath();
    c.moveTo(0, -3);
    c.quadraticCurveTo(-l * 0.55, -w, -l, -w * 0.15);
    c.quadraticCurveTo(-l * 0.6, w * 1.1, 0, 5);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.8;
    c.stroke();
    c.beginPath();
    c.moveTo(-l * 0.62, -w * 0.5);
    c.quadraticCurveTo(-l * 0.8, -w * 0.45, -l * 0.95, -w * 0.12);
    c.quadraticCurveTo(-l * 0.8, w * 0.28, -l * 0.62, w * 0.42);
    c.fillStyle = tip;
    c.fill();
    c.restore();
  }
  E(c, -2, -1, len * 0.15, len * 0.11, tip, 1.6, angle - 0.4);
}

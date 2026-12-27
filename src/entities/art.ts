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

export const INK = '#17121a';

interface Shape { p: Path2D; w: number; h: number }
const cache = new Map<string, Shape>();
const shape = (d: string): Shape => {
  let s = cache.get(d);
  if (s) return s;
  // 명암 폭을 정하기 위한 대략적인 크기(대문자 좌표만 사용)
  const n = (d.replace(/[a-z][^A-Z]*/g, '').match(/-?\d*\.?\d+/g) ?? []).map(Number);
  const xs = n.filter((_, i) => i % 2 === 0);
  const ys = n.filter((_, i) => i % 2 === 1);
  s = { p: new Path2D(d), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
  if (cache.size > 3000) cache.clear();
  cache.set(d, s);
  return s;
};

const mixCache = new Map<string, string>();
/** 색을 어둡게(보랏빛) 또는 밝게. hex 가 아니면 그대로 */
export function tint(col: string, dark: boolean): string {
  if (col.length !== 7 || col[0] !== '#') return col;
  const key = col + (dark ? 'd' : 'l');
  let v = mixCache.get(key);
  if (!v) {
    const ch = [1, 3, 5].map((i) => parseInt(col.slice(i, i + 2), 16));
    const m = dark ? [0.66, 0.6, 0.7] : [0.6, 0.6, 0.64];
    const out = ch.map((x, i) => Math.round(dark ? x * m[i]! : x * m[i]! + 255 * (1 - m[i]!)));
    mixCache.set(key, (v = `rgb(${out.join()})`));
  }
  return v;
}

/** 원작풍 채색: 굵기가 변하는 먹선 + 3단 셀 명암 */
function tone(c: Ctx, p: Path2D, fill: string, lw: number, size: number): void {
  if (lw <= 0) {
    c.fillStyle = fill;
    c.fill(p);
    return;
  }
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = INK;
  // 아래쪽이 두꺼워지는 붓선
  c.lineWidth = lw * 0.82 + 0.5;
  c.save();
  c.translate(0.45, 0.85);
  c.stroke(p);
  c.restore();
  const o = Math.min(5, size * 0.17);
  if (o < 0.5 || fill[0] !== '#') {
    c.fillStyle = fill;
    c.fill(p);
  } else {
    c.save();
    c.clip(p);
    c.fillStyle = tint(fill, true);
    c.fill(p);
    c.translate(-o * 0.7, -o);
    c.fillStyle = fill;
    c.fill(p);
    if (size > 9) {
      c.translate(-o * 0.9, -o * 1.5);
      c.globalAlpha *= 0.42;
      c.fillStyle = tint(fill, false);
      c.translate(o * 0.2, -o * 0.4);
      c.fill(p);
    }
    c.restore();
  }
  c.lineWidth = lw * 0.82;
  c.stroke(p);
}

/** SVG 경로 한 조각 */
export function P(c: Ctx, d: string, fill: string, lw = 2): void {
  const s = shape(d);
  tone(c, s.p, fill, lw, Math.min(s.w, s.h));
}

/** 채우지 않는 선 */
export function L(c: Ctx, d: string, color = INK, lw = 1.4): void {
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.lineCap = c.lineJoin = 'round';
  c.stroke(shape(d).p);
}

export function E(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, lw = 2, rot = 0): void {
  const p = new Path2D();
  p.ellipse(x, y, rx, ry, rot, 0, TAU);
  tone(c, p, fill, lw, Math.min(rx, ry) * 2);
}

/** 굵기가 변하는 휘어진 팔다리·꼬리·목 */
export function tube(c: Ctx, x1: number, y1: number, qx: number, qy: number, x2: number, y2: number, w1: number, w2: number, color: string, lw = 2): void {
  const a: string[] = [];
  const b: string[] = [];
  const n = 9;
  const p = new Path2D();
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const x = u * u * x1 + 2 * u * t * qx + t * t * x2;
    const y = u * u * y1 + 2 * u * t * qy + t * t * y2;
    let dx = 2 * u * (qx - x1) + 2 * t * (x2 - qx);
    let dy = 2 * u * (qy - y1) + 2 * t * (y2 - qy);
    const l = Math.hypot(dx, dy) || 1;
    dx /= l;
    dy /= l;
    const w = (w1 + (w2 - w1) * t) / 2;
    a.push(`${(x + dy * w).toFixed(2)},${(y - dx * w).toFixed(2)}`);
    b.unshift(`${(x - dy * w).toFixed(2)},${(y + dx * w).toFixed(2)}`);
  }
  const r2 = (w2 / 2).toFixed(2);
  const r1 = (w1 / 2).toFixed(2);
  p.addPath(new Path2D(`M${a.join(' L')} A${r2},${r2} 0 0 1 ${b[0]} L${b.join(' L')} A${r1},${r1} 0 0 1 ${a[0]} Z`));
  tone(c, p, color, lw, Math.min(w1, w2) * 1.3 + 1);
}

export function limb(c: Ctx, x1: number, y1: number, x2: number, y2: number, w: number, color: string): void {
  tube(c, x1, y1, (x1 + x2) / 2, (y1 + y2) / 2, x2, y2, w, w, color, 1.8);
}
export function bend(c: Ctx, x1: number, y1: number, qx: number, qy: number, x2: number, y2: number, w: number, color: string): void {
  tube(c, x1, y1, qx, qy, x2, y2, w, w, color);
}

/** 깃털·불꽃 모양 잎사귀: (x1,y1) → (x2,y2) */
export function leaf(c: Ctx, x1: number, y1: number, x2: number, y2: number, w: number, color: string, curve = 0): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l;
  const ny = dx / l;
  const mx = x1 + dx * 0.55 + nx * curve;
  const my = y1 + dy * 0.55 + ny * curve;
  const p = new Path2D(`M${x1},${y1} Q${mx + nx * w},${my + ny * w} ${x2},${y2} Q${mx - nx * w},${my - ny * w} ${x1},${y1} Z`);
  tone(c, p, color, 1.8, w * 1.4);
}

/** 원작의 눈동자 없는 흰 눈. mad 면 눈꺼풀이 비스듬히 덮음 */
export function eye(c: Ctx, x: number, y: number, r: number, mad = false): void {
  E(c, x, y, r + 0.9, r + 1, INK, 0);
  E(c, x, y, r * 0.88, r * 0.92, '#ffffff', 0);
  if (!mad) return;
  c.save();
  c.beginPath();
  c.ellipse(x, y, r + 0.9, r + 1, 0, 0, TAU);
  c.clip();
  c.fillStyle = INK;
  c.beginPath();
  c.moveTo(x - r * 2, y - r * 1.55);
  c.lineTo(x + r * 2, y - r * 0.1);
  c.lineTo(x + r * 2, y - r * 2.5);
  c.lineTo(x - r * 2, y - r * 2.5);
  c.fill();
  c.restore();
  L(c, `M${x - r * 1.3},${y - r * 1.3} L${x + r * 1.35},${y - r * 0.45}`, INK, 2);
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

/** 총구 화염: 흰 심지와 노란 불덩이 */
export function muzzle(c: Ctx, x: number, y: number, r: number, color = '#ffc02e'): void {
  at(c, x, y, 0, () => {
    P(c, 'M-2,-2 Q0,-9 7,-8 Q11,-12 14,-6 L26,-3 L17,1 L22,6 L13,6 Q8,11 4,7 Q-2,6 -2,-2 Z', color, 0);
    P(c, 'M0,-1 Q2,-6 7,-5 Q11,-7 12,-2 L18,-1 L12,2 Q9,6 5,4 Q0,4 0,-1 Z', '#fff6a0', 0);
    E(c, 6, -0.5, 4, 3, '#ffffff', 0);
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
    P(c, `M0,-3 Q${(-l * 0.55).toFixed(1)},${(-w).toFixed(1)} ${(-l).toFixed(1)},${(-w * 0.15).toFixed(1)} Q${(-l * 0.6).toFixed(1)},${(w * 1.1).toFixed(1)} 0,5 Z`, color, 2);
    P(c, `M${(-l * 0.6).toFixed(1)},${(-w * 0.5).toFixed(1)} Q${(-l * 0.8).toFixed(1)},${(-w * 0.45).toFixed(1)} ${(-l * 0.95).toFixed(1)},${(-w * 0.12).toFixed(1)} Q${(-l * 0.8).toFixed(1)},${(w * 0.28).toFixed(1)} ${(-l * 0.6).toFixed(1)},${(w * 0.42).toFixed(1)} L${(-l * 0.68).toFixed(1)},0 Z`, tip, 0);
    L(c, `M${(-l * 0.12).toFixed(1)},1 L${(-l * 0.8).toFixed(1)},${(-w * 0.12).toFixed(1)}`, 'rgba(60,20,0,.5)', 1.1);
    c.restore();
  }
  E(c, -2, -1, len * 0.15, len * 0.11, tip, 1.6, angle - 0.4);
}

import type { Look } from '../data/types';
import { TAU, clamp } from '../utils/math';
import { drawBiho } from './drawBiho';

/** 원점 = 발밑, +x = 정면, 캔버스 좌표(위쪽이 -y). 기본 키는 약 60 */
export interface Pose {
  t: number;
  moving: boolean;
  /** 0 = 대기, 0~1 = 공격 진행도(0.5 가 타격 순간) */
  atk: number;
  /** 비호 전용 */
  phase?: 'entry' | 'ground' | 'rise' | 'hover' | 'redive';
}

type Ctx = CanvasRenderingContext2D;
type Painter = (c: Ctx, p: Pose) => void;

const INK = '#1c1a2b';

export function ell(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, rot = 0): void {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, TAU);
  c.fill();
}

/** 외곽선 있는 타원 */
export function blob(c: Ctx, x: number, y: number, rx: number, ry: number, fill: string, rot = 0, lw = 2): void {
  ell(c, x, y, rx, ry, fill, rot);
  c.strokeStyle = INK;
  c.lineWidth = lw;
  c.stroke();
}

export function poly(c: Ctx, pts: readonly number[], fill: string, lw = 2): void {
  c.beginPath();
  c.moveTo(pts[0]!, pts[1]!);
  for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i]!, pts[i + 1]!);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (lw > 0) {
    c.strokeStyle = INK;
    c.lineWidth = lw;
    c.lineJoin = 'round';
    c.stroke();
  }
}

export function limb(c: Ctx, x1: number, y1: number, x2: number, y2: number, w: number, color: string): void {
  c.lineCap = 'round';
  c.strokeStyle = INK;
  c.lineWidth = w + 3;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}

/** 무기 휘두르기 각도: 뒤로 젖힘 → 내려침 → 복귀 */
export function swing(a: number): number {
  if (a <= 0) return 0;
  if (a < 0.35) return (-a / 0.35) * 1.1;
  if (a < 0.55) return -1.1 + ((a - 0.35) / 0.2) * 2.5;
  return 1.4 * (1 - (a - 0.55) / 0.45);
}

interface Body {
  skin: string;
  cloth: string;
  trim: string;
  leg: string;
  robe?: boolean;
  wide?: number;
  eye?: string;
  lean?: number;
  back?: (c: Ctx, p: Pose) => void;
  head: (c: Ctx, p: Pose) => void;
  /** 손 위치가 원점이며 휘두르기 회전이 적용된 상태로 호출 */
  weapon: (c: Ctx, p: Pose) => void;
  /** 0 이면 휘두르지 않고 앞으로 내미는 시전 동작 */
  swingAmp?: number;
  front?: (c: Ctx, p: Pose) => void;
}

function human(c: Ctx, p: Pose, b: Body): void {
  const w = b.wide ?? 11;
  const step = p.moving ? Math.sin(p.t * 11) : 0;
  const bob = p.moving ? Math.abs(Math.cos(p.t * 11)) * 2 : Math.sin(p.t * 3) * 0.8;
  const cast = p.atk > 0 ? Math.sin(p.atk * Math.PI) : 0;

  if (!b.robe) {
    limb(c, -4, -16, -4 - step * 7, -2, 6, b.leg);
    limb(c, 4, -16, 4 + step * 7, -2, 6, b.leg);
  } else {
    ell(c, -4 - step * 4, -2, 5, 3, INK);
    ell(c, 5 + step * 4, -2, 5, 3, INK);
  }
  c.save();
  c.translate(0, -bob);
  c.rotate((b.lean ?? 0) + (p.moving ? 0.05 : 0) + cast * 0.08);
  b.back?.(c, p);
  if (b.robe) poly(c, [-w * 0.7, -37, w * 0.7, -37, w * 1.25, -4, -w * 1.25, -4], b.cloth);
  else poly(c, [-w * 0.8, -37, w * 0.8, -37, w, -14, -w, -14], b.cloth);
  c.fillStyle = b.trim;
  c.fillRect(-w * 0.92, -20, w * 1.84, 4);
  // 머리
  blob(c, 1, -46, 11.5, 11, b.skin);
  ell(c, 5, -46, 1.7, 2.4, b.eye ?? INK);
  ell(c, 10, -46, 1.5, 2.4, b.eye ?? INK);
  b.head(c, p);
  // 팔 + 무기
  const amp = b.swingAmp ?? 1;
  c.save();
  c.translate(5 + cast * 5 * (1 - Math.min(1, amp)), -31);
  c.rotate(swing(p.atk) * amp);
  limb(c, 0, 0, 9, 4, 5, b.skin);
  c.translate(10, 4);
  b.weapon(c, p);
  c.restore();
  b.front?.(c, p);
  c.restore();
}

function sword(c: Ctx, len: number, w: number, blade: string, hilt: string): void {
  c.save();
  c.rotate(-0.75);
  poly(c, [0, -w, len - w * 1.5, -w, len, 0, len - w * 1.5, w, 0, w], blade, 1.6);
  poly(c, [-2, -w * 2.2, 2, -w * 2.2, 2, w * 2.2, -2, w * 2.2], hilt, 1.4);
  limb(c, -7, 0, -2, 0, 3, hilt);
  c.restore();
}

function staff(c: Ctx, orb: string, glow: string, t: number, r = 5.5): void {
  limb(c, 0, 20, 2, -26, 3, '#7a5533');
  c.globalAlpha *= 0.4;
  ell(c, 2, -31, r * 1.9 + Math.sin(t * 6), r * 1.9 + Math.sin(t * 6), glow);
  c.globalAlpha /= 0.4;
  blob(c, 2, -31, r, r, orb, 0, 1.5);
}

function bow(c: Ctx, p: Pose, color: string): void {
  const pull = p.atk > 0 && p.atk < 0.5 ? p.atk * 2 : 0;
  c.strokeStyle = INK;
  c.lineWidth = 5.5;
  c.beginPath();
  c.arc(-6, 0, 18, -1.15, 1.15);
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = 3;
  c.stroke();
  c.strokeStyle = '#e8e8f0';
  c.lineWidth = 1;
  c.beginPath();
  c.moveTo(1.3, -16.4);
  c.lineTo(1.3 - pull * 13, 0);
  c.lineTo(1.3, 16.4);
  c.stroke();
  if (p.atk < 0.5) limb(c, 1 - pull * 13, 0, 16 - pull * 8, 0, 1, '#d9c39a');
}

/** 깃털 부채꼴 날개. 원점 = 날개 뿌리, angle 이 클수록 위로 치켜듦, spread = 깃털 사이 벌어짐 */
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
  // 어깨 깃
  blob(c, -2, -1, len * 0.15, len * 0.11, tip, angle - 0.4, 1.6);
}

/** 박쥐형 용 날개 */
function dragonWing(c: Ctx, len: number, angle: number, color: string): void {
  c.save();
  c.rotate(angle);
  poly(c, [0, 0, -len * 0.2, -len * 0.75, -len, -len * 0.6, -len * 0.75, -len * 0.3, -len * 0.8, 0, -len * 0.45, -len * 0.08, -len * 0.3, len * 0.18], color);
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(-len * 0.2, -len * 0.75);
  c.lineTo(-len * 0.8, 0);
  c.moveTo(-len * 0.2, -len * 0.75);
  c.lineTo(-len * 0.45, -len * 0.08);
  c.stroke();
  c.restore();
}

function drake(c: Ctx, p: Pose, col: { body: string; belly: string; wing: string; horn: string; eye: string }): void {
  const step = p.moving ? Math.sin(p.t * 9) : 0;
  const flap = Math.sin(p.t * (p.moving ? 8 : 4)) * 0.25;
  const open = p.atk > 0.3 && p.atk < 0.9;
  const lunge = p.atk > 0 ? Math.sin(p.atk * Math.PI) * 7 : 0;
  c.save();
  c.translate(-6, -28);
  dragonWing(c, 44, 0.35 + flap, col.wing);
  c.restore();
  // 꼬리
  c.lineCap = 'round';
  for (const [w, color] of [[13, INK], [9, col.body]] as const) {
    c.strokeStyle = color;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(-16, -20);
    c.quadraticCurveTo(-36, -10, -46, -22 + Math.sin(p.t * 3) * 5);
    c.stroke();
  }
  poly(c, [-45, -30, -56, -24, -44, -16], col.horn);
  limb(c, -11, -14, -13 - step * 7, -2, 8, col.body);
  limb(c, 11, -14, 12 + step * 7, -2, 8, col.body);
  blob(c, 0, -22, 23, 13, col.body);
  ell(c, 3, -16, 15, 6, col.belly);
  // 목과 머리
  limb(c, 16, -26, 25 + lunge, -42, 11, col.body);
  c.save();
  c.translate(29 + lunge, -46);
  c.rotate(open ? -0.1 : 0.05);
  poly(c, [-9, -5, -22, -13, -7, -10], col.horn, 1.5);
  poly(c, [-8, 3, 2, 4, 15, 10 + (open ? 4 : 0), 3, 9 + (open ? 3 : 0), -7, 7], col.belly);
  poly(c, [-10, -7, 2, -9, 18, -2, 18, 4, -2, 5, -10, 5], col.body);
  ell(c, 4, -4, 2.6, 2.2, col.eye);
  c.restore();
  c.save();
  c.translate(-2, -30);
  dragonWing(c, 50, 0.75 + flap, col.wing);
  c.restore();
}

function wolfBody(c: Ctx, p: Pose): void {
  const s = p.moving ? p.t * 15 : 0;
  const run = p.moving ? 1 : 0;
  const lunge = p.atk > 0 ? Math.sin(p.atk * Math.PI) * 6 : 0;
  limb(c, -16, -20, -24, -27 + Math.sin(p.t * 8) * 3, 5, '#6f7388');
  for (const [x, ph] of [[-13, 0], [-8, 1.2], [10, 3], [14, 4.2]] as const) limb(c, x, -12, x + Math.sin(s + ph) * 9 * run, -2, 5, '#5c6075');
  blob(c, 0, -18, 19, 9.5, '#7d8299');
  c.save();
  c.translate(19 + lunge, -26);
  poly(c, [-6, -7, -5, -17, 1, -8], '#5c6075', 1.5);
  poly(c, [-8, -7, 3, -8, 16, 0, 14, 5, -4, 7], '#7d8299');
  ell(c, 3, -2, 1.8, 2, '#ff4c3b');
  poly(c, [8, 4, 10, 8, 12, 4], '#ffffff', 0.8);
  c.restore();
}

const PAINTERS: Record<Look, Painter> = {
  soldier: (c, p) => human(c, p, {
    skin: '#f3c9a0', cloth: '#5fa64c', trim: '#7a5a34', leg: '#6d5334',
    head: () => {
      poly(c, [-11, -48, -9, -57, 1, -60, 11, -56, 13, -48], '#8a6a44');
      limb(c, 1, -60, 1, -63, 2, '#d8453b');
    },
    weapon: () => sword(c, 24, 2.6, '#dfe6f2', '#8a6a44'),
    front: () => { blob(c, -6, -26, 7.5, 8.5, '#b0803f'); ell(c, -6, -26, 2.6, 2.8, '#e8d08a'); },
  }),
  archer: (c, p) => human(c, p, {
    skin: '#f3c9a0', cloth: '#2f8576', trim: '#c7a24b', leg: '#4a4038', swingAmp: 0,
    back: () => { c.save(); c.translate(-9, -30); c.rotate(-0.4); poly(c, [-3, -12, 3, -12, 3, 8, -3, 8], '#7a5533'); limb(c, 0, -13, 0, -18, 1.5, '#fff'); c.restore(); },
    head: () => poly(c, [-12, -40, -13, -52, -3, -61, 9, -56, 6, -52, -2, -50, -5, -38], '#3fa796'),
    weapon: () => bow(c, p, '#a9713a'),
  }),
  shield: (c, p) => human(c, p, {
    skin: '#c9d3e4', cloth: '#7f93b2', trim: '#f0c65a', leg: '#55627c', wide: 13,
    head: () => {
      blob(c, 1, -47, 12.5, 12.5, '#a5b4cf');
      c.fillStyle = INK;
      c.fillRect(1, -49, 13, 4);
      c.fillRect(6, -49, 2.5, 10);
      poly(c, [-3, -58, -14, -66, -4, -62, 4, -67, 5, -58], '#d8453b');
    },
    weapon: () => sword(c, 22, 3, '#e6ecf6', '#f0c65a'),
    front: () => {
      const push = p.atk > 0 ? Math.sin(p.atk * Math.PI) * 5 : 0;
      poly(c, [9 + push, -42, 24 + push, -40, 25 + push, -14, 17 + push, -4, 9 + push, -12], '#4d6fb5', 2.5);
      poly(c, [15 + push, -35, 19 + push, -35, 19 + push, -14, 15 + push, -14], '#f0c65a', 0);
      poly(c, [11 + push, -29, 23 + push, -29, 23 + push, -25, 11 + push, -25], '#f0c65a', 0);
    },
  }),
  priest: (c, p) => human(c, p, {
    skin: '#f8d9b8', cloth: '#f5f1e4', trim: '#e2b93f', leg: '#fff', robe: true, swingAmp: 0,
    head: () => {
      poly(c, [-10, -52, -8, -64, 1, -70, 10, -64, 12, -52], '#fffaf0');
      c.fillStyle = '#e2b93f';
      c.fillRect(0, -66, 3, 11);
      c.fillRect(-3, -62, 9, 3);
    },
    weapon: () => staff(c, '#fff6bf', '#9dffb0', p.t),
  }),
  pyro: (c, p) => human(c, p, {
    skin: '#f3c9a0', cloth: '#c93a2b', trim: '#ffb03a', leg: '#fff', robe: true, swingAmp: 0,
    head: () => {
      poly(c, [-9, -54, 11, -54, 2, -66, -10, -74], '#9c2320');
      poly(c, [-16, -52, 18, -52, 13, -57, -11, -57], '#c93a2b');
    },
    weapon: () => staff(c, '#ffb52e', '#ff5a1f', p.t, 6.5),
  }),
  assassin: (c, p) => human(c, p, {
    skin: '#e6bd98', cloth: '#3d3159', trim: '#b04be0', leg: '#2b2440', wide: 9, lean: 0.16, eye: '#e9b3ff',
    back: () => {
      const f = Math.sin(p.t * 9) * 4;
      poly(c, [-3, -40, -20, -42 + f, -34, -34 - f, -20, -35 + f, -5, -34], '#b04be0');
      c.save(); c.translate(-6, -28); c.rotate(-swing(p.atk) * 0.7 + 2.4); sword(c, 19, 2.2, '#cfd3e6', '#5d4a8a'); c.restore();
    },
    head: () => {
      poly(c, [-11, -44, -11, -54, 1, -59, 12, -54, 13, -49, -2, -49], '#3d3159');
      poly(c, [-8, -43, 13, -43, 11, -36, -5, -36], '#3d3159');
    },
    weapon: () => sword(c, 21, 2.4, '#e6e9f6', '#5d4a8a'),
  }),
  cryo: (c, p) => human(c, p, {
    skin: '#dcecf8', cloth: '#3b7fc4', trim: '#d6f3ff', leg: '#fff', robe: true, swingAmp: 0,
    back: () => poly(c, [-6, -38, -16, -6, -4, -8], '#2b5c96'),
    head: () => {
      poly(c, [-12, -40, -12, -54, 0, -59, 11, -53, 3, -52, -5, -47, -6, -38], '#eaf8ff');
      poly(c, [-8, -55, -9, -66, -3, -59, 1, -71, 5, -59, 11, -66, 10, -54], '#8fdcff', 1.6);
    },
    weapon: () => {
      limb(c, 0, 20, 2, -22, 3, '#6d88ad');
      c.globalAlpha *= 0.4; ell(c, 2, -31, 12, 13, '#7fd8ff'); c.globalAlpha /= 0.4;
      poly(c, [2, -44, 8, -31, 2, -20, -4, -31], '#bff0ff', 1.6);
    },
  }),
  dragoon: (c, p) => {
    drake(c, p, { body: '#cf3f3a', belly: '#f2c879', wing: '#e8743b', horn: '#f7e6bd', eye: '#ffef5c' });
    c.save();
    c.translate(-3, -26);
    c.scale(0.78, 0.78);
    human(c, { ...p, moving: false }, {
      skin: '#f3c9a0', cloth: '#8d97ad', trim: '#ffd45c', leg: '#6b7489',
      head: () => {
        poly(c, [-12, -44, -10, -57, 2, -61, 12, -55, 14, -49, 0, -49, -4, -42], '#b9c3d8');
        poly(c, [-6, -58, -16, -68, 0, -62], '#ffd45c', 1.6);
      },
      weapon: () => {
        c.save();
        c.rotate(-0.25);
        limb(c, -18, 0, 34, 0, 3, '#7a5533');
        poly(c, [34, -5, 50, 0, 34, 5], '#e6ecf6');
        c.restore();
      },
    });
    c.restore();
  },
  archangel: (c, p) => human(c, p, {
    skin: '#ffe3c4', cloth: '#ffd45c', trim: '#ffffff', leg: '#e9eef8', wide: 12,
    back: () => {
      const f = Math.sin(p.t * 4) * 0.14;
      c.save(); c.translate(-3, -30); wing(c, 40, 1.35 + f, '#cfdaf0', '#e9f0fd'); wing(c, 46, 1.0 + f, '#ffffff', '#fff0b8'); c.restore();
      poly(c, [-8, -36, -19, -3 + Math.sin(p.t * 5) * 2, -4, -8], '#d8453b');
    },
    head: () => {
      poly(c, [-12, -38, -13, -52, 0, -59, 12, -53, 4, -52, -5, -48, -6, -36], '#ffe98a');
      c.strokeStyle = '#fff3a8';
      c.lineWidth = 3;
      c.beginPath();
      c.ellipse(0, -65 + Math.sin(p.t * 3), 11, 3.5, 0, 0, TAU);
      c.stroke();
    },
    weapon: () => sword(c, 40, 4, '#fffbe0', '#e2a93f'),
  }),
  biho: drawBiho,

  goblin: (c, p) => human(c, p, {
    skin: '#7fb04a', cloth: '#7a5434', trim: '#4a3322', leg: '#6b9a3c', eye: '#ffe14a',
    head: () => {
      poly(c, [-7, -49, -23, -55, -8, -42], '#7fb04a');
      poly(c, [4, -41, 6, -37, 8, -41], '#fff', 0.8);
    },
    weapon: () => { c.rotate(-0.8); limb(c, 0, 0, 14, 0, 5, '#7a5533'); blob(c, 18, 0, 8, 6, '#94683f'); },
  }),
  skeleton: (c, p) => human(c, p, {
    skin: '#ece7d6', cloth: '#5a5470', trim: '#ece7d6', leg: '#ece7d6', eye: '#ff5b45', wide: 9, swingAmp: 0,
    head: () => { c.fillStyle = INK; c.fillRect(3, -40, 9, 1.6); ell(c, 5, -46, 3.4, 3.6, INK); ell(c, 10.5, -46, 2.6, 3.4, INK); ell(c, 5, -46, 1.5, 1.5, '#ff5b45'); ell(c, 10.5, -46, 1.4, 1.5, '#ff5b45'); },
    weapon: () => bow(c, p, '#8f8a9c'),
  }),
  warlock: (c, p) => human(c, p, {
    skin: '#2a1f3d', cloth: '#4c2a73', trim: '#c23bff', leg: '#fff', robe: true, eye: '#ff6cf2', swingAmp: 0,
    head: () => poly(c, [-13, -36, -14, -52, -2, -66, 12, -57, 6, -54, -3, -51, -6, -36], '#5d358c'),
    weapon: () => staff(c, '#d673ff', '#8d1fe0', p.t, 6),
  }),
  orc: (c, p) => human(c, p, {
    skin: '#6f8f4e', cloth: '#6a6f7d', trim: '#b3452f', leg: '#4b4f5b', wide: 16, eye: '#ffcf3b',
    back: () => { blob(c, -13, -35, 8, 7, '#888e9e'); },
    head: () => {
      poly(c, [-11, -47, -11, -56, 1, -60, 12, -56, 13, -50], '#888e9e');
      poly(c, [-9, -56, -17, -66, -3, -59], '#e8dfc4', 1.6);
      poly(c, [4, -39, 6, -45, 8, -39], '#fff', 1);
      poly(c, [9, -39, 11, -44, 12, -39], '#fff', 1);
    },
    weapon: () => { c.rotate(-0.8); limb(c, -8, 0, 26, 0, 4, '#5e4128'); poly(c, [18, -3, 15, -17, 32, -14, 33, -2], '#c3c9d6'); },
    front: () => blob(c, 8, -35, 8, 7, '#a2a8b8'),
  }),
  wolf: (c, p) => {
    wolfBody(c, p);
    c.save();
    c.translate(-3, -20);
    c.scale(0.68, 0.68);
    PAINTERS.goblin(c, { ...p, moving: false });
    c.restore();
  },
  ogre: (c, p) => human(c, p, {
    skin: '#c08a5b', cloth: '#a87444', trim: '#5e4128', leg: '#a87444', wide: 18, eye: '#ff3b2e',
    back: () => blob(c, -14, -34, 8, 8, '#c08a5b'),
    head: () => {
      poly(c, [-3, -56, 0, -69, 5, -57], '#f0e6c8');
      poly(c, [4, -39, 6, -46, 9, -39], '#fff', 1);
      c.strokeStyle = INK; c.lineWidth = 2; c.beginPath(); c.moveTo(1, -51); c.lineTo(12, -49); c.stroke();
    },
    weapon: () => {
      c.rotate(-0.85);
      poly(c, [0, -3, 30, -9, 36, 0, 30, 9, 0, 3], '#7a5533');
      for (const x of [18, 25]) { poly(c, [x, -7, x + 3, -14, x + 6, -8], '#dfe3ee', 1.2); poly(c, [x, 7, x + 3, 14, x + 6, 8], '#dfe3ee', 1.2); }
    },
  }),
  blackknight: (c, p) => human(c, p, {
    skin: '#2b2d3d', cloth: '#2f3247', trim: '#c22f3f', leg: '#22243a', wide: 14, eye: '#ff3b4e',
    back: () => {
      const f = Math.sin(p.t * 4) * 3;
      poly(c, [-6, -38, -24 - f, -2, -4, -6], '#8f1f33');
      blob(c, -11, -36, 7, 6, '#454a68');
    },
    head: () => {
      blob(c, 1, -47, 12.5, 12.5, '#3a3e59');
      c.fillStyle = '#ff3b4e';
      c.fillRect(3, -48, 10, 2.6);
      poly(c, [-6, -56, -18, -70, -1, -60], '#c9b98c', 1.6);
      poly(c, [4, -58, 14, -72, 10, -55], '#c9b98c', 1.6);
    },
    weapon: () => sword(c, 44, 4.5, '#6c7396', '#c22f3f'),
    front: () => blob(c, 9, -36, 7, 6, '#565c80'),
  }),
  dragon: (c, p) => drake(c, p, { body: '#4a2f73', belly: '#a98ad1', wing: '#7a2f8f', horn: '#e4d7b0', eye: '#ff5b2e' }),
};

export function drawLook(c: Ctx, look: Look, p: Pose): void {
  PAINTERS[look](c, { ...p, atk: clamp(p.atk, 0, 1) });
}

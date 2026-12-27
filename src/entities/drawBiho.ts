import { E, L, P, eye, leaf, swing, tube, wing, type Ctx, type Pose } from './art';

interface Coat { fur: string; dark: string; stripe: string; wing: string; wingFar: string; tip: string }
/** 변신 단계별 털빛: 비호 → 전장의 비호 → 백호 → 금강 비호 */
const COATS: readonly Coat[] = [
  { fur: '#f59a23', dark: '#d97d14', stripe: '#2a1a10', wing: '#ffd257', wingFar: '#d9a03f', tip: '#fffbe8' },
  { fur: '#f0851a', dark: '#c96a10', stripe: '#2a1a10', wing: '#e0523a', wingFar: '#a8362a', tip: '#ffd9a0' },
  { fur: '#f2f5fc', dark: '#c9d2e4', stripe: '#2b3350', wing: '#9fd0ff', wingFar: '#6a9ed8', tip: '#ffffff' },
  { fur: '#ffcf3a', dark: '#dca01c', stripe: '#5a2a08', wing: '#fff3b0', wingFar: '#e0b84a', tip: '#ffffff' },
];
const CREAM = '#fff1d6';
const INK_NOSE = '#d8606a';

const ell = (c: Ctx, x: number, y: number, rx: number, ry: number, f: string, rot = 0): void => E(c, x, y, rx, ry, f, 0, rot);
const blob = (c: Ctx, x: number, y: number, rx: number, ry: number, f: string, rot = 0, lw = 2.2): void => E(c, x, y, rx, ry, f, lw, rot);
const poly = (c: Ctx, pts: readonly number[], f: string, lw = 2): void => P(c, `M${pts.map((v, i) => (i % 2 ? `${v} ` : `${i ? 'L' : ''}${v},`)).join('')}Z`, f, lw);
let STRIPE = COATS[0]!.stripe;

function stripe(c: Ctx, x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, w = 3): void {
  c.strokeStyle = STRIPE;
  c.lineWidth = w;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x1, y1);
  c.quadraticCurveTo(cx, cy, x2, y2);
  c.stroke();
}

/** 날개 달린 호랑이. 옆모습, +x 가 정면 */
export function drawBiho(c: Ctx, p: Pose): void {
  const coat = COATS[Math.min(p.f, 3)]!;
  const FUR = coat.fur;
  const FUR_DARK = coat.dark;
  STRIPE = coat.stripe;
  const t = p.c * Math.PI * 2;
  const phase = p.phase ?? 'ground';
  const air = phase !== 'ground';
  const diving = phase === 'entry' || phase === 'redive';
  const roaring = phase === 'hover';
  const run = p.moving ? 1 : 0;
  const s = t;
  const claw = p.atk > 0 ? swing(p.atk) : 0;
  const lunge = p.atk > 0 ? Math.sin(p.atk * Math.PI) * 9 : 0;
  const breathe = Math.sin(t) * 0.8;

  // 날개 각도: 지상 = 반쯤 접음, 상승/체공 = 활짝 퍼덕임, 강하 = 뒤로 젖힘
  const flap = diving ? 0.75 : air ? 1.15 + Math.sin(t * 2) * 0.5 : 1.0 + Math.sin(t) * 0.07 + run * Math.sin(s) * 0.12;
  const len = air ? 78 : 60;
  const spread = diving ? 0.1 : air ? 0.27 : 0.17;

  c.save();
  c.translate(lunge, -breathe);

  // 먼 쪽 날개
  c.save();
  c.translate(4, -40);
  wing(c, len * 0.92, flap + 0.42, coat.wingFar, coat.tip, spread);
  c.restore();

  // 꼬리
  const tw = Math.sin(t) * 6;
  tube(c, -26, -30, -48, -20, -52, -46 + tw, 8, 6, FUR);
  tube(c, -52, -45 + tw, -53, -56 + tw, -61, -55 + tw, 6.4, 5, STRIPE);
  stripe(c, -43, -40 + tw * 0.4, -46, -38, -49, -41 + tw * 0.6);

  // 다리. 공중에서는 접고, 강하 중에는 앞발을 내밈
  const leg = (x: number, ph: number, color: string): void => {
    if (air) {
      if (diving && x > 0) { tube(c, x, -24, x + 14, -20, x + 24, -10, 11, 8, color); for (const y of [-13, -9, -5]) P(c, `M${x + 26},${y} L${x + 34},${y + 3} L${x + 26},${y + 3} Z`, '#ffffff', 1.1); }
      else tube(c, x, -22, x + 2, -10, x - 10, -6, 11, 7, color);
      return;
    }
    const d = Math.sin(s + ph) * 11 * run;
    const up = -Math.max(0, Math.cos(s + ph)) * 4 * run;
    tube(c, x, -24, x + (x < 0 ? -5 : 4) + d * 0.3, -12, x + d, -5 + up, 13, 8, color);
    P(c, `M${x + d - 5},${-6 + up} Q${x + d + 6},${-9 + up} ${x + d + 10},${-2 + up} L${x + d + 9},${up} L${x + d - 5},${up} Z`, CREAM, 1.9);
    L(c, `M${x + d + 3},${-3 + up} l0,2.6 M${x + d + 6.4},${-3 + up} l0,2.6`, STRIPE, 1.1);
  };
  leg(-24, 0, FUR_DARK);
  leg(12, 2.8, FUR_DARK);
  leg(-17, 3.6, FUR);

  // 몸통
  P(c, 'M-33,-30 Q-34,-46 -18,-47 Q-4,-44 10,-51 Q28,-54 31,-38 Q32,-20 16,-15 Q4,-12 -8,-18 Q-20,-12 -28,-17 Q-33,-22 -33,-30 Z', FUR, 2.4);
  P(c, 'M8,-46 Q26,-44 28,-30 Q26,-18 14,-15 Q2,-13 -9,-18 Q6,-22 8,-46 Z', CREAM, 0);
  for (const [x, y] of [[-26, -46], [-17, -47], [-8, -46], [1, -48]] as const) P(c, `M${x - 2.6},${y} Q${x + 5},${y + 8} ${x - 1},${y + 19} Q${x + 1},${y + 8} ${x + 3.6},${y - 0.6} Z`, STRIPE, 0);
  // 가까운 앞발: 공격 시 할퀴기
  if (p.atk > 0) {
    c.save();
    c.translate(20, -28);
    c.rotate(-0.35 + claw * 0.85);
    tube(c, -2, -4, 10, 6, 22, 3, 13, 10, FUR);
    blob(c, 25, 4, 8, 7, CREAM);
    for (const y of [-1, 4, 9]) poly(c, [30, y - 2, 40, y + 1, 30, y + 2], '#ffffff', 1);
    c.restore();
  } else {
    leg(19, 0.9, FUR);
  }

  if (p.f === 1 || p.f === 3) {
    // 전장의 목도리 / 금강 갑주
    poly(c, [4, -48, 30, -44, 31, -30, 16, -20, 2, -30], p.f === 1 ? '#c0392f' : '#8a4fd0');
    if (p.f === 3) blob(c, 17, -29, 5, 5, '#fff6c8', 0, 1.8);
  }
  // 머리
  c.save();
  c.translate(27, -51);
  c.rotate(roaring ? -0.35 : p.atk > 0 ? claw * 0.12 : 0);
  const open = roaring || p.atk > 0.2;
  blob(c, -11, -17, 6.6, 6.6, FUR);
  ell(c, -10.6, -16.4, 3.4, 3.4, STRIPE);
  blob(c, 13, -19, 5.8, 6, FUR);
  ell(c, 13.4, -18.4, 3, 3, STRIPE);
  if (open) {
    P(c, `M-2,8 L25,5 L22,${roaring ? 22 : 17} Q10,${roaring ? 27 : 21} 0,${roaring ? 20 : 15} Z`, FUR, 2.2);
    P(c, `M3,7 L24,5 L20,${roaring ? 18 : 14} Q10,${roaring ? 22 : 17} 4,${roaring ? 16 : 12} Z`, '#8c1f24', 1.2);
  }
  // 볼 갈기까지 이어지는 얼굴
  P(c, 'M-17,-6 Q-15,-22 2,-22 Q18,-22 21,-8 Q30,-5 29,3 Q26,10 14,10 Q8,13 -2,12 L-12,18 L-12,10 L-21,11 L-16,4 L-23,1 Z', FUR, 2.4);
  P(c, 'M10,-2 Q26,-7 29,2 Q27,10 14,9.6 Q6,12 -2,10.6 Q2,2 10,-2 Z', CREAM, 0);
  P(c, 'M-16,4 L-22,2 L-15,-1 Z M-12,10 L-20,10.6 L-14,5 Z', CREAM, 0);
  if (open) P(c, 'M8,9 L10,16 L13,8.6 Z M20,7.4 L23,14 L24.6,5.6 Z', '#ffffff', 1.1);
  P(c, 'M20,-4 Q27,-6 29,-1 Q26,3 22,1 Z', INK_NOSE, 0);
  if (!open) L(c, 'M24,1.6 Q22,6 15,6.4 M24,1.6 Q26,5 28,4', STRIPE, 1.5);
  // 이마의 王 무늬와 볼 줄무늬
  L(c, 'M1,-19.6 L11,-20 M2,-16 L10.6,-16.4 M3.4,-12.6 L9.4,-12.8 M6.2,-20 L6.4,-12.6', STRIPE, 2);
  P(c, 'M-15,-11 L-5,-8 L-15,-7 Z M-17,-3 L-7,-2 L-17,1 Z', STRIPE, 0);
  if (p.f === 3) P(c, 'M-12,-12 Q-2,-18 6,-12 Q14,-17 22,-9 Q21,1 13,0 Q7,-1 6,-4 Q2,2 -6,0 Q-12,-3 -12,-12 Z', '#1c161e', 0);
  if (p.f === 3) { leaf(c, -10, -8, -28, -13, 4, '#1c161e'); leaf(c, -10, -6, -26, -3, 3.4, '#1c161e'); }
  eye(c, 1, -6, 4.8, true);
  eye(c, 15.4, -7, 4, true);
  c.restore();

  // 가까운 쪽 날개
  c.save();
  c.translate(-2, -42);
  wing(c, len, flap, coat.wing, coat.tip, spread);
  c.restore();
  c.restore();
}

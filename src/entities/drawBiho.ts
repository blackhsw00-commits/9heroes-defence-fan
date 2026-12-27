import { E, INK, P, limb, swing, wing, type Ctx, type Pose } from './art';

interface Coat { fur: string; dark: string; stripe: string; wing: string; wingFar: string; tip: string }
/** 변신 단계별 털빛: 비호 → 전장의 비호 → 백호 → 금강 비호 */
const COATS: readonly Coat[] = [
  { fur: '#f59a23', dark: '#d97d14', stripe: '#2a1a10', wing: '#ffd257', wingFar: '#d9a03f', tip: '#fffbe8' },
  { fur: '#f0851a', dark: '#c96a10', stripe: '#2a1a10', wing: '#e0523a', wingFar: '#a8362a', tip: '#ffd9a0' },
  { fur: '#f2f5fc', dark: '#c9d2e4', stripe: '#2b3350', wing: '#9fd0ff', wingFar: '#6a9ed8', tip: '#ffffff' },
  { fur: '#ffcf3a', dark: '#dca01c', stripe: '#5a2a08', wing: '#fff3b0', wingFar: '#e0b84a', tip: '#ffffff' },
];
const CREAM = '#fff1d6';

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
  c.lineCap = 'round';
  for (const [w, col] of [[10, INK], [6.5, FUR]] as const) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(-28, -30);
    c.bezierCurveTo(-46, -26, -44, -52 + tw, -58, -50 + tw);
    c.stroke();
  }
  limb(c, -55, -50.5 + tw, -59, -50 + tw, 6.5, STRIPE);
  stripe(c, -43, -40 + tw * 0.4, -46, -38, -49, -41 + tw * 0.6);

  // 다리. 공중에서는 접고, 강하 중에는 앞발을 내밈
  const leg = (x: number, ph: number, color: string): void => {
    if (air) {
      const front = x > 0;
      if (diving && front) limb(c, x, -22, x + 20, -10, 9, color);
      else limb(c, x, -20, x - 10, -7, 9, color);
    } else {
      const d = Math.sin(s + ph) * 11 * run;
      limb(c, x, -20, x + d, -4, 9, color);
      ell(c, x + d + 3, -3, 6.5, 3.6, CREAM);
    }
  };
  leg(-24, 0, FUR_DARK);
  leg(12, 2.8, FUR_DARK);
  leg(-17, 3.6, FUR);

  // 몸통
  blob(c, -3, -30, 31, 16, FUR, -0.04, 2.5);
  ell(c, 0, -21, 22, 6.5, CREAM);
  for (const x of [-24, -15, -6]) stripe(c, x, -43 + Math.abs(x + 8) * 0.12, x + 4, -36, x - 1, -28, 3.6);

  // 가까운 앞발: 공격 시 할퀴기
  if (p.atk > 0) {
    c.save();
    c.translate(20, -28);
    c.rotate(-0.35 + claw * 0.85);
    limb(c, 0, 0, 22, 4, 10, FUR);
    blob(c, 25, 4, 8, 6.5, CREAM);
    for (const y of [-1, 4, 9]) poly(c, [30, y - 2, 40, y + 1, 30, y + 2], '#ffffff', 1);
    c.restore();
  } else {
    leg(19, 0.9, FUR);
  }

  if (p.f === 1 || p.f === 3) {
    // 전장의 목도리 / 금강 갑주
    poly(c, [8, -46, 26, -44, 27, -24, 12, -17, 2, -28], p.f === 1 ? '#c0392f' : '#8a4fd0');
    if (p.f === 3) blob(c, 17, -29, 5, 5, '#fff6c8', 0, 1.8);
  }
  // 머리
  c.save();
  c.translate(32, -46);
  c.rotate(roaring ? -0.35 : p.atk > 0 ? claw * 0.12 : 0);
  blob(c, -9, -14, 5.5, 6, FUR);
  ell(c, -9, -13, 2.6, 3, '#ffc6a8');
  blob(c, 6, -16, 5.5, 6, FUR);
  ell(c, 6, -15, 2.6, 3, '#ffc6a8');
  if (roaring || p.atk > 0.2) {
    // 벌린 입
    poly(c, [2, 6, 19, 5, 15, roaring ? 19 : 14, 3, roaring ? 17 : 13], '#8c1f24');
    poly(c, [15, 5, 17.5, 12, 19, 5], '#ffffff', 1);
    poly(c, [5, 6, 6.5, 12, 8.5, 6], '#ffffff', 1);
  }
  blob(c, 0, -1, 17, 15, FUR, 0, 2.5);
  poly(c, [-15, 2, -22, 9, -12, 11], CREAM, 1.8);
  ell(c, 11, 6, 9.5, 6, CREAM);
  poly(c, [15, 0, 21, 1, 18, 5], STRIPE, 0);
  // 이마의 王 무늬
  stripe(c, 0, -12, 4, -13, 8, -11, 2);
  stripe(c, 1, -8, 4, -9, 8, -7, 2);
  stripe(c, 4.5, -13, 4.5, -9, 4.5, -5, 2);
  stripe(c, -15, -5, -10, -4, -7, -6);
  stripe(c, -16, 1, -11, 1, -8, -1);
  // 눈
  ell(c, 8, -2, 4, 3, '#fff36b', 0.2);
  ell(c, 9.5, -2, 1.5, 2.6, STRIPE);
  c.restore();

  // 가까운 쪽 날개
  c.save();
  c.translate(-2, -42);
  wing(c, len, flap, coat.wing, coat.tip, spread);
  c.restore();
  c.restore();
}

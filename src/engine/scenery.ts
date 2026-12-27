import { FIELD, LANE_H, LANES } from '../data/config';
import type { Theme } from '../data/waves';
import { E, INK, L, P, at, type Ctx } from '../entities/art';

interface Look { sky: [string, string]; back: string; laneA: string; laneB: string; edge: string; deco: string; kind: 'tree' | 'cactus' | 'sea' | 'rock' | 'grave' | 'crystal' | 'bridge'; leaf: string; trunk: string }

const LOOKS: Record<Theme | 'title', Look> = {
  title: { sky: ['#1f9fd0', '#c8f0ff'], back: '#2f8f62', laneA: '#35b070', laneB: '#2ea566', edge: '#1f8a52', deco: '#7fe09a', kind: 'bridge', leaf: '#ffffff', trunk: '#7a5436' },
  snow: { sky: ['#8f9fd0', '#d5def2'], back: '#b3bfe0', laneA: '#ffffff', laneB: '#dfebf8', edge: '#c3d4ea', deco: '#9fb6d2', kind: 'tree', leaf: '#ffffff', trunk: '#8a7a88' },
  forest: { sky: ['#2f6a3a', '#a8dc6a'], back: '#3f8a3f', laneA: '#4fae33', laneB: '#419a2b', edge: '#2f7a22', deco: '#7fd04a', kind: 'tree', leaf: '#4fb03a', trunk: '#7a5436' },
  desert: { sky: ['#f2a65a', '#ffe6ae'], back: '#dba066', laneA: '#ecc682', laneB: '#dfb26a', edge: '#c08f4a', deco: '#b98a48', kind: 'cactus', leaf: '#5fa04a', trunk: '#8a5a30' },
  harbor: { sky: ['#141f4a', '#4a63a8'], back: '#22356f', laneA: '#5b5f86', laneB: '#4d5178', edge: '#343860', deco: '#7f86b8', kind: 'sea', leaf: '#ffd76a', trunk: '#4a3a3a' },
  lake: { sky: ['#1f5f7a', '#8fd8d8'], back: '#2f8a92', laneA: '#5fc0b8', laneB: '#4aa8a8', edge: '#2f7f88', deco: '#b8f0e4', kind: 'tree', leaf: '#3aa38a', trunk: '#4a5f5a' },
  road: { sky: ['#d9905a', '#ffd9a0'], back: '#b98a6a', laneA: '#6b6b74', laneB: '#5e5e68', edge: '#45454e', deco: '#d8c04a', kind: 'cactus', leaf: '#6a9a4a', trunk: '#7a5a3a' },
  volcano: { sky: ['#2a1020', '#c0402a'], back: '#5a2230', laneA: '#7a4038', laneB: '#6a342f', edge: '#4a2224', deco: '#ff9a3a', kind: 'rock', leaf: '#8a3f38', trunk: '#4a2830' },
  graveyard: { sky: ['#1f1f3f', '#6a6aa0'], back: '#3a3a66', laneA: '#5f7a62', laneB: '#526b56', edge: '#3a4f40', deco: '#8fb08a', kind: 'grave', leaf: '#8f98b0', trunk: '#4a4458' },
  cave: { sky: ['#1a1230', '#4a2f6a'], back: '#33224f', laneA: '#8a5a48', laneB: '#7a4d3e', edge: '#57342c', deco: '#c08a6a', kind: 'crystal', leaf: '#58c0ff', trunk: '#4a3058' },
  bridge: { sky: ['#0f1a4f', '#4f7fd0'], back: '#2a4a9a', laneA: '#2f7a78', laneB: '#276a6a', edge: '#5f8a4a', deco: '#1d4f52', kind: 'bridge', leaf: '#ffffff', trunk: '#7a8a3f' },
};

const hash = (i: number): number => Math.abs(Math.sin(i * 127.1 + 3.3) * 43758.5) % 1;
const H = LANE_H * LANES + 8;

function tree(c: Ctx, k: Look, x: number, h: number, i: number): void {
  const lean = (hash(i) - 0.5) * 16;
  P2(c, `M${x - 16},8 Q${x - 7},-20 ${x - 9 + lean},${-h} L${x + 11 + lean},${-h} Q${x + 7},-24 ${x + 20},8 Z`, k.trunk);
  L2(c, `M${x + lean * 0.6},${-h * 0.8} Q${x - 3},${-h * 0.4} ${x - 1},-4`, 'rgba(0,0,0,.3)', 2);
  E(c, x + 3 + lean * 0.5, -h * 0.42, 4, 6, 'rgba(30,20,30,.65)', 1.4);
  const cx = x + lean;
  P2(c, `M${cx - 46},${-h + 6} Q${cx - 62},${-h - 24} ${cx - 34},${-h - 34} Q${cx - 26},${-h - 62} ${cx + 4},${-h - 52} Q${cx + 34},${-h - 64} ${cx + 42},${-h - 34} Q${cx + 66},${-h - 22} ${cx + 48},${-h + 6} Q${cx + 28},${-h + 18} ${cx + 12},${-h + 6} Q${cx - 8},${-h + 20} ${cx - 22},${-h + 6} Q${cx - 36},${-h + 16} ${cx - 46},${-h + 6} Z`, k.leaf);
  L2(c, `M${cx - 26},${-h - 26} Q${cx - 14},${-h - 40} ${cx},${-h - 34} M${cx + 14},${-h - 40} Q${cx + 28},${-h - 40} ${cx + 32},${-h - 24}`, 'rgba(0,0,0,.18)', 3);
}

// 동적 문자열은 Path2D 캐시를 거치지 않음(배경은 오프스크린에 한 번만 그림)
function P2(c: Ctx, d: string, fill: string, lw = 3): void {
  const p = new Path2D(d);
  c.fillStyle = fill;
  c.fill(p);
  if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(p); }
}
function L2(c: Ctx, d: string, color: string, lw: number): void {
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.lineCap = 'round';
  c.stroke(new Path2D(d));
}

function backdrop(c: Ctx, k: Look, x: number, i: number): void {
  const r = hash(i * 3);
  switch (k.kind) {
    case 'tree': tree(c, k, x, 74 + r * 34, i); break;
    case 'cactus':
      if (i % 3 === 1) P2(c, `M${x - 60},8 Q${x - 50},-40 ${x - 20},-46 Q${x + 6},-66 ${x + 34},-38 Q${x + 62},-30 ${x + 66},8 Z`, k.back);
      else {
        const h = 60 + r * 40;
        P2(c, `M${x - 9},8 L${x - 9},${-h + 9} Q${x},${-h - 6} ${x + 9},${-h + 9} L${x + 9},8 Z M${x - 9},${-h * 0.4} L${x - 26},${-h * 0.4} L${x - 26},${-h * 0.78} Q${x - 20},${-h * 0.86} ${x - 15},${-h * 0.78} L${x - 15},${-h * 0.55} L${x - 9},${-h * 0.55} Z M${x + 9},${-h * 0.3} L${x + 26},${-h * 0.3} L${x + 26},${-h * 0.66} Q${x + 20},${-h * 0.74} ${x + 15},${-h * 0.66} L${x + 15},${-h * 0.45} L${x + 9},${-h * 0.45} Z`, k.leaf);
      }
      break;
    case 'sea':
      if (i % 2) { P2(c, `M${x - 5},8 L${x - 3},-78 L${x + 3},-78 L${x + 5},8 Z`, k.trunk); c.globalAlpha = 0.3; E(c, x, -84, 26, 26, k.leaf, 0); c.globalAlpha = 1; P2(c, `M${x - 9},-78 L${x - 7},-94 L${x + 7},-94 L${x + 9},-78 Z`, k.leaf); }
      else { P2(c, `M${x - 22},8 Q${x - 28},-18 ${x - 22},-44 L${x + 22},-44 Q${x + 28},-18 ${x + 22},8 Z`, '#8a5a3a'); L2(c, `M${x - 25},-10 L${x + 25},-10 M${x - 25},-30 L${x + 25},-30`, '#3f3f50', 4); }
      break;
    case 'rock': P2(c, `M${x - 56},8 L${x - 40},${-40 - r * 30} L${x - 14},${-62 - r * 40} L${x + 14},${-44 - r * 20} L${x + 36},${-58 - r * 20} L${x + 60},8 Z`, k.leaf); L2(c, `M${x - 14},${-58 - r * 40} L${x - 6},-24 L${x - 18},4`, '#ff8a2e', 3.5); break;
    case 'grave':
      if (i % 3 === 0) { P2(c, `M${x - 8},8 Q${x - 4},-40 ${x - 26},-76 L${x - 4},-52 L${x + 2},-96 L${x + 8},-54 L${x + 34},-78 Q${x + 8},-36 ${x + 14},8 Z`, k.trunk); }
      else { P2(c, `M${x - 20},8 L${x - 20},-30 Q${x},-58 ${x + 20},-30 L${x + 20},8 Z`, k.leaf); L2(c, `M${x},-38 L${x},-14 M${x - 9},-29 L${x + 9},-29`, 'rgba(0,0,0,.4)', 3); }
      break;
    case 'crystal': for (const [dx, hh, w] of [[-20, 50, 12], [2, 84, 16], [24, 40, 11]] as const) { P2(c, `M${x + dx - w},8 L${x + dx - w * 0.8},${-hh * 0.7 - r * 14} L${x + dx},${-hh - r * 20} L${x + dx + w * 0.8},${-hh * 0.7 - r * 14} L${x + dx + w},8 Z`, i % 2 ? k.leaf : '#b07aff'); L2(c, `M${x + dx - w * 0.3},${-hh * 0.7} L${x + dx - w * 0.3},-4`, 'rgba(255,255,255,.55)', 3); } break;
    case 'bridge': c.globalAlpha = 0.9; for (const [dx, dy, w] of [[-34, -30, 40], [14, -46, 52], [50, -26, 36]] as const) E(c, x + dx, dy - r * 60, w, w * 0.42, k.leaf, 0); c.globalAlpha = 1; break;
  }
}

/** 배경 전체를 월드 좌표로 그림. 원점 = 월드 x 0, 지평선 y 0 */
export function drawScenery(c: Ctx, theme: Theme | 'title', x0: number, x1: number, top: number, bottom: number): void {
  const k = LOOKS[theme];
  const w = x1 - x0;
  const g = c.createLinearGradient(0, top, 0, 10);
  g.addColorStop(0, k.sky[0]);
  g.addColorStop(1, k.sky[1]);
  c.fillStyle = g;
  c.fillRect(x0, top, w, -top + 12);
  if (theme === 'bridge' || k.kind === 'sea' || k.kind === 'grave') {
    E(c, FIELD.width * 0.66, Math.max(top * 0.62, -150), 58, 58, '#fdfbe6', 0);
    for (let i = 0; i < 70; i++) { c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(x0 + hash(i) * w, top + hash(i + 90) * (-top - 40), 2, 2); }
  }
  // 먼 실루엣
  c.fillStyle = k.back;
  c.beginPath();
  c.moveTo(x0, 10);
  for (let x = Math.floor(x0 / 30) * 30; x <= x1 + 30; x += 30) c.lineTo(x, -70 - Math.sin(x * 0.013) * 24 - hash(x) * 26);
  c.lineTo(x1 + 30, 10);
  c.fill();
  for (let i = Math.floor(x0 / 92) - 1; i * 92 < x1 + 90; i++) backdrop(c, k, i * 92 + hash(i) * 34, i + 1000);

  // 라인
  for (let l = 0; l < LANES; l++) {
    c.fillStyle = l % 2 ? k.laneB : k.laneA;
    c.fillRect(x0, 8 + l * LANE_H, w, LANE_H + 1);
  }
  c.fillStyle = k.edge;
  c.fillRect(x0, H, w, bottom - H + 4);
  if (theme === 'bridge') {
    for (let x = Math.floor(x0 / 34) * 34; x < x1; x += 34) { L2(c, `M${x},8 L${x},${H}`, k.deco, 3); L2(c, `M${x + 6},14 L${x + 6},${H - 8}`, 'rgba(255,255,255,.07)', 5); }
    for (const y of [4, H]) { L2(c, `M${x0},${y - 26} L${x1},${y - 26} M${x0},${y} L${x1},${y}`, '#3a4a20', 7); L2(c, `M${x0},${y - 26} L${x1},${y - 26} M${x0},${y} L${x1},${y}`, '#8fa04a', 3.6); for (let x = Math.floor(x0 / 60) * 60; x < x1; x += 60) L2(c, `M${x},${y - 26} L${x + 30},${y} L${x + 60},${y - 26}`, '#8fa04a', 2.6); }
  } else if (theme === 'road') {
    for (let x = Math.floor(x0 / 110) * 110; x < x1; x += 110) L2(c, `M${x},${8 + 2 * LANE_H} L${x + 58},${8 + 2 * LANE_H}`, k.deco, 6);
  } else if (theme === 'harbor') {
    for (let x = Math.floor(x0 / 70) * 70; x < x1; x += 70) for (let l = 0; l < LANES; l++) L2(c, `M${x + (l % 2) * 35},${8 + l * LANE_H} l0,${LANE_H}`, 'rgba(0,0,0,.22)', 2.4);
    for (let l = 0; l <= LANES; l++) L2(c, `M${x0},${8 + l * LANE_H} L${x1},${8 + l * LANE_H}`, 'rgba(0,0,0,.22)', 2.4);
  }
  // 지평선 가장자리 풀숲과 바닥 장식
  if (theme !== 'bridge') {
    for (let x = Math.floor(x0 / 26) * 26; x < x1; x += 26) {
      const h = 7 + hash(x) * 10;
      P2(c, `M${x - 3},10 Q${x + 2},${8 - h} ${x + 5},${8 - h} L${x + 9},4 L${x + 14},${6 - h * 0.7} L${x + 18},4 L${x + 25},${8 - h * 0.6} L${x + 29},10 Z`, theme === 'snow' ? '#eef4fc' : k.edge, 1.8);
    }
    for (let i = Math.floor(x0 / 43); i * 43 < x1; i++) {
      const x = i * 43 + hash(i) * 30;
      const y = 18 + hash(i + 7) * (bottom - 30);
      if (i % 5 === 0) { E(c, x, y, 6, 3.6, 'rgba(0,0,0,.22)', 0); E(c, x - 1, y - 2, 5.4, 3.6, k.deco, 1.4); }
      else L2(c, `M${x - 5},${y} L${x - 6},${y - 6} M${x - 1},${y} L${x},${y - 9} M${x + 3},${y} L${x + 6},${y - 6}`, k.deco, 2);
    }
  }
}

/** 해적선. (0,0) = 배 앞머리 x, 지평선 y */
export function drawShip(c: Ctx, ruined: boolean): void {
  c.save();
  if (ruined) {
    c.translate(-10, 40);
    c.rotate(-0.13);
  }
  // 돛대
  P(c, 'M-128,20 L-126,-150 L-117,-150 L-114,20 Z', '#8a5a34', 3);
  if (!ruined) {
    P(c, 'M-112,-142 Q-62,-128 -66,-62 Q-92,-74 -116,-70 Z', '#f4ead2', 3);
    P(c, 'M-122,-168 L-92,-160 L-122,-148 Z', '#22222c', 2.4);
    E(c, -112, -159, 3.6, 3.6, '#ffffff', 0);
    L(c, 'M-100,-120 Q-84,-110 -82,-84', 'rgba(0,0,0,.15)', 3);
  }
  // 선실
  P(c, 'M-170,-6 L-170,-74 Q-120,-96 -56,-70 L-44,-6 Z', '#b5723f', 3);
  P(c, 'M-176,-70 Q-120,-104 -50,-74 L-44,-60 Q-118,-86 -176,-56 Z', '#8a2f2f', 3);
  P(c, 'M-104,-4 L-104,-38 Q-88,-54 -72,-38 L-72,-4 Z', '#2b2f5a', 3);
  E(c, -134, -34, 12, 12, '#2b2f5a', 3);
  E(c, -134, -34, 7, 7, '#ffe28a', 2);
  // 선체
  P(c, 'M-190,-8 L-4,-14 Q8,70 -26,150 Q-60,214 -190,226 Z', '#a8683a', 3.4);
  P(c, 'M-190,56 L-2,40 Q2,62 -4,84 L-190,104 Z', '#8a2f2f', 3);
  P(c, 'M-190,132 Q-90,128 -16,120 Q-34,176 -70,196 Q-110,218 -190,226 Z', '#2f3a78', 3);
  L(c, 'M-190,20 L-1,8 M-190,118 L-10,102 M-150,-8 L-150,24 M-90,-10 L-90,16 M-120,24 L-120,50 M-50,14 L-50,44', 'rgba(0,0,0,.28)', 2);
  P(c, 'M-200,-20 L2,-26 L4,-8 L-200,-2 Z', '#c98a4e', 3);
  for (const x of [-140, -84, -34]) { E(c, x, 74, 10, 10, '#f0c23c', 2.6); E(c, x, 74, 5.6, 5.6, '#22222c', 1.6); }
  if (!ruined) {
    // 뱃머리 고양이 조각과 사다리
    at(c, 2, -26, 0, () => { E(c, 0, 0, 13, 12, '#f0c23c', 3); P(c, 'M-11,-6 L-12,-19 L-2,-11 Z M3,-11 L12,-19 L12,-5 Z', '#f0c23c', 2.4); E(c, -1, -1, 2.4, 2.8, INK, 0); E(c, 7, -1, 2.4, 2.8, INK, 0); });
    L(c, 'M-2,60 L30,196 M-20,66 L10,204', INK, 7);
    L(c, 'M-2,60 L30,196 M-20,66 L10,204', '#7a4a2a', 3.6);
    L(c, 'M-14,90 L6,84 M-7,118 L13,112 M0,146 L20,140 M7,174 L26,168', '#7a4a2a', 4);
  }
  c.restore();
}

/** 좀비 묘비 기지. (0,0) = 앞면 x, 지평선 y */
export function drawTomb(c: Ctx, ruined: boolean, t: number): void {
  if (ruined) {
    P(c, 'M-4,226 L6,150 L40,96 L62,132 L96,70 L130,110 L190,60 L190,226 Z', '#5a6478', 3.4);
    P(c, 'M-24,226 L-6,196 L22,226 Z M40,226 L56,192 L88,226 Z', '#7f8aa0', 2.6);
    return;
  }
  P(c, 'M10,226 L16,-46 Q30,-116 104,-122 Q178,-118 190,-60 L190,226 Z', '#4a5468', 3.6);
  P(c, 'M28,226 L32,-34 Q44,-94 104,-100 Q168,-96 190,-50 L190,226 Z', '#647088', 3);
  // 십자가
  P(c, 'M94,-78 L116,-78 L116,-46 L146,-46 L146,-24 L116,-24 L116,50 L94,50 L94,-24 L64,-24 L64,-46 L94,-46 Z', '#8f9ab2', 3);
  // 좀비가 나오는 문
  P(c, 'M34,214 L34,104 Q70,58 106,104 L106,214 Z', '#15131f', 3);
  const glow = 0.45 + Math.sin(t * 2.2) * 0.15;
  c.globalAlpha = glow;
  E(c, 70, 150, 26, 52, '#6fd04a', 0);
  c.globalAlpha = 1;
  L(c, 'M24,-20 L40,6 L30,26 L44,52 M160,70 L148,96 L164,116 M150,-70 L160,-44', '#2f3748', 3);
  // 앞쪽 작은 비석들
  for (const [x, y, s] of [[-2, 60, 0.8], [8, 130, 1], [-14, 214, 1.15]] as const) {
    at(c, x, y, (x % 3) * 0.04 - 0.05, () => {
      P(c, 'M-15,6 L-15,-26 Q0,-46 15,-26 L15,6 Z', '#9aa5bb', 2.8);
      L(c, 'M0,-31 L0,-10 M-7,-23 L7,-23', '#4a5468', 3.4);
    }, s);
  }
  L(c, 'M52,-60 q-8,-7 -14,0 q8,3 14,0 q8,-7 14,0 q-8,3 -14,0', INK, 3);
}

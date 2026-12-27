import { FIELD, LANE_H, LANES } from '../data/config';
import type { Theme } from '../data/waves';
import { E, INK, L, at, tint, type Ctx } from '../entities/art';

interface Look {
  sky: [string, string]; /** 멀리 비치는 나무·바위 실루엣 */ far: string; laneA: string; laneB: string; /** 라인 경계의 짙은 색 */ edge: string; deco: string;
  bark: string; leaf: string; kind: 'wood' | 'canyon' | 'dock' | 'lava' | 'grave' | 'cave' | 'bridge' | 'title';
}

const LOOKS: Record<Theme | 'title', Look> = {
  title: { sky: ['#0b7fc0', '#9fe6f6'], far: '#1a8a5a', laneA: '#12a060', laneB: '#0f9458', edge: '#0a7a48', deco: '#5fe08a', bark: '#5a4030', leaf: '#1c5a34', kind: 'title' },
  snow: { sky: ['#8c95d6', '#b9bfe8'], far: '#7f88c8', laneA: '#d3effb', laneB: '#fbfefd', edge: '#a9d4ec', deco: '#8a9f7c', bark: '#dfe5cf', leaf: '#ffffff', kind: 'wood' },
  forest: { sky: ['#123a1e', '#9ed858'], far: '#164f22', laneA: '#0d7a16', laneB: '#1fa81c', edge: '#0a5a14', deco: '#5fe04a', bark: '#8a6a50', leaf: '#22a83a', kind: 'wood' },
  desert: { sky: ['#f0b060', '#ffeab8'], far: '#d08a50', laneA: '#e8c078', laneB: '#f2d496', edge: '#b98644', deco: '#a87838', bark: '#c08a58', leaf: '#5fa040', kind: 'canyon' },
  harbor: { sky: ['#0c1440', '#3a4a9a'], far: '#1a2560', laneA: '#4c5088', laneB: '#5a5f9a', edge: '#262a58', deco: '#8f96cc', bark: '#5a4a5a', leaf: '#ffd76a', kind: 'dock' },
  lake: { sky: ['#0f5a66', '#9ae8d8'], far: '#1a7a7c', laneA: '#d0b878', laneB: '#3fb09a', edge: '#1f7a72', deco: '#8ff0d0', bark: '#5f8a88', leaf: '#1fa08a', kind: 'wood' },
  road: { sky: ['#b87850', '#f6d8a4'], far: '#9a6a4c', laneA: '#3c3e44', laneB: '#484a50', edge: '#24252a', deco: '#6e7078', bark: '#a88468', leaf: '#4f8a40', kind: 'canyon' },
  volcano: { sky: ['#200a18', '#a8321f'], far: '#4a1a24', laneA: '#6a3228', laneB: '#7c3e30', edge: '#381618', deco: '#ff9a3a', bark: '#5a3038', leaf: '#ff8a2e', kind: 'lava' },
  graveyard: { sky: ['#16163a', '#5a5a98'], far: '#2a2a5a', laneA: '#4a6a50', laneB: '#587a5c', edge: '#2c4434', deco: '#8fb890', bark: '#4c4660', leaf: '#8f98b0', kind: 'grave' },
  cave: { sky: ['#0a0a1e', '#2a2450'], far: '#1c1a40', laneA: '#8a4a2c', laneB: '#9c5a36', edge: '#4a2216', deco: '#d08a5a', bark: '#3a3560', leaf: '#3fa8ff', kind: 'cave' },
  bridge: { sky: ['#060c3a', '#1c3a90'], far: '#122466', laneA: '#13684e', laneB: '#0f5a48', edge: '#6a7a3a', deco: '#0a3a34', bark: '#7a8a3f', leaf: '#ffffff', kind: 'bridge' },
};

const hash = (i: number): number => Math.abs(Math.sin(i * 127.1 + 3.3) * 43758.5) % 1;
const H = LANE_H * LANES + 8;

/** 배경용 큰 조각: 잉크 외곽선 + 한쪽에 짙은 그림자. 좌표가 매번 달라 캐시하지 않음 */
function S(c: Ctx, d: string, fill: string, lw = 2.6, sh = 9, shade?: string): void {
  const p = new Path2D(d);
  c.save();
  c.clip(p);
  c.fillStyle = shade ?? tint(fill, true);
  c.fill(p);
  c.translate(-sh, -sh * 0.35);
  c.fillStyle = fill;
  c.fill(p);
  c.restore();
  if (lw) { c.strokeStyle = INK; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(p); }
}

const pebble = (c: Ctx, x: number, y: number, r: number, col: string): void => S(c, `M${x - r},${y} L${x - r * 0.6},${y - r * 0.8} L${x + r * 0.3},${y - r} L${x + r},${y - r * 0.3} L${x + r * 0.7},${y + r * 0.35} L${x - r * 0.5},${y + r * 0.4} Z`, col, 1.8, r * 0.5);

/** 화면 위로 뻗어 나가는 굵고 뒤틀린 나무 */
function bigTree(c: Ctx, k: Look, x: number, top: number, w: number, i: number, snow: boolean): void {
  const t = Math.min(top, -130) - 20;
  const b = (hash(i) - 0.5) * 60;
  const shade = snow ? '#5c7258' : tint(k.bark, true);
  const dir = hash(i + 5) > 0.5 ? 1 : -1;
  // 가지
  S(c, `M${x + dir * w * 0.3},-50 Q${x + dir * (w + 20)},-62 ${x + dir * (w + 40)},-104 L${x + dir * (w + 50)},-100 Q${x + dir * (w + 32)},-50 ${x + dir * w * 0.4},-30 Z`, k.bark, 2.6, 5, shade);
  S(c, `M${x - w * 1.5},10 Q${x - w * 0.7},2 ${x - w * 0.62},-26 Q${x - w * 0.3},-70 ${x + b - w * 0.6},${t} L${x + b + w * 0.7},${t} Q${x + w * 0.35},-74 ${x + w * 0.62},-24 Q${x + w * 0.8},0 ${x + w * 1.7},10 L${x + w * 0.5},4 L${x + w * 0.1},11 L${x - w * 0.5},4 Z`, k.bark, 3, w * 0.5, shade);
  // 껍질 결과 옹이
  L(c, `M${x - w * 0.24},-6 Q${x - w * 0.1},-46 ${x + b * 0.4 - w * 0.2},-96 M${x + w * 0.16},-2 Q${x + w * 0.2},-30 ${x + b * 0.2 + w * 0.14},-62 M${x - w * 0.46},-14 L${x - w * 0.34},-34`, 'rgba(24,18,26,.7)', 2);
  if (i % 2) { E(c, x + 2, -52, w * 0.2, w * 0.3, '#2a1c1e', 1.8); L(c, `M${x - w * 0.24},-44 Q${x},-34 ${x + w * 0.3},-46`, INK, 1.8); }
  if (snow) {
    S(c, `M${x - w * 1.6},11 Q${x - w},-1 ${x - w * 0.5},3 Q${x},-3 ${x + w * 0.6},3 Q${x + w * 1.2},-1 ${x + w * 1.8},11 Z`, '#ffffff', 0, 4, '#c9e4f4');
    S(c, `M${x + dir * (w + 4)},-66 Q${x + dir * (w + 24)},-74 ${x + dir * (w + 38)},-106 Q${x + dir * (w + 30)},-88 ${x + dir * (w + 4)},-74 Z`, '#ffffff', 1.4, 2);
  }
}

/** 층층이 쌓인 침엽수 */
function cone(c: Ctx, x: number, h: number, col: string, i: number, snow: boolean): void {
  S(c, `M${x - 6},10 L${x - 5},-22 L${x + 5},-22 L${x + 7},10 Z`, '#6a4a34', 2.4, 4);
  const n = 3;
  for (let l = 0; l < n; l++) {
    const y = -14 - (h * l) / (n + 0.6);
    const w = 34 - l * 8 + hash(i + l) * 5;
    const d = `M${x},${y - h * 0.46} Q${x - w * 0.35},${y - h * 0.16} ${x - w},${y} Q${x - w * 0.7},${y + 6} ${x - w * 0.5},${y - 1} Q${x - w * 0.2},${y + 9} ${x},${y} Q${x + w * 0.3},${y + 9} ${x + w * 0.55},${y - 1} Q${x + w * 0.75},${y + 6} ${x + w},${y} Q${x + w * 0.35},${y - h * 0.16} ${x},${y - h * 0.46} Z`;
    S(c, d, col, 2.4, 8);
    if (snow) S(c, `M${x},${y - h * 0.46} Q${x - w * 0.3},${y - h * 0.18} ${x - w * 0.72},${y - 4} Q${x - w * 0.4},${y - 8} ${x - w * 0.2},${y - 3} Q${x + w * 0.1},${y - 12} ${x + w * 0.3},${y - 8} Q${x + w * 0.2},${y - h * 0.24} ${x},${y - h * 0.46} Z`, '#ffffff', 0, 3, '#cfe4f2');
  }
}

/** 잎이 촘촘한 둥근 덤불 */
function bush(c: Ctx, x: number, y: number, r: number, col: string, i: number): void {
  let d = '';
  for (let a = 0; a <= 12; a++) {
    const t = (a / 12) * Math.PI * 2;
    const q = r * (0.92 + hash(i + (a % 12)) * 0.16);
    const px = x + Math.cos(t) * q * 1.1;
    const py = y + Math.sin(t) * q * 0.9;
    const m = t - Math.PI / 12;
    d += a ? `Q${(x + Math.cos(m) * r * 1.38).toFixed(1)},${(y + Math.sin(m) * r * 1.14).toFixed(1)} ${px.toFixed(1)},${py.toFixed(1)} ` : `M${px.toFixed(1)},${py.toFixed(1)} `;
  }
  S(c, d + 'Z', col, 2.6, r * 0.3);
  for (let n = 0; n < 16; n++) {
    const a = hash(i + n * 7) * 6.28;
    const q = Math.sqrt(hash(i + n * 13)) * r * 0.85;
    const px = x + Math.cos(a) * q;
    const py = y + Math.sin(a) * q * 0.8;
    L(c, `M${px - 4},${py} Q${px},${py - 5} ${px + 5},${py - 1}`, n % 3 ? tint(col, true) : tint(col, false), 2);
  }
}

function boulder(c: Ctx, x: number, w: number, h: number, col: string, cap?: string): void {
  S(c, `M${x - w},10 L${x - w * 0.86},${-h * 0.62} L${x - w * 0.4},${-h} L${x + w * 0.3},${-h * 0.94} L${x + w * 0.8},${-h * 0.56} L${x + w},10 Z`, col, 2.8, w * 0.32);
  L(c, `M${x - w * 0.4},${-h} L${x - w * 0.2},${-h * 0.5} L${x - w * 0.5},2 M${x - w * 0.2},${-h * 0.5} L${x + w * 0.4},${-h * 0.62} M${x + w * 0.1},${-h * 0.2} L${x + w * 0.4},${-h * 0.3}`, 'rgba(24,18,26,.65)', 1.8);
  if (cap) S(c, `M${x - w * 0.86},${-h * 0.6} L${x - w * 0.42},${-h - 5} Q${x},${-h - 10} ${x + w * 0.4},${-h - 4} L${x + w * 0.74},${-h * 0.62} Q${x + w * 0.4},${-h * 0.8} ${x + w * 0.2},${-h * 0.7} Q${x},${-h * 0.84} ${x - w * 0.24},${-h * 0.7} Q${x - w * 0.5},${-h * 0.8} ${x - w * 0.86},${-h * 0.6} Z`, cap, 2, 6);
}

function shroom(c: Ctx, x: number, y: number, r: number, col: string): void {
  S(c, `M${x - r * 0.3},${y} L${x - r * 0.24},${y - r} L${x + r * 0.24},${y - r} L${x + r * 0.34},${y} Z`, '#f4e8d0', 1.8, 2);
  S(c, `M${x - r},${y - r * 0.8} Q${x - r * 0.8},${y - r * 1.9} ${x},${y - r * 1.9} Q${x + r * 0.9},${y - r * 1.9} ${x + r},${y - r * 0.8} Q${x},${y - r * 0.5} ${x - r},${y - r * 0.8} Z`, col, 2, r * 0.4);
  E(c, x - r * 0.3, y - r * 1.4, r * 0.2, r * 0.16, '#ffffff', 0);
}

/** 고사리처럼 말린 줄기 */
function curl(c: Ctx, x: number, h: number, col: string, stripe?: string): void {
  const d = `M${x},10 Q${x - 4},${-h * 0.7} ${x + 14},${-h} Q${x + 34},${-h - 8} ${x + 34},${-h + 14} Q${x + 30},${-h + 26} ${x + 20},${-h + 20} Q${x + 16},${-h + 12} ${x + 24},${-h + 11}`;
  L(c, d, INK, 11);
  L(c, d, col, 6.6);
  if (stripe) { c.save(); c.setLineDash([6, 8]); L(c, d, stripe, 6.4); c.restore(); }
}

function cross(c: Ctx, x: number, y: number, s: number, snow: boolean, rot = 0): void {
  at(c, x, y, rot, () => {
    S(c, 'M-10,0 L-8,-34 L-26,-36 L-27,-52 L-8,-51 L-9,-68 L9,-69 L9,-52 L27,-54 L27,-38 L9,-36 L12,0 Z', '#a8aeb6', 2.6, 6);
    L(c, 'M-4,-60 L-3,-44 L-18,-44 M4,-30 L2,-10 M12,-46 L20,-45', 'rgba(20,20,30,.6)', 1.6);
    if (snow) S(c, 'M-28,-51 Q-22,-59 -9,-54 L-10,-68 Q0,-77 10,-68 L9,-54 Q20,-61 28,-53 Q18,-49 9,-50 L8,-62 L-7,-61 L-7,-49 Z', '#ffffff', 1.5, 2);
  }, s);
}

const stone = (c: Ctx, x: number, y: number, s: number, rot = 0): void => at(c, x, y, rot, () => {
  S(c, 'M-17,4 L-18,-30 Q-14,-46 2,-46 Q18,-44 18,-28 L17,4 Z', '#8d96a4', 2.6, 6);
  L(c, 'M-9,-32 L-4,-36 M0,-34 L8,-35 M-10,-25 L10,-27 M-9,-18 L4,-19 M10,-14 L14,-4', 'rgba(20,20,30,.7)', 1.6);
}, s);

function cactus(c: Ctx, x: number, h: number, col: string): void {
  S(c, `M${x - 11},10 L${x - 11},${-h * 0.34} Q${x - 30},${-h * 0.3} ${x - 30},${-h * 0.5} L${x - 30},${-h * 0.7} Q${x - 25},${-h * 0.8} ${x - 20},${-h * 0.7} L${x - 20},${-h * 0.5} L${x - 11},${-h * 0.5} L${x - 11},${-h * 0.9} Q${x},${-h * 1.1} ${x + 11},${-h * 0.9} L${x + 11},${-h * 0.36} L${x + 21},${-h * 0.38} L${x + 21},${-h * 0.62} Q${x + 26},${-h * 0.72} ${x + 31},${-h * 0.62} L${x + 31},${-h * 0.34} Q${x + 28},${-h * 0.2} ${x + 11},${-h * 0.2} L${x + 11},10 Z`, col, 2.8, 7);
  for (let y = -8; y > -h * 0.9; y -= 11) L(c, `M${x - 5},${y} l3,3 M${x + 3},${y - 5} l3,3`, 'rgba(20,30,10,.7)', 1.6);
}

/** 라인 위쪽의 소품 한 자리 */
function prop(c: Ctx, k: Look, theme: Theme | 'title', x: number, i: number, top: number): void {
  const r = hash(i * 3 + 1);
  const m = ((i % 6) + 6) % 6;
  switch (k.kind) {
    case 'wood': {
      const snow = theme === 'snow';
      if (m === 0) bigTree(c, k, x, top, 26 + r * 8, i, snow);
      else if (m === 1) { if (snow) curl(c, x - 16, 62, '#6f8a5c'); else bush(c, x, -46, 40, k.leaf, i); }
      else if (m === 2) {
        if (snow) { S(c, `M${x - 56},10 Q${x - 34},0 ${x - 30},-34 L${x - 66},-70 L${x - 60},-78 L${x - 30},-60 Q${x - 26},-92 ${x - 34},-116 L${x + 30},-116 Q${x + 28},-88 ${x + 42},-78 L${x + 50},-100 L${x + 58},-94 Q${x + 52},-60 ${x + 34},-52 Q${x + 34},-10 ${x + 62},10 L${x + 20},2 L${x},11 L${x - 24},2 Z`, '#e0b8ba', 3, 18, '#a87a86'); L(c, `M${x - 14},-20 L${x - 18},-70 M${x + 6},-10 L${x + 2},-46 M${x + 16},-60 L${x + 14},-96`, 'rgba(60,20,30,.7)', 2); }
        else boulder(c, x, 58, 74, '#a39c90', theme === 'forest' ? '#3fc030' : undefined);
      } else if (m === 3) { if (snow) { shroom(c, x - 12, 6, 14, '#fff6d8'); shroom(c, x + 16, 8, 9, '#fff6d8'); } else { cone(c, x + 14, 78, ['#e6c82a', '#8a5ab8', '#4fc03a'][Math.abs(i) % 3]!, i, false); shroom(c, x - 34, 8, 11, '#e09ad0'); } }
      else if (m === 4) bigTree(c, { ...k, bark: snow ? k.bark : tintHex(k.bark, 1.18) }, x, top, 17 + r * 6, i + 3, snow);
      else if (snow) { cross(c, x, 8, 1.05, true, 0.05); cone(c, x + 66, 62, '#4f9a80', i, true); }
      else if (theme === 'forest') { boulder(c, x, 40, 50, '#8f948c'); shroom(c, x + 48, 8, 9, '#e0a8d8'); }
      else { curl(c, x - 26, 54, '#f0f0e0', '#e05a6a'); bush(c, x + 28, -14, 24, tintHex(k.leaf, 1.25), i); }
      break;
    }
    case 'canyon':
      if (m === 0 || m === 3) { const h = 92 + r * 46; S(c, `M${x - 84},10 L${x - 70},${-h * 0.5} L${x - 48},${-h * 0.56} L${x - 42},${-h} L${x + 34},${-h - 6} L${x + 44},${-h * 0.6} L${x + 70},${-h * 0.5} L${x + 86},10 Z`, k.bark, 3, 26); L(c, `M${x - 40},${-h * 0.8} L${x + 36},${-h * 0.86} M${x - 66},${-h * 0.36} L${x - 10},${-h * 0.42} M${x + 4},${-h * 0.4} L${x + 72},${-h * 0.36} M${x - 14},${-h * 0.8} L${x - 20},${-h * 0.42} M${x + 20},-6 L${x + 26},${-h * 0.38}`, 'rgba(50,20,20,.6)', 2); }
      else if (m === 1 || m === 4) cactus(c, x, 74 + r * 30, k.leaf);
      else if (theme === 'road' && m === 2) {
        // 부서진 자동차
        S(c, `M${x - 62},4 L${x - 60},-20 L${x - 34},-26 L${x - 18},-46 L${x + 24},-46 L${x + 38},-26 L${x + 62},-20 L${x + 62},4 Z`, '#a84a3a', 3, 10);
        S(c, `M${x - 26},-27 L${x - 14},-41 L${x},-41 L${x},-27 Z M${x + 6},-27 L${x + 6},-41 L${x + 21},-41 L${x + 30},-27 Z`, '#26303c', 2, 3);
        for (const dx of [-36, 38]) { E(c, x + dx, 4, 12, 12, '#23232a', 2.6); E(c, x + dx, 4, 5, 5, '#9aa0a8', 1.6); }
      } else if (theme === 'road') {
        S(c, `M${x - 3},10 L${x - 3},-54 L${x + 3},-54 L${x + 3},10 Z`, '#8a8f98', 2.2, 2);
        at(c, x, -68, 0.09, () => { S(c, 'M-22,-20 L22,-20 L22,20 L-22,20 Z', '#2f6fd0', 2.6, 4); L(c, 'M-8,12 L-8,-4 Q-6,-13 2,-12 Q10,-10 9,0 L9,3 M4,0 L9,7 L14,0', '#ffffff', 3.6); });
      } else boulder(c, x, 34, 34, tintHex(k.bark, 1.1));
      break;
    case 'dock':
      if (m % 2) {
        S(c, `M${x - 6},10 L${x - 4},-92 L${x + 4},-92 L${x + 6},10 Z`, k.bark, 2.6, 4);
        const g = c.createRadialGradient(x, -100, 4, x, -100, 46);
        g.addColorStop(0, 'rgba(255,220,110,.75)');
        g.addColorStop(1, 'rgba(255,220,110,0)');
        c.fillStyle = g;
        c.fillRect(x - 46, -146, 92, 92);
        S(c, `M${x - 10},-92 L${x - 8},-110 L${x + 8},-110 L${x + 10},-92 Z M${x - 11},-110 L${x},-118 L${x + 11},-110 Z`, k.leaf, 2.4, 4);
      } else {
        S(c, `M${x - 26},10 Q${x - 34},-20 ${x - 26},-52 L${x + 24},-52 Q${x + 32},-20 ${x + 24},10 Z`, '#8a5638', 2.8, 12);
        L(c, `M${x - 30},-10 Q${x},-4 ${x + 28},-10 M${x - 30},-34 Q${x},-28 ${x + 28},-34`, '#2f3040', 5);
        L(c, `M${x - 12},-50 Q${x - 16},-20 ${x - 12},8 M${x + 8},-50 Q${x + 12},-20 ${x + 8},8`, 'rgba(30,12,10,.6)', 1.6);
        if (m === 4) for (const [dx, q] of [[46, 15], [76, 11]] as const) { E(c, x + dx, -6, q, q * 0.42, '#2f9a58', 2); L(c, `M${x + dx},-6 L${x + dx + q * 0.9},-8`, INK, 1.6); }
      }
      break;
    case 'lava': {
      const h = 80 + r * 60;
      S(c, `M${x - 58},10 L${x - 46},${-h * 0.4} L${x - 26},${-h * 0.5} L${x - 12},${-h} L${x + 8},${-h * 0.72} L${x + 20},${-h * 0.8} L${x + 44},${-h * 0.3} L${x + 62},10 Z`, k.bark, 3, 20);
      if (m % 2) { L(c, `M${x - 10},${-h * 0.94} L${x - 4},${-h * 0.5} L${x - 20},${-h * 0.24} L${x - 14},9`, '#c0301a', 9); L(c, `M${x - 10},${-h * 0.94} L${x - 4},${-h * 0.5} L${x - 20},${-h * 0.24} L${x - 14},9`, '#ffb02e', 4.4); }
      else L(c, `M${x - 12},${-h * 0.9} L${x - 2},${-h * 0.4} L${x - 14},0 M${x + 18},${-h * 0.7} L${x + 14},${-h * 0.2}`, 'rgba(20,6,10,.7)', 2.2);
      break;
    }
    case 'grave':
      if (m === 0) bigTree(c, k, x, top, 22, i, false);
      else if (m === 3) { bigTree(c, k, x, top, 14, i + 1, false); stone(c, x + 40, 8, 0.9, 0.08); }
      else if (m % 2) stone(c, x, 8, 1.05 + r * 0.3, (r - 0.5) * 0.3);
      else cross(c, x, 8, 1 + r * 0.3, false, (r - 0.5) * 0.25);
      break;
    case 'cave':
      // 천장 종유석
      S(c, `M${x - 36},${top - 6} L${x - 12},${top - 6} L${x - 22},${top + 40 + r * 50} Z M${x + 4},${top - 6} L${x + 38},${top - 6} L${x + 20},${top + 60 + r * 40} Z`, k.bark, 2.6, 6);
      if (m % 3 === 0) for (const [dx, hh, w, rot] of [[-22, 56, 12, -0.3], [0, 92, 15, 0], [22, 50, 11, 0.32]] as const) at(c, x + dx, 10, rot, () => { S(c, `M${-w},0 L${-w * 0.8},${-hh * 0.76} L0,${-hh} L${w * 0.8},${-hh * 0.72} L${w},0 Z`, m ? '#4fd0ff' : k.leaf, 2.6, w * 0.7, '#1c4ab0'); L(c, `M${-w * 0.3},-4 L${-w * 0.3},${-hh * 0.72}`, 'rgba(255,255,255,.75)', 2.6); });
      else if (m === 1) { shroom(c, x, 8, 24, '#4fc06a'); shroom(c, x + 34, 9, 14, '#58d8a0'); }
      else boulder(c, x, 46, 58, '#4a4670');
      break;
    case 'bridge': case 'title': break;
  }
}

/** 색을 배율만큼 밝게/어둡게(hex 유지) */
function tintHex(col: string, f: number): string {
  return '#' + [1, 3, 5].map((i) => Math.min(255, Math.round(parseInt(col.slice(i, i + 2), 16) * f)).toString(16).padStart(2, '0')).join('');
}

function cloud(c: Ctx, x: number, y: number, s: number): void {
  at(c, x, y, 0, () => {
    c.fillStyle = '#bfeaf8';
    c.fill(new Path2D('M-70,20 Q-86,-4 -58,-12 Q-52,-44 -20,-34 Q4,-62 32,-34 Q64,-42 62,-10 Q88,2 72,20 Z'));
    c.fillStyle = '#ffffff';
    c.fill(new Path2D('M-68,12 Q-80,-8 -56,-14 Q-50,-44 -20,-36 Q4,-62 30,-36 Q58,-42 58,-14 Q78,-6 66,10 Q40,4 22,8 Q-10,0 -30,8 Q-50,2 -68,12 Z'));
  }, s);
}

/** 원작 제목 화면: 소용돌이치는 푸른 하늘과 양옆의 나무 */
function titleSky(c: Ctx, x0: number, w: number, top: number): void {
  const cx = x0 + w / 2;
  const cy = top * 0.55;
  c.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + hash(i) * 0.2;
    const r1 = 120 + hash(i + 4) * 60;
    const r2 = r1 + 160 + hash(i + 9) * 200;
    const p = new Path2D(`M${cx + Math.cos(a) * r1},${cy + Math.sin(a) * r1} Q${cx + Math.cos(a + 0.18) * (r1 + r2) * 0.5},${cy + Math.sin(a + 0.18) * (r1 + r2) * 0.5} ${cx + Math.cos(a + 0.5) * r2},${cy + Math.sin(a + 0.5) * r2} Q${cx + Math.cos(a + 0.3) * (r1 + r2) * 0.5},${cy + Math.sin(a + 0.3) * (r1 + r2) * 0.5} ${cx + Math.cos(a) * r1},${cy + Math.sin(a) * r1} Z`);
    c.fillStyle = i % 3 ? 'rgba(255,255,255,.34)' : 'rgba(6,90,160,.35)';
    c.fill(p);
  }
  for (const [dx, dy, s] of [[-0.46, 0.36, 1.1], [-0.36, 0.1, 1.3], [0.42, 0.42, 1], [0.38, 0.1, 1.4], [-0.1, 0.06, 1.1], [0.14, 0.06, 1]] as const) cloud(c, cx + dx * w, top * dy, s);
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
  if (k.kind === 'title') titleSky(c, x0, w, top);
  if (k.kind === 'bridge' || k.kind === 'dock' || k.kind === 'grave') {
    E(c, FIELD.width * 0.62, Math.max(top * 0.62, -130), 46, 46, '#fdf8d8', 0);
    E(c, FIELD.width * 0.62 + 12, Math.max(top * 0.62, -130) - 10, 9, 8, '#e6dcb0', 0);
    for (let i = 0; i < 110; i++) { c.fillStyle = `rgba(255,255,255,${0.35 + hash(i + 3) * 0.6})`; const q = 1 + hash(i + 40) * 2; c.fillRect(x0 + hash(i) * w, top + hash(i + 90) * (-top - 20), q, q); }
  }
  // 안개 속 먼 실루엣
  if (k.kind === 'wood' || k.kind === 'grave') {
    for (let i = 0; i * 34 < w; i++) {
      const x = x0 + i * 34 + hash(i) * 20;
      const q = 8 + hash(i + 2) * 16;
      c.globalAlpha = 0.25 + hash(i + 7) * 0.4;
      c.fillStyle = i % 3 === 0 && theme === 'snow' ? '#dfe2f8' : k.far;
      c.fill(new Path2D(`M${x - q * 1.6},12 Q${x - q * 0.6},-20 ${x - q * 0.5},${top} L${x + q * 0.6},${top} Q${x + q * 0.6},-20 ${x + q * 1.8},12 Z`));
    }
    c.globalAlpha = 1;
    if (theme !== 'snow' && k.kind === 'wood') for (let i = 0; i * 74 < w; i++) { c.globalAlpha = 0.85; bush(c, x0 + i * 74 + hash(i) * 30, Math.min(-120, top * 0.8) + hash(i + 3) * 30, 46, [k.leaf, tintHex(k.leaf, 0.72), theme === 'forest' ? '#c8d83a' : '#5fd0b0'][i % 3]!, i + 50); c.globalAlpha = 1; }
  } else {
    c.fillStyle = k.far;
    c.beginPath();
    c.moveTo(x0, 12);
    for (let x = Math.floor(x0 / 34) * 34; x <= x1 + 34; x += 34) c.lineTo(x, (k.kind === 'bridge' ? -14 : -54) - Math.sin(x * 0.013) * 20 - hash(x) * (k.kind === 'title' ? 6 : 34));
    c.lineTo(x1 + 34, 12);
    c.fill();
  }
  if (k.kind === 'dock') { c.fillStyle = '#16307a'; c.fillRect(x0, -30, w, 42); for (let i = 0; i * 30 < w; i++) L(c, `M${x0 + i * 30},${-24 + hash(i) * 26} l${10 + hash(i + 1) * 14},0`, 'rgba(150,190,255,.5)', 2); }
  // 큰 소품은 뒤에서 앞으로
  for (let i = Math.floor(x0 / 104) - 1; i * 104 < x1 + 110; i++) prop(c, k, theme, i * 104 + hash(i + 11) * 26, i, top);
  if (k.kind === 'title') {
    const s = Math.max(1, w / 520);
    for (const dir of [-1, 1]) for (const [dx, dy, r] of [[-6, 0.98, 62], [28, 0.84, 44], [0, 0.66, 40], [-14, 0.5, 34]] as const) bush(c, dir < 0 ? x0 + dx * s : x1 - dx * s, top * dy, r * s * 0.8, dir < 0 ? '#1c5a30' : '#2a6048', Math.round(dy * 90) + dir);
  }

  // 라인: 살짝 물결치는 경계로 밝고 어두운 띠를 번갈아 깖
  for (let l = 0; l < LANES + 1; l++) {
    const y = 8 + l * LANE_H;
    const p = new Path2D();
    p.moveTo(x0, l ? y : 4);
    for (let x = x0; x < x1 + 60; x += 60) p.quadraticCurveTo(x + 30, (l ? y : 4) + (hash(Math.round(x) + l * 9) - 0.5) * (k.kind === 'bridge' || k.kind === 'dock' ? 0 : 9), x + 60, l ? y : 4);
    p.lineTo(x1 + 60, bottom + 4);
    p.lineTo(x0, bottom + 4);
    c.fillStyle = l === LANES ? k.edge : l % 2 ? k.laneB : k.laneA;
    c.fill(p);
    if (l && l < LANES && k.kind !== 'bridge' && k.kind !== 'dock') { c.globalAlpha = 0.28; c.strokeStyle = k.edge; c.lineWidth = 4; c.save(); c.clip(p); c.stroke(p); c.restore(); c.globalAlpha = 1; }
  }
  // 라인마다 위쪽이 살짝 어두운 붓칠
  for (let l = 0; l < LANES; l++) {
    const y = 8 + l * LANE_H;
    const q = c.createLinearGradient(0, y, 0, y + LANE_H);
    q.addColorStop(0, theme === 'snow' ? 'rgba(120,196,236,.2)' : 'rgba(0,20,10,.26)');
    q.addColorStop(0.5, theme === 'snow' ? 'rgba(120,196,236,0)' : 'rgba(0,20,10,0)');
    c.fillStyle = q;
    c.fillRect(x0, y, w, LANE_H);
  }
  ground(c, k, theme, x0, x1, bottom);
}

function ground(c: Ctx, k: Look, theme: Theme | 'title', x0: number, x1: number, bottom: number): void {
  const w = x1 - x0;
  const start = (n: number): number => Math.floor(x0 / n) * n;
  if (theme === 'bridge') {
    // 세로 판자와 그 사이로 보이는 밤하늘
    for (let x = start(46); x < x1; x += 46) {
      c.fillStyle = hash(x) > 0.5 ? '#0e5644' : '#17705a';
      c.fillRect(x, 6, 40, H - 4);
      c.fillStyle = '#1f3f9a';
      c.fillRect(x + 40, 6, 6, H - 4);
      L(c, `M${x},6 L${x},${H} M${x + 40},6 L${x + 40},${H}`, INK, 2.2);
      L(c, `M${x + 10},${12 + hash(x) * 40} L${x + 11},${H * 0.6} M${x + 22},${H * 0.3} L${x + 21},${H - 8} M${x + 32},14 L${x + 31},${H * 0.45}`, 'rgba(3,30,26,.6)', 2);
      L(c, `M${x + 5},10 L${x + 5},${H - 8}`, 'rgba(120,230,190,.16)', 3);
    }
    c.fillStyle = '#0a1650';
    c.fillRect(x0, H, w, bottom - H + 4);
    for (const [y, hh] of [[4, -30], [H + 14, -28]] as const) {
      for (let x = start(44); x < x1; x += 44) for (const [col, lw] of [[INK, 7], ['#8a9a78', 3.8]] as const) L(c, `M${x},${y + hh} L${x + 22},${y} L${x + 44},${y + hh}`, col, lw);
      for (const [col, lw] of [[INK, 8], ['#a07a48', 4.6]] as const) L(c, `M${x0},${y + hh} L${x1},${y + hh} M${x0},${y} L${x1},${y}`, col, lw);
      for (let x = start(44); x < x1; x += 44) { E(c, x, y + hh, 5.4, 5.4, '#9aa884', 2); E(c, x + 22, y, 5, 5, '#9aa884', 2); }
    }
    return;
  }
  if (theme === 'harbor') {
    for (let l = 0; l < LANES; l++) for (let x = start(84) - (l % 2) * 42; x < x1; x += 84) {
      const y = 8 + l * LANE_H;
      L(c, `M${x},${y} L${x - 6},${y + LANE_H} M${x + 28},${y} L${x + 24},${y + LANE_H} M${x + 56},${y} L${x + 52},${y + LANE_H}`, '#1c1f48', 2.4);
      L(c, `M${x + 12},${y + 8} L${x + 9},${y + 34} M${x + 42},${y + 20} L${x + 39},${y + 48}`, 'rgba(20,22,60,.5)', 2);
      E(c, x + 5, y + 6, 1.6, 1.6, INK, 0);
      E(c, x + 33, y + 6, 1.6, 1.6, INK, 0);
    }
    for (let l = 0; l <= LANES; l++) L(c, `M${x0},${8 + l * LANE_H} L${x1},${8 + l * LANE_H}`, '#1c1f48', 3);
    return;
  }
  const n = Math.round(w / 15);
  if (theme === 'cave' || theme === 'volcano') {
    // 갈라진 바위 바닥
    for (let l = 0; l < LANES * 2; l++) for (let x = start(70) - (l % 2) * 34; x < x1; x += 70) {
      const y = 10 + l * 28;
      const j = hash(x + l * 31);
      const col = tintHex(l % 4 < 2 ? k.laneA : k.laneB, 0.86 + j * 0.3);
      S(c, `M${x + 4 + j * 8},${y + 3} L${x + 34},${y + 1 + j * 4} L${x + 64 - j * 6},${y + 4} L${x + 67},${y + 18} L${x + 46},${y + 26 - j * 3} L${x + 14},${y + 25} L${x + 2},${y + 14} Z`, col, 0, 5);
      L(c, `M${x + 4 + j * 8},${y + 3} L${x + 2},${y + 14} L${x + 14},${y + 25} L${x + 46},${y + 26 - j * 3} L${x + 67},${y + 18}`, theme === 'volcano' && j > 0.7 ? '#ff8a2e' : k.edge, theme === 'volcano' && j > 0.7 ? 3 : 2.6);
    }
  }
  if (theme === 'road') {
    for (let x = start(130); x < x1; x += 130) S(c, `M${x},${8 + 2 * LANE_H - 4} L${x + 62},${8 + 2 * LANE_H - 5} L${x + 66},${8 + 2 * LANE_H + 4} L${x + 30},${8 + 2 * LANE_H + 5} L${x + 4},${8 + 2 * LANE_H + 4} Z`, '#c8a838', 0, 2);
    for (let i = 0; i < n / 5; i++) { const x = x0 + hash(i) * w; const y = 20 + hash(i + 50) * (H - 40); L(c, `M${x},${y} l14,6 l8,-4 l12,9 M${x + 22},${y + 2} l-4,12 l6,8`, '#17181c', 2); }
  }
  if (theme === 'snow') {
    for (let i = 0; i < n * 0.7; i++) { const x = x0 + hash(i) * w; const y = 22 + hash(i + 50) * (H - 34); const q = 8 + hash(i + 8) * 16; c.fillStyle = 'rgba(140,196,228,.5)'; c.fill(new Path2D(`M${x - q},${y} Q${x + q * 0.4},${y + 3} ${x + q},${y - q * 0.7} Q${x + q * 0.7},${y + 6} ${x - q},${y} Z`)); }
  }
  // 지평선을 덮는 풀숲
  const snow = theme === 'snow';
  for (let x = start(17); x < x1; x += 17) {
    const h = 9 + hash(x) * 15;
    if (theme === 'desert' || theme === 'road' || theme === 'cave' || theme === 'volcano') { if (hash(x + 5) > 0.55) pebble(c, x, 8, 5 + hash(x) * 6, k.kind === 'canyon' ? '#a88a6a' : k.bark); continue; }
    if (snow && hash(x + 9) > 0.45) { S(c, `M${x - 12},14 Q${x - 6},${-h * 0.5} ${x + 6},${-h * 0.4} Q${x + 20},${-h * 0.2} ${x + 26},14 Z`, '#ffffff', 0, 3, '#c3e2f2'); continue; }
    const col = snow ? '#5f7a5c' : theme === 'title' ? '#0f8a50' : tintHex(k.laneB, 0.72);
    S(c, `M${x - 4},12 Q${x - 3},${10 - h * 0.7} ${x - 8},${8 - h} Q${x + 2},${8 - h * 0.6} ${x + 3},6 Q${x + 5},${6 - h} ${x + 11},${6 - h * 1.1} Q${x + 8},-2 ${x + 10},6 Q${x + 14},${8 - h * 0.6} ${x + 21},${8 - h * 0.7} Q${x + 15},4 ${x + 15},12 Z`, col, 1.8, 2);
    if (snow) S(c, `M${x - 14},14 Q${x - 10},${2 - h * 0.35} ${x},${5 - h * 0.3} Q${x + 12},${-h * 0.3} ${x + 20},14 Z`, '#ffffff', 0, 2, '#d3ecf8');
  }
  // 바닥 장식
  for (let i = 0; i < n; i++) {
    const x = x0 + hash(i + 200) * w;
    const y = 24 + hash(i + 300) * (bottom - 30);
    const m = i % 7;
    if (m === 0) pebble(c, x, y, 3 + hash(i) * 4, theme === 'forest' || theme === 'title' ? '#8a9a7a' : k.kind === 'canyon' ? '#8a7468' : '#5a6472');
    else if (k.kind === 'cave' || k.kind === 'lava') continue;
    else if (m < 4 && snow) L(c, `M${x},${y} q3,-7 9,-5 q-4,2 -3,5 M${x},${y} q-3,-6 -9,-3 M${x + 1},${y} q6,-1 9,3`, '#6f8a62', 1.5);
    else if (!snow && theme !== 'road') L(c, `M${x},${y} q-2,-6 -6,-8 M${x + 2},${y} q0,-7 2,-10 M${x + 4},${y} q3,-5 7,-6`, m % 2 ? k.deco : tint(k.laneA, true), 1.8);
    if (theme === 'forest' && m === 5) for (const [a, b] of [[0, 0], [7, 3], [-5, 4]] as const) { E(c, x + a, y - 8 + b, 2, 2, '#ffffff', 0); E(c, x + a, y - 8 + b, 0.8, 0.8, '#f0c02a', 0); }
  }
}

/** 해적선 집. (0,0) = 배 앞머리 x, 지평선 y */
export function drawShip(c: Ctx, ruined: boolean): void {
  c.save();
  if (ruined) { c.translate(-14, 46); c.rotate(-0.14); }
  // 돛대와 조각보 돛
  S(c, 'M-134,-20 L-131,-190 L-122,-190 L-120,-20 Z', '#7a5a44', 3, 4);
  if (!ruined) {
    S(c, 'M-126,-184 Q-60,-168 -12,-108 Q-4,-72 -8,-60 L-46,-28 Q-62,-56 -122,-74 Z', '#9a2f3a', 3, 14);
    for (const [d, f] of [['M-122,-150 L-88,-152 L-80,-122 L-120,-118 Z', '#7a4a3c'], ['M-72,-138 L-44,-134 L-38,-104 L-68,-108 Z', '#b8505a'], ['M-104,-112 L-72,-108 L-66,-80 L-98,-86 Z', '#c86a6a'], ['M-60,-100 L-30,-98 L-20,-70 L-50,-68 Z', '#7a4a3c'], ['M-36,-126 L-14,-104 L-10,-88 L-30,-96 Z', '#8a5a44']] as const) S(c, d, f, 1.6, 4);
    L(c, 'M-118,-176 Q-66,-154 -30,-104 M-122,-96 Q-76,-82 -44,-40', 'rgba(30,8,14,.6)', 1.8);
    S(c, 'M-131,-190 L-90,-200 L-98,-188 L-88,-178 L-131,-172 Z', '#1c1c26', 2.4, 3);
    E(c, -112, -187, 5, 4.6, '#ffffff', 0);
    L(c, 'M-114,-188 l0.1,0.1 M-110,-188 l0.1,0.1', INK, 2);
  }
  // 뒤쪽 붉은 뱃전
  S(c, 'M-34,-20 L-12,-37 L1,-31 Q-3,30 -12,68 Q-24,110 -44,140 L-52,92 L-36,60 Q-26,20 -34,-20 Z', '#a84c50', 3, 8);
  L(c, 'M-6,-32 Q-9,30 -22,74 Q-32,104 -44,124 M-30,2 L-6,-6 M-30,30 L-8,26 M-36,62 L-14,62 M-46,92 L-24,92', 'rgba(50,8,20,.65)', 1.8);
  // 선실 벽
  S(c, 'M-200,-22 L-34,-18 Q-26,30 -38,78 L-200,76 Z', '#b08c80', 3, 10);
  for (const x of [-184, -166, -148, -130, -78, -62, -48]) L(c, `M${x},-16 Q${x + 3},30 ${x - 2},76`, 'rgba(56,30,40,.75)', 1.8);
  L(c, 'M-172,8 L-170,26 M-140,40 L-141,58 M-70,30 L-71,48 M-54,52 L-55,68', 'rgba(56,30,40,.6)', 1.5);
  // 지붕
  S(c, 'M-206,-26 Q-120,-76 -36,-52 Q-18,-44 -12,-36 L-26,-14 Q-110,-30 -206,-12 Z', '#2c2a66', 3, 10);
  L(c, 'M-200,-24 Q-110,-52 -20,-28 M-180,-38 Q-110,-60 -40,-44', '#5f64a8', 2.4);
  S(c, 'M-206,-14 Q-110,-32 -26,-16 L-28,-9 Q-110,-24 -206,-5 Z', '#d8b0a0', 2.2, 3);
  // 문과 둥근 창
  S(c, 'M-126,77 L-126,26 Q-124,-4 -104,-4 Q-86,-2 -84,28 L-84,77 Z', '#ead89a', 2.8, 5);
  S(c, 'M-119,77 L-119,28 Q-117,5 -104,5 Q-93,6 -91,30 L-91,77 Z', '#26246a', 2.4, 6);
  E(c, -97, 44, 2, 2, '#f0c23c', 1);
  E(c, -60, 7, 15, 15, '#ead89a', 2.8);
  E(c, -60, 7, 9.4, 9.4, '#33201e', 2.2);
  E(c, -160, 7, 15, 15, '#ead89a', 2.8);
  E(c, -160, 7, 9.4, 9.4, '#33201e', 2.2);
  // 갑판
  S(c, 'M-206,76 L-40,76 L-58,104 L-206,104 Z', '#7c6e74', 2.8, 4);
  L(c, 'M-206,84 L-44,84 M-206,93 L-50,93', 'rgba(30,20,34,.65)', 1.8);
  // 난간
  S(c, 'M-206,104 L-70,102 L-74,126 L-206,128 Z', '#4a2a2c', 2, 3);
  for (const x of [-186, -164, -142, -120, -98]) S(c, `M${x},102 L${x + 8},102 L${x + 7},128 L${x + 1},128 Z`, '#c8a078', 2, 2);
  S(c, 'M-206,94 Q-110,90 -66,98 L-64,107 Q-110,100 -206,105 Z', '#ead89a', 2.6, 4);
  // 이름이 적힌 띠와 줄무늬 선체
  S(c, 'M-206,126 L-62,118 Q-54,138 -58,158 L-206,170 Z', '#6a1f34', 3, 5);
  L(c, 'M-206,131 L-61,123 M-206,164 L-60,152', '#ead89a', 2.4);
  at(c, -132, 147, -0.06, () => L(c, 'M-34,-6 Q-26,-10 -28,2 M-34,-7 Q-20,-12 -24,-3 Q-18,-2 -26,5 L-31,5 M-15,-8 L-17,5 M-10,-1 Q-14,0 -12,5 Q-7,5 -6,-1 L-6,5 M2,-1 Q-3,-1 -2,4 Q0,6 3,4 M8,-8 L7,5 M13,-2 L8,1 L13,5 M22,-1 Q17,-1 18,4 Q20,6 23,4 M27,0 Q24,3 27,5 Q31,4 31,-1 L31,5 M37,-7 L36,5 M33,-2 L41,-3', '#f0c8b0', 1.6));
  S(c, 'M-206,168 L-60,156 Q-72,184 -100,202 Q-140,216 -206,218 Z', '#a8bfe6', 3, 9, '#5f7cc0');
  for (const x of [-190, -174, -158, -142, -126, -110, -94]) L(c, `M${x},${166 - (x + 206) * 0.07} Q${x + 2},190 ${x - 6},214`, '#3a4c8a', 1.8);
  S(c, 'M-72,106 Q-56,108 -56,130 Q-58,176 -92,206 L-104,204 Q-70,172 -68,130 Z', '#ead89a', 2.8, 4);
  if (!ruined) {
    // 옆 사다리
    const lad = 'M-40,122 L-26,214 M-56,122 L-44,214';
    L(c, lad, INK, 6.4);
    L(c, lad, '#a8764a', 3.2);
    for (let i = 0; i < 6; i++) { const y = 132 + i * 14; const q = -38 + i * 2.1; L(c, `M${q - 16},${y} L${q + 1},${y - 1}`, INK, 6); L(c, `M${q - 16},${y} L${q + 1},${y - 1}`, '#c89058', 3); }
  }
  c.restore();
}

/** 좀비 기지: 금이 간 거대한 석조 무덤. (0,0) = 앞면 x, 지평선 y */
export function drawTomb(c: Ctx, ruined: boolean, t: number): void {
  const base = '#4c6070';
  const dark = '#22303c';
  if (ruined) {
    S(c, 'M-8,226 L0,150 L30,104 L52,136 L80,74 L116,118 L150,60 L206,40 L206,226 Z', base, 3.2, 22, dark);
    L(c, 'M40,150 L56,190 L44,220 M90,110 L104,160 L92,200 M150,90 L160,150', INK, 2.6);
    for (const [x, y, r] of [[-26, 206, 16], [18, 214, 20], [-46, 160, 9], [-12, 178, 11]] as const) pebble(c, x, y, r, '#7a8a98');
    return;
  }
  // 뒤쪽 탑
  S(c, 'M66,226 L66,-150 L82,-178 L96,-152 L116,-190 L138,-154 L160,-182 L206,-160 L206,226 Z', '#2e3e4c', 3.2, 20, '#18222c');
  L(c, 'M96,-120 L112,-80 L98,-40 L110,0 M150,-140 L140,-90 L158,-40 M130,-20 L206,-24 M84,60 L206,54 M140,54 L136,130', '#101820', 2.6);
  L(c, 'M72,-140 L72,40 M122,-172 L122,-130', '#5c7284', 2.4);
  S(c, 'M116,14 Q132,4 150,16 L152,48 L114,50 Z', '#0e141c', 2.4, 4);
  // 앞쪽 벽
  S(c, 'M12,226 L-2,150 L4,90 L-4,8 L12,-20 L8,-104 L24,-128 L44,-108 L60,-132 L82,-104 L88,226 Z', base, 3.4, 16, dark);
  L(c, 'M14,-90 L30,-70 L22,-44 M66,-96 L56,-60 L74,-30 M4,40 L18,52 L12,80 M10,120 L24,130 L20,160', '#16202a', 2.4);
  L(c, 'M8,2 L16,-16 L13,-98', '#a8bcca', 2.2);
  // 뾰족한 아치 장식과 어두운 입구
  S(c, 'M20,150 L20,-6 L34,-20 L40,-44 L50,-24 L58,-46 L64,-18 L78,-8 L78,150 L68,144 L68,46 L49,8 L31,46 L31,144 Z', '#8fa8b8', 2.8, 6, '#5a7080');
  L(c, 'M24,120 L24,0 L36,-14 M73,20 L73,120', '#d8e6ee', 1.8);
  S(c, 'M31,150 L31,46 L49,8 L68,46 L68,150 Z', '#0d1016', 2.6, 5);
  c.globalAlpha = 0.3 + Math.sin(t * 2.2) * 0.12;
  E(c, 50, 104, 13, 42, '#5fd060', 0);
  c.globalAlpha = 1;
  // 떨어져 나온 돌덩이
  for (const [x, y, r] of [[-22, 48, 9], [-26, 66, 6], [-18, 108, 12], [-30, 136, 14], [-12, 154, 6], [-24, 196, 9]] as const) pebble(c, x, y, r, '#3c4c5a');
  // 작은 비석과 앞의 철십자
  stone(c, 2, 62, 0.72, -0.12);
  S(c, 'M24,232 L30,186 L12,184 L8,158 L36,162 L38,132 L52,124 L78,130 L76,156 L96,154 L98,182 L74,184 L76,232 Z', '#3a4854', 3, 12, '#1c242c');
  S(c, 'M18,232 L28,190 L6,192 L4,166 L30,166 L30,138 L52,136 L52,164 L76,160 L78,186 L52,188 L58,232 Z', '#e4e8ea', 2.6, 3, '#a8b0b6');
  S(c, 'M27,232 L35,184 L12,186 L11,172 L36,172 L36,144 L46,143 L46,170 L70,167 L71,180 L46,182 L50,232 Z', '#56636c', 1.8, 4, '#333e46');
  stone(c, 118, 222, 1.7, 0.03);
  stone(c, 172, 214, 1.5, -0.05);
}

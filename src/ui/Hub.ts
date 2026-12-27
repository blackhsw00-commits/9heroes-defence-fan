import { ARMOR_MUL, BASE_UPGRADES, FORM_LEVELS, HERO_MAX_LV, HERO_UNLOCK, SKILL_MAX_LV, SKILLS, SUPER_MAX_LV, SUPER_WORLD, formOf, heroUpCost, levelMul, skillUpCost, superUpCost } from '../data/config';
import { HEROES, SUPERS } from '../data/heroes';
import type { Armor, UnitType } from '../data/types';
import { STAGES_PER_WORLD, WORLDS, makeStage, type Theme } from '../data/waves';
import { heroOpen, skillOpen, superOpen, type SaveData } from '../engine/Save';
import type { Layout } from '../engine/Viewport';
import { E, INK, L, P, at } from '../entities/art';
import { sprite } from '../entities/sprites';
import { heroCard } from './cards';
import { box, text, type Rect } from './draw';
import type { UiContext } from './UiContext';
import { W, crown, food, lock, paper, plankWall, potionOrb, skillIcon, superFood, woodBoard } from './wood';

export type Tab = 'up' | 'super' | 'map';
export interface HubState { tab: Tab; world: number; pick: number; superPick: number; cheat: boolean; time: number }
export interface HubActions {
  tab(t: Tab): void; world(w: number): void; start(stage: number): void; back(): void; cheat(): void;
  pick(i: number): void; superPick(i: number): void; upgrade(i: number): void; upgradeSuper(i: number): void; toggleSuper(i: number): void;
}

const ARMOR: Record<Armor, string> = { light: '가벼움', medium: '보통', heavy: '무거움', hero: '히어로' };
const TYPE: Record<UnitType, string> = { melee: '근접', range: '원거리', air: '공중' };

export function drawHub(ui: UiContext, l: Layout, s: SaveData, st: HubState, act: HubActions): void {
  const { c } = ui;
  const z = l.safe;
  plankWall(c, { x: 0, y: 0, w: l.w, h: l.h });
  ui.block({ x: 0, y: 0, w: l.w, h: l.h });

  // 상단 탭
  const th = 38;
  const menuW = Math.min(84, z.w * 0.2);
  // 왼쪽 위 구석의 둥근 메뉴 다이얼
  const mr = menuW * 0.92;
  const mx = z.x + menuW * 0.3;
  const my = z.y + 4;
  E(c, mx, my, mr, mr * 0.78, '#1c2a14', 3);
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI) / 9 + 0.06;
    c.beginPath();
    c.ellipse(mx, my, mr * 0.96, mr * 0.74, 0, a, a + 0.18);
    c.ellipse(mx, my, mr * 0.8, mr * 0.6, 0, a + 0.18, a, true);
    c.fillStyle = '#a8d838';
    c.fill();
  }
  E(c, mx, my, mr * 0.76, mr * 0.57, '#e2ecf0', 2.4);
  text(c, '메뉴', z.x + menuW * 0.38, z.y + 20, Math.min(22, menuW * 0.27), W.yellow, { align: 'center', weight: 900, outline: '#3a1c08' });
  ui.region({ x: 0, y: 0, w: z.x + menuW + 8, h: z.y + 52 }, act.back);
  const tw = Math.min(150, (z.w - menuW - 34) / 3);
  const tx = z.x + z.w - tw * 3 - 6;
  const sup = superOpen(s, st.cheat);
  ([['up', '업그레이드'], ['super', '슈퍼히어로'], ['map', '지도']] as const).forEach(([t, name], i) => {
    const r: Rect = { x: tx + i * tw, y: z.y + 6, w: tw - 4, h: th };
    ui.button(r, name, () => act.tab(t), { on: st.tab === t, size: Math.min(15, tw * 0.145), disabled: t === 'super' && !sup });
    if (t === 'super' && !sup) lock(c, r.x + r.w - 12, r.y + r.h - 8, 9);
  });

  // 재화
  const ry = z.y + th + 12;
  const rw = Math.min(300, z.w - 90);
  const rx = z.x + z.w - rw - 8;
  box(c, { x: rx, y: ry, w: rw, h: 26 }, 6, W.panel, INK, 2);
  superFood(c, rx + 18, ry + 12, 12);
  text(c, s.superFood.toLocaleString(), rx + 34, ry + 14, 15, W.yellow, { weight: 900 });
  food(c, rx + rw * 0.42, ry + 13, 11);
  text(c, st.cheat ? '무제한' : s.food.toLocaleString(), rx + rw * 0.42 + 17, ry + 14, 15, W.yellow, { weight: 900, max: rw * 0.5 });
  ui.button({ x: z.x + 6, y: ry - 2, w: 64, h: 30 }, '치트', act.cheat, { on: st.cheat, size: 13 });

  const area: Rect = { x: z.x + 8, y: ry + 34, w: z.w - 16, h: z.y + z.h - ry - 42 };
  if (st.tab === 'map') map(ui, area, s, st, act);
  else if (st.tab === 'up') upgrades(ui, area, s, st, act);
  else supers(ui, area, s, st, act);
}

// ───────────── 지도 ─────────────

const PATH: readonly (readonly [number, number])[] = [
  [0.1, 0.3], [0.2, 0.62], [0.33, 0.8], [0.4, 0.48], [0.36, 0.18], [0.53, 0.22], [0.58, 0.55], [0.63, 0.83], [0.77, 0.66], [0.87, 0.34],
];
const TINT: Record<Theme, string> = { snow: '#dfeaf6', forest: '#cfe6a8', desert: '#f4dba0', harbor: '#c3cbe6', lake: '#c0e8e2', road: '#dcd6cc', volcano: '#f0bda4', graveyard: '#cdd3cc', cave: '#dcc8ea', bridge: '#c4d6f6' };

function map(ui: UiContext, a: Rect, s: SaveData, st: HubState, act: HubActions): void {
  const { c } = ui;
  const w = st.world;
  const world = WORLDS[w]!;
  const openWorld = st.cheat || s.cleared >= w * STAGES_PER_WORLD;
  // 월드 선택
  const hh = 44;
  ui.button({ x: a.x, y: a.y, w: 48, h: hh }, '◀', () => act.world(w - 1), { disabled: w === 0, size: 18 });
  ui.button({ x: a.x + a.w - 48, y: a.y, w: 48, h: hh }, '▶', () => act.world(w + 1), { disabled: w === WORLDS.length - 1, size: 18 });
  woodBoard(c, { x: a.x + 54, y: a.y, w: a.w - 108, h: hh });
  text(c, `월드 ${w + 1}  ${world.name}`, a.x + a.w / 2, a.y + hh / 2 + 1, 18, W.cream, { align: 'center', weight: 900, outline: INK, max: a.w - 124 });

  const m: Rect = { x: a.x, y: a.y + hh + 6, w: a.w, h: a.h - hh - 6 };
  paper(c, m);
  mapDeco(ui, m, world.theme, w);
  // 세로로 긴 화면에서는 길을 세로로 눕힘
  const tall = m.h > m.w * 1.05;
  const at2 = (i: number): { x: number; y: number } => {
    const [px, py] = PATH[i]!;
    return tall ? { x: m.x + m.w * (0.06 + py * 0.88), y: m.y + m.h * (0.04 + px * 0.95) } : { x: m.x + m.w * px, y: m.y + m.h * py };
  };
  c.lineCap = c.lineJoin = 'round';
  for (const [col, lw] of [['rgba(120,90,50,.28)', 17], ['#fffdf0', 12]] as const) {
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.beginPath();
    for (let i = 0; i < PATH.length; i++) {
      const p = at2(i);
      const q = i ? at2(i - 1) : p;
      if (!i) c.moveTo(p.x, p.y);
      else c.quadraticCurveTo(q.x + (p.x - q.x) * 0.25, q.y + (p.y - q.y) * 0.75, p.x, p.y);
    }
    c.stroke();
  }
  const k = Math.min(1.25, Math.max(0.78, Math.min(m.w, m.h) / 330));
  for (let i = 0; i < STAGES_PER_WORLD; i++) {
    const idx = w * STAGES_PER_WORLD + i;
    const p = at2(i);
    const done = s.cleared > idx;
    const open = openWorld && (st.cheat || s.cleared >= idx);
    const boss = i === STAGES_PER_WORLD - 1;
    const hot = open && !done;
    at(c, p.x, p.y, 0, () => {
      if (done) {
        P(c, 'M-10,17 Q0,13 12,17 L10,20 L-9,20 Z', '#c8b88a', 1.4);
        P(c, 'M-6,17 L-3,-27 L2,-27 L0,17 Z', '#7a4a2a', 2);
        P(c, 'M1,-26 Q12,-32 20,-24 Q26,-20 33,-24 L28,-6 Q20,-2 14,-7 Q8,-11 -1,-7 Z', '#fbfaf2', 2.2);
        E(c, 15, -16, 3.6, 3.4, INK, 0);
        crown(c, -1, -36, 10);
      } else {
        const pulse = hot ? 1 + Math.sin(st.time * 5) * 0.06 : 1;
        c.scale(pulse, pulse);
        const col = !open ? '#6c747c' : boss ? '#c0453a' : '#3f9fd0';
        // 각진 입체 묘비
        P(c, 'M8,18 L18,11 L18,-13 L10,-28 L2,-32 L-2,-24 Z', '#26323c', 2.2);
        P(c, 'M-17,18 L-15,-12 L-7,-27 L4,-29 L12,-14 L13,18 L2,20 Z', col, 2.4);
        L(c, 'M-8,-12 L4,-14 M-9,-5 L6,-7 M-9,2 L1,1 M6,4 L2,12', 'rgba(10,16,24,.75)', 1.8);
        L(c, 'M-13,8 L-11,-11 L-5,-23', 'rgba(255,255,255,.5)', 1.6);
      }
    }, k * (boss ? 1.4 : 1));
    text(c, `${w + 1}-${i + 1}`, p.x, p.y + (boss ? 31 : 25) * k, 13 * Math.min(1.1, k), open ? '#ffffff' : '#d8d4cc', { align: 'center', weight: 900, outline: INK });
    if (open) ui.region({ x: p.x - 26, y: p.y - 34, w: 52, h: 68 }, () => act.start(idx));
  }
  const next = makeStage(Math.min(s.cleared, WORLDS.length * STAGES_PER_WORLD - 1));
  if (next.world === w) text(c, `파란 묘비를 누르면 ${next.label} 시작`, m.x + m.w / 2, m.y + m.h - 18, 12.5, '#6a4a2a', { align: 'center', weight: 800, max: m.w - 60 });
}

/** 양피지에 잉크로 그린 나무·바위 낙서 */
function mapDeco(ui: UiContext, m: Rect, theme: Theme, seed: number): void {
  const { c } = ui;
  c.save();
  c.beginPath();
  c.rect(m.x + 12, m.y + 12, m.w - 24, m.h - 24);
  c.clip();
  c.globalAlpha = 0.42;
  const g = c.createRadialGradient(m.x + m.w / 2, m.y + m.h / 2, 10, m.x + m.w / 2, m.y + m.h / 2, Math.max(m.w, m.h) * 0.6);
  g.addColorStop(0, TINT[theme]);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(m.x, m.y, m.w, m.h);
  const n = Math.min(60, Math.round((m.w * m.h) / 5200));
  const h = (i: number): number => Math.abs(Math.sin((i + seed * 100) * 12.9898) * 43758.5) % 1;
  c.globalAlpha = 0.8;
  for (let i = 0; i < n; i++) {
    const x = m.x + 26 + h(i) * (m.w - 52);
    const y = m.y + 34 + h(i + 500) * (m.h - 60);
    at(c, x, y, 0, () => {
      if (i % 4 === 3) L(c, 'M-8,0 q4,-6 8,0 q4,-5 8,0', '#8a7448', 1.6);
      else if (theme === 'desert' || theme === 'road') P(c, 'M-2,8 L-2,-2 L-7,-2 L-7,-8 L-4,-8 L-4,-5 L-2,-5 L-2,-13 L2,-13 L2,-3 L4,-3 L4,-7 L7,-7 L7,0 L2,0 L2,8 Z', '#7aa85a', 1.3);
      else if (theme === 'cave') P(c, 'M-6,8 L-5,-4 L0,-13 L5,-3 L6,8 Z', '#6ab8e8', 1.3);
      else if (theme === 'volcano') P(c, 'M-11,8 L-4,-8 L4,-8 L11,8 Z M-4,-8 L0,-2 L4,-8 Z', '#c8684a', 1.3);
      else if (theme === 'graveyard') P(c, 'M-6,8 L-6,-6 Q0,-13 6,-6 L6,8 Z', '#9aa4a8', 1.3);
      else P(c, 'M-2,9 L-2,4 L-8,4 L-4,-2 L-6,-2 L0,-13 L6,-2 L4,-2 L8,4 L2,4 L2,9 Z', theme === 'snow' ? '#a8c8c0' : theme === 'harbor' || theme === 'bridge' ? '#8a9ac8' : '#6ab07a', 1.3);
    }, 0.9 + h(i + 9) * 0.5);
  }
  c.restore();
}

// ───────────── 업그레이드 ─────────────

/** 선택 번호: 0~9 히어로, 10~12 스킬, 13~16 본부 */
function upgrades(ui: UiContext, a: Rect, s: SaveData, st: HubState, act: HubActions): void {
  const { c } = ui;
  const wide = a.w > 560;
  const per = wide ? 10 : 5;
  const g = 5;
  const cw = Math.min((a.w - g * (per - 1)) / per, 86);
  const ch = Math.min(cw * 1.05, wide ? a.h * 0.26 : a.h * 0.135);
  const x0 = a.x + (a.w - cw * per - g * (per - 1)) / 2;
  let y = a.y + 14;
  const head = (t: string, x: number, yy: number): void => text(c, t, x, yy, 13, W.cream, { weight: 900, outline: INK });
  head('히어로', x0, y - 7);
  HEROES.forEach((h, i) => {
    const r: Rect = { x: x0 + (i % per) * (cw + g), y: y + 2 + Math.floor(i / per) * (ch + g), w: cw, h: ch };
    const open = heroOpen(s, i, st.cheat);
    heroCard(c, r, { look: h.look, form: 0, lv: s.heroLv[i]!, cost: h.cost, locked: !open, gold: h.id === 'biho', selected: st.pick === i, time: st.time });
    if (!open) lock(c, r.x + r.w / 2, r.y + r.h / 2, 13);
    ui.region(r, () => act.pick(i));
  });
  y += (ch + g) * (10 / per) + 20;
  // 스킬 3 + 본부 4 를 한 줄로
  const sw = Math.min((a.w - g * 6 - 12) / 7, 74);
  const sh = Math.min(sw, wide ? a.h * 0.2 : a.h * 0.12);
  const sx = a.x + (a.w - sw * 7 - g * 6 - 12) / 2;
  head('스킬', sx, y - 7);
  head('본부', sx + 3 * (sw + g) + 12, y - 7);
  for (let k = 0; k < 7; k++) {
    const r: Rect = { x: sx + k * (sw + g) + (k > 2 ? 12 : 0), y: y + 2, w: sw, h: sh };
    const id = 10 + k;
    const open = k > 2 || skillOpen(s, k, st.cheat);
    box(c, r, 6, st.pick === id ? '#8a6a2a' : '#3a2820', st.pick === id ? '#fff36a' : INK, 2.6);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h * 0.43;
    const q = Math.min(r.w, r.h) * 0.33;
    c.globalAlpha = open ? 1 : 0.35;
    if (k < 3) skillIcon(c, k, cx, cy, q);
    else baseIcon(ui, k - 3, cx, cy, q, st.time);
    c.globalAlpha = 1;
    if (!open) lock(c, cx, cy, 11);
    text(c, `LV.${k < 3 ? s.skillLv[k] : s.baseLv[k - 3]}`, cx, r.y + r.h - 7, 10.5, W.yellow, { align: 'center', weight: 900, outline: INK });
    ui.region(r, () => act.pick(id));
  }
  y += sh + 10;
  detail(ui, { x: a.x, y, w: a.w, h: a.y + a.h - y }, s, st, act);
}

function baseIcon(ui: UiContext, k: number, x: number, y: number, q: number, t: number): void {
  const { c } = ui;
  if (k === 0) potionOrb(c, x, y, q * 0.85, 1, 1, t);
  else if (k === 1) at(c, x, y, 0, () => { P(c, 'M0,-18 Q14,0 10,9 Q0,20 -10,9 Q-14,0 0,-18 Z', '#4fd8ee', 2.6); P(c, 'M-2,-4 L2,-4 L2,1 L7,1 L7,5 L2,5 L2,10 L-2,10 L-2,5 L-7,5 L-7,1 L-2,1 Z', '#ffffff', 1.4); }, q / 19);
  else if (k === 2) at(c, x, y, 0, () => { P(c, 'M-20,0 L20,-3 Q18,16 6,17 L-12,17 Q-18,12 -20,0 Z', '#a8683a', 2.6); P(c, 'M-3,-1 L-3,-22 L1,-22 L1,-1 Z', '#7a4a2a', 1.8); P(c, 'M2,-20 Q17,-14 15,-5 L2,-4 Z', '#f4ead2', 2); }, q / 20);
  else unitArt(ui, 'mouse', 0, x - q * 0.2, y + q * 1.05, (q * 2) / 54, 0, t);
}

function unitArt(ui: UiContext, look: Parameters<typeof sprite>[0], form: number, x: number, y: number, s: number, atk: number, t: number): void {
  const { c } = ui;
  const sp = sprite(look, { c: (t * 0.55) % 1, moving: false, atk, f: form, phase: look === 'biho' ? 'ground' : undefined }, true);
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.drawImage(sp.img, sp.x, sp.y, sp.w, sp.h);
  c.restore();
}

function upBtn(ui: UiContext, r: Rect, o: { max: boolean; cost: number; have: number; free: boolean; sf?: boolean }, fn: () => void): void {
  const { c } = ui;
  if (o.max) { ui.button(r, '최고 레벨', () => {}, { disabled: true }); return; }
  const ok = o.free || o.have >= o.cost;
  ui.button(r, '', fn, { primary: true, disabled: !ok });
  text(c, '강화', r.x + 14, r.y + r.h / 2 + 1, 16, W.cream, { weight: 900, outline: INK });
  (o.sf ? superFood : food)(c, r.x + r.w * 0.46, r.y + r.h / 2, 10);
  text(c, o.free ? '무료' : o.cost.toLocaleString(), r.x + r.w - 12, r.y + r.h / 2 + 1, 15, ok ? '#ffffff' : '#ffb0a0', { align: 'right', weight: 900, outline: INK, max: r.w * 0.42 });
}

/** 상세창 배치: 넓으면 그림 왼쪽, 세로로 길면 그림 위쪽. 글자는 창 크기에 맞춰 키움 */
function panel(r: Rect): { z: number; tall: boolean; x: number; w: number; top: number; ax: number; ay: number; k: number } {
  const tall = r.h > r.w * 0.85;
  if (tall) {
    const z = Math.min(1.15, r.w / 340);
    const ah = r.h * 0.52;
    return { z, tall, x: r.x + 14, w: r.w - 26, top: r.y + ah + 16, ax: r.x + r.w / 2 - 8, ay: r.y + ah / 2 + 6, k: Math.min(3, ah / 100) };
  }
  const z = Math.min(1.6, Math.max(1, Math.min(r.h / 170, r.w / 560)));
  const art = Math.min(r.w * 0.27, r.h * 1.15);
  const x = r.x + art + 8;
  return { z, tall, x, w: r.x + r.w - x - 12, top: r.y + (r.h < 135 ? 14 : 22 * z), ax: r.x + art * 0.46, ay: r.y + r.h / 2, k: Math.min(3, r.h / 112, art / 95) };
}

/** 짙은 갈색 설명판과 조각된 테두리 */
function infoPanel(ui: UiContext, r: Rect, t: number): void {
  const { c } = ui;
  box(c, r, 3, '#20140f', INK, 3);
  box(c, { x: r.x + 4, y: r.y + 4, w: r.w - 8, h: r.h - 8 }, 2, '#2a1a13', '#5a3a26', 1.4);
  // 구석에서 지켜보는 요리사 좀비
  if (r.h > 150) { c.save(); c.translate(r.x + r.w - 24, r.y + r.h - 56); c.scale(-1, 1); unitArt(ui, 'chef', 0, 0, 0, Math.min(0.7, r.h / 330), 0, t); c.restore(); }
}

function detail(ui: UiContext, r: Rect, s: SaveData, st: HubState, act: HubActions): void {
  const { c } = ui;
  if (r.h < 60) return;
  infoPanel(ui, r, st.time);
  const small = r.h < 135;
  const { z, tall, x, w: cw, top, ax, ay, k: ak } = panel(r);
  const btn: Rect = { x: r.x + r.w - Math.min(180, cw) - 10, y: r.y + r.h - (small ? 40 : 48), w: Math.min(180, cw), h: small ? 34 : 40 };
  const line = (small ? 15 : 19) * z;
  let y = top;
  const p = st.pick;
  if (p < 10) {
    const h = HEROES[p]!;
    const lv = s.heroLv[p]!;
    const f = formOf(lv);
    const open = heroOpen(s, p, st.cheat);
    unitArt(ui, h.look, f, ax, ay + 36 * ak, ak, st.time % 1.6 < 0.5 ? (st.time % 1.6) * 2 : 0, st.time);
    text(c, h.forms[f]!, x, y, (small ? 15 : 18) * z, W.yellow, { weight: 900, max: cw * 0.62 });
    text(c, `LV.${lv}`, r.x + r.w - 12, y, (small ? 14 : 16) * z, '#ffffff', { align: 'right', weight: 900 });
    y += line + 2;
    text(c, h.desc, x, y, 12.5 * z, W.dim, { weight: 500, max: cw });
    y += line;
    text(c, `체력 ${Math.round(h.hp * levelMul(lv)).toLocaleString()}   공격 ${Math.round(h.atk * levelMul(lv)).toLocaleString()}   방어 ${ARMOR[h.armor]}(-${Math.round((1 - ARMOR_MUL[h.armor]) * 100)}%)   ${TYPE[h.type]}`, x, y, 12.5 * z, '#ffffff', { max: cw });
    y += line;
    const nx = FORM_LEVELS.find((v) => v > lv);
    if (open) text(c, nx ? `LV.${nx}에 '${h.forms[f + 1]}'(으)로 변신` : '최종 변신 완료', x, y, 12.5 * z, '#9fe07a', { max: small && !tall ? cw - btn.w - 6 : cw });
    if (open) upBtn(ui, btn, { max: lv >= HERO_MAX_LV, cost: heroUpCost(h.cost, lv), have: s.food, free: st.cheat }, () => act.upgrade(p));
    else text(c, `${unlockLabel(HERO_UNLOCK[p]!)} 클리어 시 합류`, btn.x + btn.w, btn.y + btn.h / 2, 14 * z, '#ffb0a0', { align: 'right', weight: 800, max: cw });
    return;
  }
  const k = p - 10;
  if (k < 3) {
    const d = SKILLS[k]!;
    const lv = s.skillLv[k]!;
    skillIcon(c, k, ax, ay, 30 * ak);
    text(c, `${d.name}  LV.${lv}`, x, y, 17 * z, W.yellow, { weight: 900, max: cw });
    y += line + 2;
    text(c, d.desc, x, y, 12.5 * z, W.dim, { weight: 500, max: cw });
    y += line;
    text(c, `${k === 1 ? '초당 ' : ''}피해 ${Math.round(d.dmg * levelMul(lv)).toLocaleString()}   재사용 ${d.cooldown}초`, x, y, 12.5 * z, '#ffffff', { max: cw });
    if (skillOpen(s, k, st.cheat)) upBtn(ui, btn, { max: lv >= SKILL_MAX_LV, cost: skillUpCost(lv), have: s.food, free: st.cheat }, () => act.upgrade(p));
    else text(c, `${unlockLabel(d.unlockAt)} 클리어 시 사용`, btn.x + btn.w, btn.y + btn.h / 2, 14 * z, '#ffb0a0', { align: 'right', weight: 800, max: cw });
    return;
  }
  const b = BASE_UPGRADES[k - 3]!;
  const lv = s.baseLv[k - 3]!;
  baseIcon(ui, k - 3, ax, ay, 28 * ak, st.time);
  text(c, `${b.name}  LV.${lv}`, x, y, 17 * z, W.yellow, { weight: 900, max: cw });
  y += line + 2;
  text(c, b.desc, x, y, 12.5 * z, W.dim, { weight: 500, max: cw });
  y += line;
  text(c, lv < b.max ? `현재 ${b.value(lv).toLocaleString()}  →  다음 ${b.value(lv + 1).toLocaleString()}` : `현재 ${b.value(lv).toLocaleString()}`, x, y, 13 * z, '#ffffff', { max: cw });
  upBtn(ui, btn, { max: lv >= b.max, cost: b.cost(lv), have: s.food, free: st.cheat }, () => act.upgrade(p));
}

const unlockLabel = (n: number): string => `${Math.floor((n - 1) / STAGES_PER_WORLD) + 1}-${((n - 1) % STAGES_PER_WORLD) + 1}`;

// ───────────── 슈퍼히어로 ─────────────

function supers(ui: UiContext, a: Rect, s: SaveData, st: HubState, act: HubActions): void {
  const { c } = ui;
  if (!superOpen(s, st.cheat)) {
    text(c, `${SUPER_WORLD}월드부터 열립니다`, a.x + a.w / 2, a.y + a.h / 2, 18, W.cream, { align: 'center', outline: INK });
    return;
  }
  const wide = a.w > 560;
  const per = wide ? 9 : 5;
  const g = 5;
  const cw = Math.min((a.w - g * (per - 1)) / per, 96);
  const ch = Math.min(cw * 1.05, wide ? a.h * 0.3 : a.h * 0.16);
  const x0 = a.x + (a.w - cw * per - g * (per - 1)) / 2;
  SUPERS.forEach((h, i) => {
    const r: Rect = { x: x0 + (i % per) * (cw + g), y: a.y + Math.floor(i / per) * (ch + g), w: cw, h: ch };
    heroCard(c, r, { look: h.look, form: 4, lv: s.superLv[i]!, selected: st.superPick === i, time: st.time });
    const n = s.superPick.indexOf(i);
    if (n >= 0) crown(c, r.x + r.w - 13, r.y + 12, 9);
    ui.region(r, () => act.superPick(i));
  });
  const y = a.y + (ch + g) * Math.ceil(9 / per) + 6;
  const r: Rect = { x: a.x, y, w: a.w, h: a.y + a.h - y };
  infoPanel(ui, r, st.time);
  const i = st.superPick;
  const d = SUPERS[i]!;
  const lv = s.superLv[i]!;
  const { z, x, w, top, ax, ay, k } = panel(r);
  unitArt(ui, d.look, 4, ax, ay + 38 * k, k, 0, st.time);
  const small = r.h < 150;
  const lh = (small ? 16 : 21) * z;
  let ty = top;
  text(c, `${d.name}  LV.${lv}`, x, ty, (small ? 16 : 19) * z, W.yellow, { weight: 900, max: w });
  ty += lh + 1;
  text(c, `"${d.quote}"`, x, ty, 13 * z, W.cream, { weight: 500, max: w });
  ty += lh;
  text(c, `고유 스킬: ${d.skillName}`, x, ty, 13 * z, '#ff9a7a', { max: w });
  ty += lh;
  const m = levelMul(lv) * 1.5;
  text(c, `체력 ${Math.round(d.hp * m).toLocaleString()}   공격 ${Math.round(d.atk * m).toLocaleString()}   ${TYPE[d.type]}`, x, ty, 13 * z, '#ffffff', { max: w });
  const bh = small ? 34 : 40;
  const by = r.y + r.h - bh - 8;
  const on = s.superPick.includes(i);
  const bw = Math.min(150, (w - 6) / 2);
  ui.button({ x: r.x + r.w - bw * 2 - 16, y: by, w: bw, h: bh }, on ? '출전 해제' : s.superPick.length >= 3 ? '3명까지' : '출전', () => act.toggleSuper(i), { on, disabled: !on && s.superPick.length >= 3, size: 14 });
  upBtn(ui, { x: r.x + r.w - bw - 10, y: by, w: bw, h: bh }, { max: lv >= SUPER_MAX_LV, cost: superUpCost(lv), have: s.superFood, free: st.cheat, sf: true }, () => act.upgradeSuper(i));
}

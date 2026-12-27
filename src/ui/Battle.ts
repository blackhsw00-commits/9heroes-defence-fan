import { FIELD, SKILLS } from '../data/config';
import { HEROES, SUPERS } from '../data/heroes';
import type { Camera } from '../engine/Camera';
import type { Layout } from '../engine/Viewport';
import type { World } from '../engine/World';
import { E, INK, L, P, at } from '../entities/art';
import { Biho } from '../entities/Biho';
import { heroCard } from './cards';
import { box, text, type Rect } from './draw';
import type { UiContext } from './UiContext';
import { W, food, potionOrb, skillIcon, superFood, woodBoard } from './wood';

/** 지금 무엇을 어느 라인에 보낼지 */
export type Aim = { kind: 'hero' | 'skill' | 'super'; i: number } | null;

export interface HudState { speed: 1 | 2; muted: boolean; paused: boolean; aim: Aim; superTab: boolean; showKeys: boolean; superFood: number; time: number }
export interface HudActions {
  speed(): void; pause(): void; mute(): void; cheat(): void; aim(a: Aim): void; superTab(): void;
}

export function drawHud(ui: UiContext, l: Layout, w: World, cam: Camera, st: HudState, act: HudActions): void {
  const { c } = ui;
  const s = l.safe;
  // 상단 양쪽 기지 체력 바
  const hb = 7;
  const half = s.w / 2;
  c.fillStyle = INK;
  c.fillRect(0, s.y, l.w, hb + 2);
  const a = w.allyBase.hp / w.allyBase.maxHp;
  const e = w.enemyBase.hp / w.enemyBase.maxHp;
  c.fillStyle = w.allyBase.hitFlash > 0 ? '#ffffff' : '#35d3ee';
  c.fillRect(s.x, s.y + 1, (half - 2) * a, hb);
  c.fillStyle = w.enemyBase.hitFlash > 0 ? '#ffffff' : '#e8322c';
  c.fillRect(s.x + s.w - (half - 2) * e, s.y + 1, (half - 2) * e, hb);

  // 스테이지 명패
  const pw = 74;
  woodBoard(c, { x: s.x + half - pw / 2, y: s.y - 3, w: pw, h: 24 }, 5);
  text(c, w.stage.label.replace('-', ' - '), s.x + half, s.y + 10, 15, '#2a1408', { align: 'center', weight: 900 });
  text(c, `웨이브 ${Math.max(1, w.waveIndex + 1)}/${w.waveCount}`, s.x + half, s.y + 31, 11, '#ffffff', { align: 'center', weight: 800, outline: INK });

  // 왼쪽 위 버튼
  const b = 36;
  const by = s.y + 14;
  const bx = (i: number): Rect => ({ x: s.x + 7 + i * (b + 4), y: by, w: b, h: b });
  const icon = (i: number, on: boolean, fn: () => void, draw: () => void): void => {
    const r = bx(i);
    ui.region(r, fn);
    box(c, r, 7, on ? '#ffe04a' : '#f0a850', INK, 2.6);
    box(c, { x: r.x + 3, y: r.y + 3, w: r.w - 6, h: r.h - 6 }, 5, on ? '#fff08a' : '#f8bc6c');
    at(c, r.x + b / 2, r.y + b / 2, 0, draw);
  };
  icon(0, st.paused, act.pause, () => { box(c, { x: -8, y: -9, w: 6, h: 18 }, 2, W.cream, INK, 1.6); box(c, { x: 2, y: -9, w: 6, h: 18 }, 2, W.cream, INK, 1.6); });
  icon(1, st.speed === 2, act.speed, () => text(c, `${st.speed}x`, 0, 1, 15, W.cream, { align: 'center', weight: 900, outline: INK }));
  icon(2, false, act.mute, () => {
    P(c, 'M-11,-4 L-6,-4 L1,-10 L1,10 L-6,4 L-11,4 Z', W.cream, 1.8);
    c.lineWidth = 2.6;
    c.strokeStyle = st.muted ? '#e8322c' : W.cream;
    c.beginPath();
    if (st.muted) { c.moveTo(4, -5); c.lineTo(12, 5); c.moveTo(12, -5); c.lineTo(4, 5); } else { c.arc(1, 0, 6, -0.9, 0.9); c.moveTo(1 + 10 * Math.cos(0.9), -10 * Math.sin(0.9)); c.arc(1, 0, 10, -0.9, 0.9); }
    c.stroke();
  });
  icon(3, w.cheat, act.cheat, () => text(c, '치트', 0, 1, 12, W.cream, { align: 'center', weight: 900, outline: INK }));
  if (cam.scrollable(l)) minimap(ui, l, w, cam, { x: s.x + 7, y: by + b + 6, w: 4 * b + 12, h: 22 });

  // 오른쪽 위 스킬 구슬 3개
  const r = l.w < 420 ? 20 : 23;
  SKILLS.forEach((sk, i) => {
    const x = s.x + s.w - 10 - r - (2 - i) * (r * 2 + 6);
    const y = s.y + 16 + r;
    const open = w.load.skills[i];
    const sel = st.aim?.kind === 'skill' && st.aim.i === i;
    if (sel) E(c, x, y, r + 5, r + 5, '#fff06a', 2);
    c.globalAlpha = open ? 1 : 0.35;
    skillIcon(c, i, x, y, r);
    c.globalAlpha = 1;
    const cd = w.skillCd[i]!;
    if (cd > 0 || !open) {
      c.fillStyle = 'rgba(15,12,20,.72)';
      c.beginPath();
      c.moveTo(x, y);
      c.arc(x, y, r - 1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (open ? cd / sk.cooldown : 1));
      c.fill();
      if (open) text(c, String(Math.ceil(cd)), x, y + 1, r * 0.8, '#ffffff', { align: 'center', weight: 900, outline: INK });
    }
    if (st.showKeys && open) text(c, 'ZXC'[i]!, x, y + r + 8, 11, W.cream, { align: 'center', outline: INK });
    ui.region({ x: x - r - 3, y: y - r - 3, w: r * 2 + 6, h: r * 2 + 6 }, () => act.aim(sel ? null : { kind: 'skill', i }));
  });

  // 푸드 표시
  const fy = l.field.h - 13;
  const fx = s.x + s.w;
  food(c, fx - 78, fy, 10);
  text(c, String(w.food), fx - 63, fy + 1, 14, W.yellow, { weight: 900, outline: INK });
  superFood(c, fx - 142, fy - 1, 11);
  text(c, String(st.superFood), fx - 127, fy + 1, 14, W.yellow, { weight: 900, outline: INK });

  bar(ui, l, w, st, act);
  banner(ui, l, w);
}

function bar(ui: UiContext, l: Layout, w: World, st: HudState, act: HudActions): void {
  const { c } = ui;
  const b = l.bar;
  c.fillStyle = '#3a2416';
  c.fillRect(0, b.y, l.w, l.h - b.y);
  c.globalAlpha = 0.5;
  for (let i = 1; i < 5; i++) L(c, `M0,${b.y + (b.h * i) / 5} Q${l.w * 0.3},${b.y + (b.h * i) / 5 + 5} ${l.w * 0.6},${b.y + (b.h * i) / 5} T${l.w},${b.y + (b.h * i) / 5}`, '#1e100a', 2);
  c.globalAlpha = 1;
  // 울퉁불퉁한 나무 테두리
  let d = `M-4,${b.y + 8}`;
  for (let i = 0; i <= 16; i++) d += ` L${(l.w * i) / 16},${b.y + (i % 3) * 0.9 - 1}`;
  P(c, `${d} L${l.w + 4},${b.y + 8} Z`, '#d9964a', 2.4);
  // 양 끝을 덮는 나뭇잎
  for (const [dx, dy, rot, k] of [[2, 10, -2.4, 1.1], [-8, 26, -2.9, 1.2], [-4, 46, 2.9, 1.1], [-16, 2, -1.9, 0.9]] as const) at(c, l.w + dx, b.y + dy, rot, () => { P(c, 'M0,-7 Q14,-15 30,0 Q14,13 0,7 Z', '#7fc82a', 2.2); L(c, 'M3,0 L24,0', '#3a7a14', 1.6); }, k);
  ui.block({ x: 0, y: b.y, w: l.w, h: l.h - b.y });

  const twoRow = l.cardRows === 2;
  const orb = twoRow ? Math.min(33, b.w * 0.083) : Math.min(50, b.h * 0.47);
  const ox = b.x + orb * 1.12 + 6;
  const oy = twoRow ? b.y + b.h * 0.36 : b.y + b.h * 0.5 - orb * 0.16;
  potionOrb(c, ox, oy, orb, w.potion, w.potionMax, st.time);

  const hasSuper = w.load.supers.length > 0;
  const left = ox + orb * 1.12 + 7;
  let area: Rect = { x: left, y: b.y + 11, w: b.x + b.w - left - 6, h: b.h - 16 };
  if (hasSuper) {
    const lab = st.superTab ? '히어로' : '슈퍼';
    if (twoRow) ui.button({ x: b.x + 5, y: b.y + b.h - 38, w: ox + orb * 1.12 - b.x - 5, h: 32 }, lab, act.superTab, { on: st.superTab, size: 13 });
    else { ui.button({ x: b.x + b.w - 58, y: b.y + 12, w: 52, h: b.h - 18 }, lab, act.superTab, { on: st.superTab, size: 13 }); area = { ...area, w: area.w - 58 }; }
  }

  if (st.superTab) {
    const n = 3;
    const cw = Math.min(area.w / n - 5, twoRow ? 200 : 150);
    for (let i = 0; i < n; i++) {
      const id = w.supersLeft[i];
      const r: Rect = { x: area.x + i * (cw + 5), y: area.y, w: cw, h: area.h };
      const sel = st.aim?.kind === 'super' && st.aim.i === i;
      if (id === undefined || id < 0) { emptySlot(ui, r); continue; }
      heroCard(c, sel ? { ...r, y: r.y - 6 } : r, { look: SUPERS[id]!.look, form: 4, lv: w.load.save.superLv[id]!, label: SUPERS[id]!.name, selected: sel, time: st.time });
      ui.region(r, () => act.aim(sel ? null : { kind: 'super', i }));
    }
    return;
  }

  const cols = twoRow ? 5 : 10;
  const rows = twoRow ? 2 : 1;
  const gap = area.w < 420 ? 3 : 5;
  const cw = Math.min((area.w - gap * (cols - 1)) / cols, (area.h / rows) * 1.05);
  const ch = (area.h - gap * (rows - 1)) / rows;
  const x0 = area.x + (area.w - cw * cols - gap * (cols - 1)) / 2;
  HEROES.forEach((h, i) => {
    const r: Rect = { x: x0 + (i % cols) * (cw + gap), y: area.y + Math.floor(i / cols) * (ch + gap), w: cw, h: ch };
    if (!w.load.heroes[i]) { emptySlot(ui, r); return; }
    const sel = st.aim?.kind === 'hero' && st.aim.i === i;
    heroCard(c, sel ? { ...r, y: r.y - 5 } : r, {
      look: h.look, form: 0, lv: w.load.save.heroLv[i]!, cost: h.cost, gray: w.potion < w.heroCost(i), cd: w.cooldowns[i]! / h.cooldown,
      selected: sel, gold: h.id === 'biho', time: st.time, key: st.showKeys ? String((i + 1) % 10) : undefined,
      warn: h.cost > w.potionMax && !w.cheat ? '용량 부족' : undefined,
    });
    ui.region(r, () => act.aim(sel ? null : { kind: 'hero', i }));
  });
}

function emptySlot(ui: UiContext, r: Rect): void {
  const { c } = ui;
  box(c, r, 4, '#1a120f', INK, 2.4);
  box(c, { x: r.x + 3, y: r.y + 3, w: r.w - 6, h: r.h - 6 }, 3, '#33241c', '#0f0a08', 1.6);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const q = Math.min(r.w, r.h) * 0.24;
  c.strokeStyle = '#1c120d';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(cx - q, cy - q);
  c.lineTo(cx + q, cy + q);
  c.moveTo(cx + q, cy - q);
  c.lineTo(cx - q, cy + q);
  c.stroke();
}

/** 4라인이 모두 보이는 미니맵 */
function minimap(ui: UiContext, l: Layout, w: World, cam: Camera, r: Rect): void {
  const { c } = ui;
  const k = r.w / FIELD.width;
  box(c, r, 4, 'rgba(20,18,26,.6)', undefined, 0);
  c.fillStyle = 'rgba(255,255,255,.16)';
  c.fillRect(r.x + Math.max(0, cam.x) * k, r.y, Math.min(r.w, cam.visible(l) * k), r.h);
  for (const u of w.units) {
    if (u.fixed) continue;
    const z = u.boss || u.form === 4 ? 5 : u instanceof Biho ? 4 : 2.6;
    c.fillStyle = u instanceof Biho ? '#ffd23e' : u.team === 'ally' ? '#4fe3ff' : '#ff4a3f';
    c.fillRect(r.x + u.x * k - z / 2, r.y + (r.h * (u.lane + 0.5)) / 4 - z / 2, z, z);
  }
  ui.region({ x: r.x, y: r.y, w: r.w, h: r.h + 6 }, (px) => cam.jumpTo((px - r.x) / k, l));
}

function banner(ui: UiContext, l: Layout, w: World): void {
  const b = w.banner;
  if (!b && w.time > 2.2) return;
  const { c } = ui;
  const y = l.safe.y + Math.max(96, l.field.h * 0.36);
  const label = b ? b.text : `스테이지 ${w.stage.label}`;
  const size = Math.min(26, l.w * 0.06);
  c.globalAlpha = Math.min(1, (b ? b.t : 2.2 - w.time) * 3);
  const pw = Math.max(180, Math.min(l.w - 30, label.length * size + 70));
  woodBoard(c, { x: l.w / 2 - pw / 2, y: y - size, w: pw, h: size * 2 }, 8, b?.boss ? '#a8342c' : W.wood);
  text(c, label, l.w / 2, y + 1, size, b?.boss ? '#ffe0d0' : W.cream, { align: 'center', weight: 900, outline: INK, max: pw - 20 });
  if (b?.boss) text(c, '보스 출현!', l.w / 2, y - size - 10, 14, W.yellow, { align: 'center', weight: 900, outline: INK });
  c.globalAlpha = 1;
}

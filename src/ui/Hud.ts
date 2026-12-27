import { CONFIG } from '../data/config';
import type { Camera } from '../engine/Camera';
import type { Layout } from '../engine/Viewport';
import type { World } from '../engine/World';
import type { Base } from '../entities/Base';
import { C, bar, box, rr, text, type Ctx, type Rect } from './draw';
import type { UiContext } from './UiContext';

export interface HudState { speed: 1 | 2; muted: boolean; paused: boolean }
export interface HudActions {
  toggleSpeed(): void;
  togglePause(): void;
  toggleMute(): void;
  toggleCheat(): void;
}

const GAP = 6;

export function drawHud(ui: UiContext, l: Layout, w: World, cam: Camera, st: HudState, act: HudActions): void {
  const { c } = ui;
  const { hud } = l;
  c.fillStyle = C.bg;
  c.fillRect(0, 0, l.w, hud.y + hud.h);
  ui.block({ x: 0, y: 0, w: l.w, h: hud.y + hud.h });

  const pad = l.portrait ? 8 : 10;
  const x = hud.x + pad;
  const iw = hud.w - pad * 2;

  if (l.portrait) {
    const b = 40;
    const bw = b * 4 + GAP * 3;
    buttons(ui, x + iw - bw, hud.y + 5, b, w, st, act);
    stageLabel(c, w, { x, y: hud.y + 5, w: iw - bw - 8, h: b }, 'left');
    const hw = (iw - 10) / 2;
    baseBar(c, w.allyBase, { x, y: hud.y + 51, w: hw, h: 24 });
    baseBar(c, w.enemyBase, { x: x + hw + 10, y: hud.y + 51, w: hw, h: 24 });
    costGauge(c, w, { x, y: hud.y + 84, w: iw, h: 22 });
  } else {
    const costH = Math.round(hud.h * 0.3);
    const rowH = hud.h - costH - 14;
    const b = Math.max(36, Math.min(44, rowH));
    const bw = b * 4 + GAP * 3;
    const rowY = hud.y + 4;
    const bx = x + iw - bw;
    const left = bx - 12 - x;
    const labelW = Math.min(190, left * 0.28);
    const hw = (left - labelW - 16) / 2;
    const hh = Math.min(28, rowH - 8);
    const hy = rowY + (rowH - hh) / 2;
    baseBar(c, w.allyBase, { x, y: hy, w: hw, h: hh });
    stageLabel(c, w, { x: x + hw + 8, y: rowY, w: labelW, h: rowH }, 'center');
    baseBar(c, w.enemyBase, { x: x + hw + labelW + 16, y: hy, w: hw, h: hh });
    buttons(ui, bx, rowY + (rowH - b) / 2, b, w, st, act);
    costGauge(c, w, { x, y: hud.y + hud.h - costH - 4, w: iw, h: costH });
  }

  if (cam.scrollable(l)) minimap(ui, l, w, cam);
}

function stageLabel(c: Ctx, w: World, r: Rect, align: 'left' | 'center'): void {
  const x = align === 'left' ? r.x : r.x + r.w / 2;
  const wave = Math.max(0, w.waveIndex) + 1;
  text(c, `스테이지 ${w.stageIndex + 1}  ${w.stage.name}`, x, r.y + r.h * 0.3, 13, C.text, { align, max: r.w });
  text(c, `웨이브 ${wave}/${w.waveCount}${w.cheat ? '  · 치트 ON' : ''}`, x, r.y + r.h * 0.72, 12, w.cheat ? '#ff9ad5' : C.gold, { align, max: r.w });
}

function baseBar(c: Ctx, b: Base, r: Rect): void {
  const ally = b.team === 'ally';
  bar(c, r, b.hp / b.maxHp, b.hitFlash > 0 ? '#ffffff' : ally ? C.ally : C.enemy);
  const size = Math.min(12, r.h * 0.56);
  const mid = r.y + r.h / 2 + 0.5;
  text(c, ally ? '아군 성' : '적군 성', r.x + 9, mid, size, C.text, { outline: 'rgba(8,10,22,.8)' });
  text(c, String(Math.ceil(b.hp)), r.x + r.w - 9, mid, size, C.text, { align: 'right', outline: 'rgba(8,10,22,.8)' });
}

function costGauge(c: Ctx, w: World, r: Rect): void {
  const max = CONFIG.cost.max;
  const nw = Math.max(58, r.h * 2.6);
  const full = w.cost >= max;
  text(c, `${Math.floor(w.cost + 1e-6)}`, r.x + nw * 0.5, r.y + r.h / 2 + 1, r.h * 1.02, full ? C.gold : C.energy, { align: 'right', weight: 900 });
  text(c, `/${max}`, r.x + nw * 0.53, r.y + r.h / 2 + 2, r.h * 0.6, C.dim);
  const gx = r.x + nw;
  const cw = (r.w - nw) / max;
  for (let i = 0; i < max; i++) {
    const cell: Rect = { x: gx + i * cw + 1.5, y: r.y + 2, w: cw - 3, h: r.h - 4 };
    const k = Math.min(1, Math.max(0, w.cost - i));
    box(c, cell, 4, '#0b0e1e');
    if (k > 0) {
      c.save();
      rr(c, cell, 4);
      c.clip();
      c.globalAlpha = k >= 1 ? 1 : 0.55;
      c.fillStyle = full ? C.gold : C.energy;
      c.fillRect(cell.x, cell.y, cell.w * k, cell.h);
      c.globalAlpha = 0.3;
      c.fillStyle = '#ffffff';
      c.fillRect(cell.x, cell.y, cell.w * k, cell.h * 0.35);
      c.restore();
    }
    rr(c, cell, 4);
    c.strokeStyle = i === max - 1 ? C.gold : 'rgba(255,255,255,.2)';
    c.lineWidth = 1;
    c.stroke();
  }
}

function buttons(ui: UiContext, x: number, y: number, b: number, w: World, st: HudState, act: HudActions): void {
  const { c } = ui;
  const at = (i: number): Rect => ({ x: x + i * (b + GAP), y, w: b, h: b });
  const icon = (i: number, draw: () => void): void => {
    c.save();
    c.translate(x + i * (b + GAP) + b / 2, y + b / 2);
    c.scale(b / 40, b / 40);
    c.fillStyle = c.strokeStyle = C.text;
    c.lineWidth = 2.4;
    c.lineCap = 'round';
    draw();
    c.restore();
  };

  ui.button(at(0), `${st.speed}x`, act.toggleSpeed, { active: st.speed === 2, size: 16 });
  ui.button(at(1), '', act.togglePause, { active: st.paused });
  icon(1, () => {
    if (st.paused) {
      c.beginPath(); c.moveTo(-5, -8); c.lineTo(8, 0); c.lineTo(-5, 8); c.fill();
    } else {
      c.fillRect(-7, -8, 5, 16); c.fillRect(2, -8, 5, 16);
    }
  });
  ui.button(at(2), '', act.toggleMute);
  icon(2, () => {
    c.beginPath(); c.moveTo(-10, -4); c.lineTo(-5, -4); c.lineTo(1, -9); c.lineTo(1, 9); c.lineTo(-5, 4); c.lineTo(-10, 4); c.fill();
    c.beginPath();
    if (st.muted) {
      c.strokeStyle = C.enemy; c.moveTo(5, -4); c.lineTo(12, 4); c.moveTo(12, -4); c.lineTo(5, 4);
    } else {
      c.arc(2, 0, 6, -0.9, 0.9); c.moveTo(2 + 10 * Math.cos(0.9), -10 * Math.sin(0.9)); c.arc(2, 0, 10, -0.9, 0.9);
    }
    c.stroke();
  });
  ui.button(at(3), '치트', act.toggleCheat, { active: w.cheat, size: 13 });
}

/** 전장이 화면보다 넓을 때 전체 상황을 보여주는 미니맵. 누르면 해당 위치로 이동 */
function minimap(ui: UiContext, l: Layout, w: World, cam: Camera): void {
  const { c } = ui;
  const W = CONFIG.world.width;
  const r: Rect = { x: l.safe.x + 10, y: l.field.y + 7, w: l.safe.w - 20, h: 12 };
  const k = r.w / W;
  box(c, r, 6, 'rgba(11,14,30,.6)', 'rgba(255,255,255,.2)', 1);
  box(c, { x: r.x + cam.x * k, y: r.y, w: cam.visible(l) * k, h: r.h }, 6, 'rgba(255,255,255,.2)', 'rgba(255,255,255,.75)', 1.2);
  for (const u of w.units) {
    const big = u.def.size > 1.15 ? 3.4 : 2.3;
    c.fillStyle = u.def.id === 'biho' ? C.gold : u.team === 'ally' ? '#79b8ff' : '#ff6a5c';
    c.beginPath();
    c.arc(r.x + u.x * k, r.y + r.h / 2, big, 0, Math.PI * 2);
    c.fill();
  }
  ui.region({ x: r.x, y: r.y - 6, w: r.w, h: r.h + 14 }, (px) => cam.jumpTo((px - r.x) / k, l));
}

export function drawBanner(c: Ctx, l: Layout, w: World): void {
  const b = w.banner;
  if (!b) return;
  const y = l.field.y + l.field.h * 0.3;
  const size = Math.min(34, l.w * 0.07);
  c.globalAlpha = Math.min(1, b.t * 2.5);
  const h = size * (b.sub ? 2.3 : 1.6);
  c.fillStyle = b.boss ? 'rgba(120,14,24,.72)' : 'rgba(11,14,30,.55)';
  c.fillRect(0, y - h / 2, l.w, h);
  text(c, b.text, l.w / 2, y - (b.sub ? size * 0.38 : 0), size, b.boss ? '#ffd0c4' : C.text, { align: 'center', weight: 900 });
  if (b.sub) text(c, b.sub, l.w / 2, y + size * 0.58, size * 0.52, C.gold, { align: 'center' });
  c.globalAlpha = 1;
}

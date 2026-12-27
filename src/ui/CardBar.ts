import { HEROES } from '../data/heroes';
import type { HeroDef } from '../data/types';
import type { Layout } from '../engine/Viewport';
import type { World } from '../engine/World';
import { drawLook } from '../entities/sprites';
import { TAU } from '../utils/math';
import { C, roleIcon, rr, text, type Rect } from './draw';
import type { UiContext } from './UiContext';

const portraits = new Map<string, { key: string; img: HTMLCanvasElement }>();

/** 카드 초상. 실제 유닛 그리기 함수를 축소해 한 번만 그려 두고, 크기나 DPR 이 바뀔 때만 다시 그림 */
function portrait(h: HeroDef, w: number, artH: number, dpr: number): HTMLCanvasElement {
  const key = `${w}x${artH}@${dpr}`;
  const hit = portraits.get(h.id);
  if (hit?.key === key) return hit.img;
  const img = hit?.img ?? document.createElement('canvas');
  img.width = Math.ceil(w * dpr);
  img.height = Math.ceil(artH * dpr);
  const c = img.getContext('2d')!;
  const biho = h.look === 'biho';
  const span = biho ? 112 : h.look === 'dragoon' ? 90 : h.look === 'archangel' ? 82 : 74;
  const s = Math.min(artH, w * 1.05) / span;
  c.scale(dpr, dpr);
  c.translate(w / 2 + (biho ? 4 : h.look === 'dragoon' ? 3 : 0) * s, artH - 1);
  c.scale(s, s);
  drawLook(c, h.look, { t: 0, moving: false, atk: 0, phase: 'ground' });
  portraits.set(h.id, { key, img });
  return img;
}

export function cardRects(l: Layout): Rect[] {
  const { cards, cardRows } = l;
  const cols = HEROES.length / cardRows;
  const gap = cards.w < 500 ? 5 : 7;
  const pad = 6;
  const maxW = 128;
  const cw = Math.min(maxW, (cards.w - pad * 2 - gap * (cols - 1)) / cols);
  const ch = (cards.h - pad * 2 - gap * (cardRows - 1)) / cardRows;
  const x0 = cards.x + (cards.w - cw * cols - gap * (cols - 1)) / 2;
  return HEROES.map((_, i) => ({
    x: x0 + (i % cols) * (cw + gap),
    y: cards.y + pad + Math.floor(i / cols) * (ch + gap),
    w: cw,
    h: ch,
  }));
}

export function drawCards(ui: UiContext, l: Layout, w: World, time: number, showKeys: boolean, onSummon: (i: number) => void): void {
  const { c } = ui;
  const panel: Rect = { x: 0, y: l.cards.y, w: l.w, h: l.h - l.cards.y };
  c.fillStyle = C.bg;
  c.fillRect(panel.x, panel.y, panel.w, panel.h);
  ui.block(panel);
  cardRects(l).forEach((r, i) => {
    card(ui, r, HEROES[i]!, w, i, time, showKeys);
    ui.region(r, () => onSummon(i));
  });
}

function card(ui: UiContext, r: Rect, h: HeroDef, w: World, i: number, time: number, showKeys: boolean): void {
  const { c } = ui;
  const biho = h.id === 'biho';
  const cd = w.cooldowns[i]!;
  const affordable = w.cost >= h.cost;
  const ready = affordable && cd <= 0;
  const nameSize = Math.max(11, Math.min(15, r.w * 0.16, r.h * 0.17));
  const nameH = nameSize + 7;

  c.save();
  rr(c, r, 8);
  c.clip();
  const g = c.createLinearGradient(0, r.y, 0, r.y + r.h);
  if (biho) {
    g.addColorStop(0, '#6b3a05');
    g.addColorStop(1, '#2b1503');
  } else {
    g.addColorStop(0, ui.hover(r) && ready ? '#3a4684' : '#2c3566');
    g.addColorStop(1, '#171c38');
  }
  c.fillStyle = g;
  c.fillRect(r.x, r.y, r.w, r.h);
  c.globalAlpha = 0.28;
  c.fillStyle = h.color;
  c.beginPath();
  c.arc(r.x + r.w / 2, r.y + (r.h - nameH) * 0.62, Math.min(r.w, r.h) * 0.42, 0, TAU);
  c.fill();
  c.globalAlpha = 1;

  c.drawImage(portrait(h, r.w, r.h - nameH - 2, c.getTransform().a), r.x, r.y, r.w, r.h - nameH - 2);

  c.fillStyle = 'rgba(8,10,22,.72)';
  c.fillRect(r.x, r.y + r.h - nameH, r.w, nameH);

  if (!affordable) {
    c.fillStyle = 'rgba(13,16,32,.58)';
    c.fillRect(r.x, r.y, r.w, r.h);
  }
  if (cd > 0) {
    c.fillStyle = 'rgba(5,7,16,.72)';
    c.fillRect(r.x, r.y, r.w, r.h * (cd / h.cooldown));
    text(c, cd >= 1 ? String(Math.ceil(cd)) : cd.toFixed(1), r.x + r.w / 2, r.y + r.h * 0.44, Math.min(26, r.h * 0.34), '#ffffff', { align: 'center', weight: 900, outline: '#0b0e1e' });
  }
  c.restore();

  text(c, h.name, r.x + r.w / 2, r.y + r.h - nameH / 2 + 0.5, nameSize, biho ? '#ffd76a' : affordable ? C.text : C.dim, { align: 'center', max: r.w - 6 });

  // 코스트 배지
  const br = Math.max(9, Math.min(15, r.w * 0.15));
  c.fillStyle = biho ? C.gold : affordable ? '#2f7fd8' : '#4a5378';
  c.beginPath();
  c.arc(r.x + br + 3, r.y + br + 3, br, 0, TAU);
  c.fill();
  c.strokeStyle = '#0b0e1e';
  c.lineWidth = 1.5;
  c.stroke();
  text(c, String(h.cost), r.x + br + 3, r.y + br + 3.5, br * 1.25, biho ? '#2a1500' : '#ffffff', { align: 'center', weight: 900 });
  roleIcon(c, h.role, r.x + r.w - br * 0.9 - 3, r.y + br * 0.9 + 3, br * 0.9);
  if (showKeys && r.h > 88) {
    text(c, i === 9 ? '0' : String(i + 1), r.x + r.w - 9, r.y + r.h - nameH - 9, 11, C.dim, { align: 'center', outline: '#0b0e1e' });
  }

  rr(c, r, 8);
  if (biho) {
    const pulse = ready ? 0.5 + Math.sin(time * 5) * 0.5 : 0;
    if (pulse > 0) {
      c.strokeStyle = `rgba(255,197,61,${0.25 + pulse * 0.35})`;
      c.lineWidth = 8;
      c.stroke();
    }
    const gold = c.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h);
    gold.addColorStop(0, '#fff3b0');
    gold.addColorStop(0.5, '#ffb114');
    gold.addColorStop(1, '#fff3b0');
    c.strokeStyle = gold;
    c.lineWidth = 3;
  } else {
    c.strokeStyle = ready ? h.color : '#39426f';
    c.lineWidth = ready ? 2 : 1.2;
  }
  c.stroke();
}

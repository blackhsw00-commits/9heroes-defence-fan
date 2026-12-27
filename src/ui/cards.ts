import { formOf } from '../data/config';
import type { Look } from '../data/types';
import { INK, type Ctx } from '../entities/art';
import { CELL, sprite } from '../entities/sprites';
import { rr, text, type Rect } from './draw';
import { W } from './wood';

/** 변신 단계별 카드 배경: 파랑 → 초록 → 보라 → 금 (원작 카드 색 순서) */
export const FORM_BG = [['#3f86d8', '#1f4f9a'], ['#8fd04a', '#4a8a24'], ['#c08af0', '#6f3fae'], ['#ffd84a', '#d08a14'], ['#6a4fd0', '#2a1a6a']] as const;

/** 얼굴이 카드 중앙에 오도록 하는 초상 위치: [x, y(머리 높이), 배율] */
const FACE: Partial<Record<Look, readonly [number, number, number]>> = {
  cat: [1, -40, 1.25], rooster: [8, -42, 1.05], fox: [6, -40, 1.05], boar: [8, -36, 0.95], goose: [8, -50, 1.05], raccoon: [2, -42, 1.1], bear: [3, -58, 0.95], frog: [0, -34, 0.88], dragon: [10, -54, 0.95], biho: [12, -44, 0.8],
};

export interface CardOpts {
  look: Look; form: number; lv: number; cost?: number; label?: string; gray?: boolean; cd?: number;
  selected?: boolean; gold?: boolean; time: number; key?: string; warn?: string; locked?: boolean;
}

export function portrait(c: Ctx, r: Rect, look: Look, form: number): void {
  const [fx, fy, z] = FACE[look] ?? [0, -40, 1];
  const s = (Math.min(r.w, r.h) / 58) * z;
  const sp = sprite(look, { c: 0, moving: false, atk: 0, f: form, phase: look === 'biho' ? 'ground' : undefined }, true);
  c.save();
  c.beginPath();
  c.rect(r.x, r.y, r.w, r.h);
  c.clip();
  c.translate(r.x + r.w / 2 - fx * s, r.y + r.h * 0.52 - fy * s);
  c.scale(s, s);
  c.drawImage(sp.img, -CELL.ox, -CELL.oy, CELL.w, CELL.h);
  c.restore();
}

export function heroCard(c: Ctx, r: Rect, o: CardOpts): void {
  const form = o.form === 4 ? 4 : formOf(o.lv);
  const bg = o.gray || o.locked ? (['#8a8a90', '#4a4a52'] as const) : FORM_BG[form]!;
  c.save();
  rr(c, r, 5);
  c.clip();
  const g = c.createLinearGradient(0, r.y, 0, r.y + r.h);
  g.addColorStop(0, bg[0]);
  g.addColorStop(1, bg[1]);
  c.fillStyle = g;
  c.fillRect(r.x, r.y, r.w, r.h);
  portrait(c, r, o.look, form);
  if (o.gray || o.locked) {
    c.fillStyle = 'rgba(60,58,66,.55)';
    c.fillRect(r.x, r.y, r.w, r.h);
  }
  if (o.cd) {
    c.fillStyle = 'rgba(12,8,14,.68)';
    c.fillRect(r.x, r.y, r.w, r.h * o.cd);
  }
  const fs = Math.max(10, Math.min(14, r.w * 0.2));
  c.fillStyle = 'rgba(20,12,10,.72)';
  if (o.cost !== undefined) c.fillRect(r.x, r.y, r.w, fs + 5);
  c.fillRect(r.x, r.y + r.h - fs - 4, r.w, fs + 4);
  c.restore();
  if (o.cost !== undefined) {
    c.fillStyle = '#4fe3ff';
    c.beginPath();
    c.arc(r.x + 8, r.y + fs / 2 + 3, 3.4, 0, Math.PI * 2);
    c.fill();
    text(c, String(o.cost), r.x + r.w - 5, r.y + fs / 2 + 3.5, fs, o.gold ? W.yellow : '#ffffff', { align: 'right', weight: 900 });
  }
  const by = r.y + r.h - fs / 2 - 1.5;
  if (o.warn) text(c, o.warn, r.x + r.w / 2, by, fs * 0.86, '#ff9a8a', { align: 'center', weight: 800, max: r.w - 4 });
  else if (o.label && r.w > 90) { text(c, o.label, r.x + 6, by, fs, '#ffffff', { weight: 800, max: r.w - 50 }); text(c, `LV.${o.lv}`, r.x + r.w - 5, by, fs * 0.9, W.yellow, { align: 'right', weight: 900 }); }
  else text(c, `LV.${o.lv}`, r.x + r.w - 4, by, fs * 0.88, W.yellow, { align: 'right', weight: 900 });
  if (o.key && !o.warn && r.w > 44) text(c, o.key, r.x + 5, by, fs * 0.88, '#ffffff', { weight: 800 });

  rr(c, r, 5);
  c.strokeStyle = INK;
  c.lineWidth = o.gold ? 5.5 : 3;
  c.stroke();
  if (o.gold) {
    // 비호 전용 금테
    const p = 0.5 + Math.sin(o.time * 4) * 0.5;
    c.strokeStyle = `rgb(255,${190 + p * 50},${60 + p * 90})`;
    c.lineWidth = 3;
    c.stroke();
  }
  if (o.selected) {
    c.strokeStyle = '#fff36a';
    c.lineWidth = 3.4;
    c.setLineDash([6, 4]);
    c.lineDashOffset = -o.time * 24;
    c.stroke();
    c.setLineDash([]);
  }
}

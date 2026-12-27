import { STAGES } from '../data/waves';
import type { Layout } from '../engine/Viewport';
import type { World } from '../engine/World';
import { drawLook } from '../entities/sprites';
import { C, box, text, type Rect } from './draw';
import type { UiContext } from './UiContext';

function panel(ui: UiContext, l: Layout, w: number, h: number): Rect {
  const { c } = ui;
  c.fillStyle = 'rgba(8,10,22,.66)';
  c.fillRect(0, 0, l.w, l.h);
  ui.block({ x: 0, y: 0, w: l.w, h: l.h });
  const pw = Math.min(w, l.safe.w - 20);
  const ph = Math.min(h, l.safe.h - 12);
  const r: Rect = { x: l.safe.x + (l.safe.w - pw) / 2, y: l.safe.y + (l.safe.h - ph) / 2, w: pw, h: ph };
  box(c, r, 16, C.panel, C.line, 2);
  return r;
}

function clock(sec: number): string {
  return `${Math.floor(sec / 60)}분 ${Math.floor(sec % 60)}초`;
}

export function drawTitle(ui: UiContext, l: Layout, time: number, o: {
  unlocked: number; selected: number; touch: boolean;
  onSelect: (i: number) => void; onStart: () => void;
}): void {
  const { c } = ui;
  const r = panel(ui, l, 520, 400);
  const cx = r.x + r.w / 2;
  const k = Math.min(1, r.h / 400);
  const pad = 18;

  c.save();
  c.translate(cx - 4, r.y + 112 * k);
  c.scale(1.02 * k, 1.02 * k);
  drawLook(c, 'biho', { t: time, moving: false, atk: 0, phase: 'ground' });
  c.restore();
  text(c, '9히어로즈 디펜스', cx, r.y + 142 * k, 28 * k, C.text, { align: 'center', weight: 900 });
  text(c, '팬게임 · 10코스트 신규 영웅 비호', cx, r.y + 170 * k, 14 * k, C.gold, { align: 'center' });

  const gap = 8;
  const bw = (r.w - pad * 2 - gap * (STAGES.length - 1)) / STAGES.length;
  const by = r.y + 192 * k;
  const bh = 50 * k;
  STAGES.forEach((_, i) => {
    const locked = i > o.unlocked;
    ui.button({ x: r.x + pad + i * (bw + gap), y: by, w: bw, h: bh }, locked ? '잠김' : `${i + 1}`, () => o.onSelect(i), {
      active: i === o.selected, disabled: locked, size: locked ? 12 : 20 * k,
    });
  });
  text(c, `스테이지 ${o.selected + 1}: ${STAGES[o.selected]!.name}`, cx, by + bh + 18 * k, 14 * k, C.text, { align: 'center' });

  const sh = 54 * k;
  const sy = by + bh + 36 * k;
  ui.button({ x: r.x + pad, y: sy, w: r.w - pad * 2, h: sh }, '전투 시작', o.onStart, { primary: true, size: 20 * k });
  const help = o.touch
    ? ['카드를 누르면 영웅이 출전합니다', '전장을 좌우로 끌어 둘러볼 수 있습니다']
    : ['카드 클릭 또는 숫자키 1~9, 0으로 영웅 소환', 'Space 일시정지 · M 소리'];
  help.forEach((s, i) => text(c, s, cx, sy + sh + (18 + i * 19) * k, 12.5 * k, C.dim, { align: 'center', weight: 500, max: r.w - 24 }));
}

export function drawPause(ui: UiContext, l: Layout, o: { onResume: () => void; onRestart: () => void; onMenu: () => void }): void {
  const r = panel(ui, l, 320, 262);
  text(ui.c, '일시정지', r.x + r.w / 2, r.y + 36, 24, C.text, { align: 'center', weight: 900 });
  const b = (i: number): Rect => ({ x: r.x + 24, y: r.y + 66 + i * 60, w: r.w - 48, h: 50 });
  ui.button(b(0), '계속하기', o.onResume, { primary: true, size: 17 });
  ui.button(b(1), '다시 시작', o.onRestart, { size: 16 });
  ui.button(b(2), '스테이지 선택', o.onMenu, { size: 16 });
}

export function drawResult(ui: UiContext, l: Layout, w: World, o: { onRestart: () => void; onNext: () => void; onMenu: () => void }): void {
  const { c } = ui;
  const win = w.outcome === 'win';
  const last = w.stageIndex === STAGES.length - 1;
  const r = panel(ui, l, 380, 290);
  const cx = r.x + r.w / 2;
  text(c, win ? '승리!' : '패배', cx, r.y + 46, 38, win ? C.gold : C.enemy, { align: 'center', weight: 900 });
  text(c, win ? (last ? '모든 스테이지를 정복했습니다' : '적군 성을 파괴했습니다') : '아군 성이 무너졌습니다', cx, r.y + 84, 15, C.text, { align: 'center' });
  text(c, `전투 시간 ${clock(w.time)} · 처치 ${w.kills}`, cx, r.y + 110, 13, C.dim, { align: 'center', weight: 500 });
  const full: Rect = { x: r.x + 24, y: r.y + 140, w: r.w - 48, h: 54 };
  const half = (r.w - 58) / 2;
  const a: Rect = { x: r.x + 24, y: r.y + 206, w: half, h: 50 };
  const b: Rect = { x: r.x + 34 + half, y: r.y + 206, w: half, h: 50 };
  if (win && !last) {
    ui.button(full, '다음 스테이지', o.onNext, { primary: true, size: 18 });
    ui.button(a, '다시 하기', o.onRestart);
    ui.button(b, '스테이지 선택', o.onMenu);
  } else {
    ui.button(full, win ? '다시 하기' : '즉시 재시작', o.onRestart, { primary: true, size: 18 });
    ui.button({ ...a, w: r.w - 48 }, '스테이지 선택', o.onMenu);
  }
}

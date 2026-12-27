import { HERO_UNLOCK, SKILLS } from '../data/config';
import { HEROES } from '../data/heroes';
import type { ZombieLook } from '../data/types';
import { STAGE_COUNT } from '../data/waves';
import { drawScenery } from '../engine/scenery';
import type { Layout } from '../engine/Viewport';
import type { World } from '../engine/World';
import { E, INK } from '../entities/art';
import { CELL, sprite } from '../entities/sprites';
import { portrait, FORM_BG } from './cards';
import { box, text, type Ctx, type Rect } from './draw';
import type { UiContext } from './UiContext';
import { W, crown, food, superFood, woodBoard } from './wood';

function put(c: Ctx, look: Parameters<typeof sprite>[0], x: number, y: number, s: number, t: number, f: number, flip = false): void {
  const sp = sprite(look, { c: (t * 0.55 + x * 0.013) % 1, moving: false, atk: 0, f, phase: look === 'biho' ? 'ground' : undefined }, true);
  c.save();
  c.translate(x, y);
  c.scale(flip ? -s : s, s);
  c.drawImage(sp.img, -CELL.ox, -CELL.oy, CELL.w, CELL.h);
  c.restore();
}

export function drawTitle(ui: UiContext, l: Layout, time: number, o: { started: boolean; muted: boolean; onStart: () => void; onMute: () => void; onReset: () => void; confirmReset: boolean }): void {
  const { c } = ui;
  const cx = l.w / 2;
  const u = Math.min(l.w / 430, l.h / 400);
  const hor = l.h * (l.portrait ? 0.5 : 0.5);
  c.save();
  c.translate(0, hor);
  const bs = Math.max(0.9, u);
  c.scale(bs, bs);
  drawScenery(c, 'title', 0, l.w / bs, -hor / bs, (l.h - hor) / bs);
  c.restore();
  E(c, cx, l.h * 0.23, 190 * u, 105 * u, 'rgba(255,255,255,.85)', 0);
  ui.block({ x: 0, y: 0, w: l.w, h: l.h });

  // 등장인물 단체 사진
  const base = l.h * (l.portrait ? 0.7 : 0.76);
  const zs: ZombieLook[] = ['walker', 'doctor', 'chef', 'afro'];
  zs.forEach((z, i) => put(c, z, l.portrait ? cx + (i - 1.5) * 62 * u : cx + l.w * 0.5 * (0.62 + i * 0.12), base - (l.portrait ? 118 : 40) * u + (i % 2) * 14 * u, u * (l.portrait ? 0.8 : 1.05), time, 0, true));
  const row: readonly (readonly [number, number, number])[] = [[8, -128, -34], [7, -128, 22], [6, 92, -14], [3, -74, 4], [5, -34, 14], [4, 46, 18], [1, 8, 20], [2, -92, 44], [0, -12, 48]];
  for (const [i, dx, dy] of row) put(c, HEROES[i]!.look, cx + dx * u, base + dy * u, u * 1.05, time, Math.min(2, i % 3));
  put(c, 'biho', cx + 68 * u, base + 62 * u, u * 1.25, time, 0);

  text(c, '9히어로즈', cx, l.h * 0.135, 54 * u, W.yellow, { align: 'center', weight: 900, outline: INK });
  text(c, '디펜스', cx, l.h * 0.135 + 50 * u, 46 * u, '#ffab2e', { align: 'center', weight: 900, outline: INK });
  const ph = 26 * u;
  woodBoard(c, { x: cx - 105 * u, y: l.h * 0.135 + 78 * u, w: 210 * u, h: ph }, 5);
  text(c, '좀비의 습격 · 비호 참전!', cx, l.h * 0.135 + 78 * u + ph / 2 + 1, 14 * u, W.cream, { align: 'center', weight: 900, outline: INK });

  const bw = Math.min(260, l.w * 0.6);
  const by = l.safe.y + l.safe.h - (l.portrait ? 116 : 62);
  ui.button({ x: cx - bw / 2, y: by, w: bw, h: 50 }, o.started ? '이어하기' : '모험 시작', o.onStart, { primary: true, size: 21 });
  const sy = l.portrait ? by + 58 : by + 12;
  const sx = l.portrait ? cx - 104 : l.safe.x + 10;
  ui.button({ x: sx, y: sy, w: 100, h: 34 }, o.muted ? '소리 켜기' : '소리 끄기', o.onMute, { size: 13 });
  if (o.started) ui.button({ x: l.portrait ? cx + 4 : l.safe.x + l.safe.w - 118, y: sy, w: 108, h: 34 }, o.confirmReset ? '정말 삭제?' : '기록 초기화', o.onReset, { size: 13, on: o.confirmReset });
  text(c, '비공식 팬게임', l.safe.x + l.safe.w - 8, l.safe.y + 12, 11, '#ffffff', { align: 'right', weight: 700, outline: INK });
}

const STORY = [
  '세계를 지배하려는 Dr.Z가 모든 인간을 좀비로 만들었다.',
  '마지막 희망은 Dr.Z에게 납치된 아기들뿐.',
  'Dr.K는 감염되지 않은 동물들의 숨은 힘을 깨운다.',
  '아홉 영웅이여, 좀비의 습격을 막아라!',
  '그리고 열 번째 영웅, 비호가 하늘에서 내려온다…',
];

export function drawStory(ui: UiContext, l: Layout, time: number, onNext: () => void): void {
  const { c } = ui;
  c.fillStyle = '#141a3a';
  c.fillRect(0, 0, l.w, l.h);
  const u = Math.min(l.w / 420, l.h / 400);
  const cx = l.w / 2;
  E(c, cx, l.h * 0.34, 130 * u, 110 * u, '#22306a', 0);
  HEROES.slice(0, 7).forEach((h, i) => put(c, h.look, cx + (i - 3) * 52 * u - 6 * u, l.h * 0.5 + (i % 2) * 8 * u, u * 0.95, time, 0));
  put(c, 'biho', cx, l.h * 0.3, u * 1.2, time, 0);
  const fs = Math.min(17, l.w * 0.035);
  STORY.forEach((s, i) => {
    c.globalAlpha = Math.max(0, Math.min(1, time * 1.4 - i * 0.7));
    text(c, s, cx, l.h * 0.62 + i * fs * 1.65, fs, '#ffffff', { align: 'center', weight: 700 });
  });
  c.globalAlpha = 1;
  ui.region({ x: 0, y: 0, w: l.w, h: l.h }, onNext);
  text(c, '화면을 눌러 계속', cx, l.safe.y + l.safe.h - 20, 13, W.yellow, { align: 'center' });
}

function board(ui: UiContext, l: Layout, w: number, h: number): Rect {
  const { c } = ui;
  c.fillStyle = 'rgba(12,8,14,.6)';
  c.fillRect(0, 0, l.w, l.h);
  ui.block({ x: 0, y: 0, w: l.w, h: l.h });
  const pw = Math.min(w, l.safe.w - 20);
  const ph = Math.min(h, l.safe.h - 12);
  const r: Rect = { x: l.safe.x + (l.safe.w - pw) / 2, y: l.safe.y + (l.safe.h - ph) / 2, w: pw, h: ph };
  // 칠판
  box(c, { x: r.x - 5, y: r.y - 5, w: r.w + 10, h: r.h + 10 }, 8, '#d6dde6', INK, 3);
  box(c, r, 5, '#2f3a36', INK, 2.4);
  return r;
}

export function drawPause(ui: UiContext, l: Layout, o: { onResume: () => void; onRestart: () => void; onMap: () => void }): void {
  const r = board(ui, l, 300, 250);
  text(ui.c, '일시정지', r.x + r.w / 2, r.y + 34, 24, W.yellow, { align: 'center', weight: 900, outline: INK });
  const b = (i: number): Rect => ({ x: r.x + 26, y: r.y + 62 + i * 58, w: r.w - 52, h: 48 });
  ui.button(b(0), '계속하기', o.onResume, { primary: true, size: 17 });
  ui.button(b(1), '다시 시작', o.onRestart, { size: 16 });
  ui.button(b(2), '지도로', o.onMap, { size: 16 });
}

/** 방금 깬 것이 첫 클리어라면 새로 열린 히어로/스킬을 알려줌 */
export function drawResult(ui: UiContext, l: Layout, w: World, o: { firstClear: boolean; onRestart: () => void; onNext: () => void; onMap: () => void; onUpgrade: () => void }): void {
  const { c } = ui;
  const win = w.outcome === 'win';
  const n = w.stage.index + 1;
  const hero = win && o.firstClear ? HERO_UNLOCK.indexOf(n as 1) : -1;
  const skill = win && o.firstClear ? SKILLS.findIndex((s) => s.unlockAt === n) : -1;
  const extra = hero > 0 || skill > 0 ? 56 : 0;
  const r = board(ui, l, 360, 300 + extra);
  const k = Math.min(1, r.h / (300 + extra));
  const cx = r.x + r.w / 2;
  text(c, win ? '클리어!!' : '패배…', cx, r.y + 34 * k, 34 * k, win ? '#ffb52e' : '#ff7a6a', { align: 'center', weight: 900, outline: INK });
  if (win) crown(c, cx + 88 * k, r.y + 30 * k, 15 * k);
  const bonus = win ? w.stage.clearBonus : 0;
  const rows: [string, string][] = [['획득 푸드', w.food.toLocaleString()], ['클리어 보너스', bonus.toLocaleString()], ['슈퍼푸드', String(win ? w.stage.superFood : 0)], ['합계', (w.food + bonus).toLocaleString()]];
  rows.forEach(([a, b], i) => {
    const y = r.y + (74 + i * 26) * k;
    if (i < 3) (i === 2 ? superFood : food)(c, r.x + 42, y - 1, 10);
    text(c, a, r.x + 62, y, 15 * k, '#ffffff', { weight: 800 });
    text(c, b, r.x + r.w - 38, y, 16 * k, W.yellow, { align: 'right', weight: 900 });
  });
  let y = r.y + 176 * k;
  if (extra) {
    const box1: Rect = { x: r.x + 24, y, w: r.w - 48, h: 48 * k };
    box(c, box1, 6, hero === 9 ? '#8a5a10' : '#40524c', W.yellow, 2);
    let msg = '';
    if (hero > 0) {
      const ic: Rect = { x: box1.x + 4, y: box1.y + 4, w: box1.h - 8, h: box1.h - 8 };
      c.fillStyle = FORM_BG[0][0];
      c.fillRect(ic.x, ic.y, ic.w, ic.h);
      portrait(c, ic, HEROES[hero]!.look, 0);
      msg = `새 히어로 '${HEROES[hero]!.name}' 합류!`;
    }
    if (skill > 0) msg += `${msg ? ' · ' : ''}스킬 '${SKILLS[skill]!.name}' 획득!`;
    text(c, msg, box1.x + box1.h + 4, box1.y + box1.h / 2 + 1, 14 * k, '#ffffff', { weight: 900, max: box1.w - box1.h - 12 });
    y += 56 * k;
  }
  const h = 48 * k;
  const last = w.stage.index === STAGE_COUNT - 1;
  if (win && !last) ui.button({ x: r.x + 24, y, w: r.w - 48, h }, '다음 스테이지', o.onNext, { primary: true, size: 18 * k });
  else ui.button({ x: r.x + 24, y, w: r.w - 48, h }, win ? '다시 하기' : '즉시 재시작', o.onRestart, { primary: true, size: 18 * k });
  const bw = (r.w - 48 - 8) / 2;
  ui.button({ x: r.x + 24, y: y + h + 8, w: bw, h: 42 * k }, '업그레이드', o.onUpgrade, { size: 15 * k });
  ui.button({ x: r.x + 32 + bw, y: y + h + 8, w: bw, h: 42 * k }, '지도로', o.onMap, { size: 15 * k });
}

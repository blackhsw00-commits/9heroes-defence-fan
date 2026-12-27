import { HERO_UNLOCK, SKILLS } from '../data/config';
import { HEROES } from '../data/heroes';
import type { ZombieLook } from '../data/types';
import { STAGE_COUNT } from '../data/waves';
import { drawScenery } from '../engine/scenery';
import type { Layout } from '../engine/Viewport';
import type { World } from '../engine/World';
import { E, INK, L, P, at } from '../entities/art';
import { sprite } from '../entities/sprites';
import { portrait, FORM_BG } from './cards';
import { box, text, type Ctx, type Rect } from './draw';
import type { UiContext } from './UiContext';
import { W, crown, food, superFood, woodBoard } from './wood';

/** 검은 그림자 버전(사파리에는 캔버스 filter 가 없어 직접 합성) */
const shades = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
function shade(img: HTMLCanvasElement): HTMLCanvasElement {
  let s = shades.get(img);
  if (s) return s;
  s = document.createElement('canvas');
  s.width = img.width;
  s.height = img.height;
  const g = s.getContext('2d')!;
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#0c0a12';
  g.fillRect(0, 0, s.width, s.height);
  shades.set(img, s);
  return s;
}

function put(c: Ctx, look: Parameters<typeof sprite>[0], x: number, y: number, s: number, t: number, f: number, flip = false, dark = false): void {
  const sp = sprite(look, { c: (t * 0.55 + x * 0.013) % 1, moving: false, atk: 0, f, phase: look === 'biho' ? 'ground' : undefined }, true);
  c.save();
  c.translate(x, y);
  c.scale(flip ? -s : s, s);
  c.drawImage(dark ? shade(sp.img) : sp.img, sp.x, sp.y, sp.w, sp.h);
  c.restore();
}

/** 원작 로고의 통나무 글자. 100×100 칸 */
const GLYPH: Record<string, [number, string]> = {
  N: [92, 'M6,4 L34,0 L60,48 L56,4 L86,1 L88,98 L58,100 L34,54 L37,99 L4,97 Z'],
  I: [40, 'M4,3 L35,0 L37,98 L5,100 Z'],
  E: [72, 'M4,1 L67,4 L65,27 L34,25 L34,38 L58,37 L57,61 L34,61 L34,75 L68,72 L66,99 L3,97 Z'],
  H: [84, 'M4,2 L32,0 L33,36 L50,36 L49,3 L79,0 L81,99 L52,97 L51,62 L33,63 L35,98 L3,100 Z'],
  R: [80, 'M4,3 L46,0 Q76,2 74,32 Q73,48 60,56 L79,96 L48,100 L35,66 L34,98 L3,96 Z M34,24 L34,44 Q47,45 46,34 Q46,24 34,24 Z'],
  O: [88, 'M44,0 Q86,2 85,50 Q84,99 43,100 Q3,98 3,50 Q4,2 44,0 Z M44,28 Q32,29 32,50 Q32,72 44,73 Q56,72 56,50 Q56,29 44,28 Z'],
  S: [74, 'M69,7 L66,33 Q40,22 35,30 Q34,37 50,41 Q74,49 71,72 Q66,101 34,100 Q16,99 3,91 L7,65 Q34,78 40,69 Q41,62 24,57 Q3,49 5,28 Q9,1 40,0 Q56,0 69,7 Z'],
};

/** 노랑→주황 통나무 글자로 한 줄 쓰기 */
function logoLine(c: Ctx, word: string, cx: number, y: number, h: number): void {
  const k = h / 100;
  const total = [...word].reduce((a, ch) => a + GLYPH[ch]![0] + 6, -6);
  let x = cx - (total * k) / 2;
  [...word].forEach((ch, i) => {
    const [w, d] = GLYPH[ch]!;
    const p = new Path2D(d);
    at(c, x + (w * k) / 2, y + h / 2, (i % 2 ? 1 : -1) * 0.018, () => {
      c.translate(-w / 2, -50 + (i % 2) * 2);
      c.lineJoin = 'round';
      c.save();
      c.translate(0, 9);
      c.strokeStyle = 'rgba(60,24,0,.5)';
      c.lineWidth = 5;
      c.stroke(p);
      c.fillStyle = '#9a5a14';
      c.fill(p, 'evenodd');
      c.translate(0, -4);
      c.fillStyle = '#c47a18';
      c.fill(p, 'evenodd');
      c.restore();
      const g = c.createLinearGradient(0, 0, 0, 100);
      g.addColorStop(0, '#ffee2a');
      g.addColorStop(0.55, '#ffd01e');
      g.addColorStop(1, '#ff9a14');
      c.fillStyle = g;
      c.fill(p, 'evenodd');
      c.save();
      c.clip(p, 'evenodd');
      // 갈라진 자국
      P(c, `M${8 + i * 5},-2 L${15 + i * 5},-2 L${13 + i * 5},17 Z M${w * 0.7},102 L${w * 0.8},102 L${w * 0.73},84 Z M-2,${50 + i * 4} L12,${54 + i * 4} L-2,${58 + i * 4} Z`, '#8a4a10', 0);
      L(c, `M4,6 L${w - 8},4`, 'rgba(255,255,220,.75)', 4);
      L(c, `M${w * 0.2},36 l0,20 M${w * 0.84},60 l-1,16`, 'rgba(170,90,10,.5)', 2.4);
      c.restore();
      c.strokeStyle = '#7a4208';
      c.lineWidth = 2;
      c.stroke(p);
    }, k);
    x += (w + 6) * k;
  });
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
  const ly = l.portrait ? l.h * 0.09 : l.h * 0.035;
  const lh = 62 * u;
  c.save();
  c.shadowColor = '#ffffff';
  c.shadowBlur = 26 * u;
  E(c, cx, ly + lh * 1.5, 150 * u, 142 * u, '#ffffff', 0);
  c.restore();
  ui.block({ x: 0, y: 0, w: l.w, h: l.h });

  // 멀리서 몰려오는 검은 좀비 그림자
  const base = Math.min(l.h * (l.portrait ? 0.72 : 0.77), l.safe.y + l.safe.h - (l.portrait ? 124 : 70) - 54 * u);
  const zs: ZombieLook[] = ['shield', 'baseball', 'walker', 'chef', 'afro', 'brute'];
  const far = l.portrait ? 128 : 62;
  zs.forEach((z, i) => {
    const side = i < 3 ? -1 : 1;
    const x = cx + side * (l.portrait ? 62 + (i % 3) * 46 : 262 + (i % 3) * 44) * u;
    put(c, z, x, base - far * u + (i % 2) * 10 * u, u * 0.82, time, 0, side > 0, true);
    for (const dx of [7, 17]) E(c, x + side * -1 * dx * 0.82 * u, base - far * u + (i % 2) * 10 * u - 58 * 0.82 * u, 2.4 * u, 2.4 * u, '#ffffff', 0);
  });
  const wide = l.portrait ? 1 : 1.5;
  const zoom = l.portrait ? 1.12 : 1.2;
  // 등장인물 단체 사진: [번호, x, y, 배율, 단계]
  const row: readonly (readonly [number, number, number, number, number])[] = [
    [7, -6, -34, 1.05, 0], [3, -118, -8, 1.3, 2], [6, 112, -4, 1.28, 0], [8, l.portrait ? 158 : 176, l.portrait ? -226 : -130, 0.95, 0], [5, -92, 34, 1.12, 0], [2, -46, 26, 1.12, 2], [1, 48, 26, 1.12, 2], [4, 98, 42, 1.08, 0], [0, 4, 50, 1.22, 1],
  ];
  for (const [i, dx, dy, k, f] of row) put(c, HEROES[i]!.look, cx + dx * wide * u, base + dy * u, u * k * (i === 8 ? 1.1 : zoom), time, f, i === 3);
  put(c, 'biho', cx - (l.portrait ? 128 : 236) * u, base - (l.portrait ? 226 : 104) * u + Math.sin(time * 2) * 4 * u, u * 1.02, time, 0);

  logoLine(c, 'NINE', cx, ly, lh);
  logoLine(c, 'HEROES', cx, ly + lh * 1.42, lh * 0.94);
  woodBoard(c, { x: cx - 92 * u, y: ly + lh * 1.1, w: 184 * u, h: 22 * u }, 4, '#7a5228');
  text(c, '좀비의 습격 · 비호 참전', cx, ly + lh * 1.1 + 12 * u, 14 * u, '#ffcf6a', { align: 'center', weight: 900, outline: '#3a1c08' });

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

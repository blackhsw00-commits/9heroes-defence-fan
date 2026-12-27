import type { Look } from '../data/types';
import type { Ctx, Pose } from './art';
import { HERO_ART, mouse } from './heroArt';
import { ZOMBIE_ART } from './zombieArt';

/** 슈퍼히어로·최종 변신의 후광 색 */
const AURA: Partial<Record<Look, string>> = { cat: '#ffe36b', rooster: '#ff8a5a', fox: '#ffe36b', boar: '#a07fff', goose: '#bfe6ff', raccoon: '#ffe36b', bear: '#ffb08a', frog: '#7dff9a', dragon: '#7dffb0', biho: '#ffd84a' };

export function drawLook(c: Ctx, look: Look, p: Pose): void {
  if (look === 'mouse') mouse(c, p);
  else if (look in HERO_ART) HERO_ART[look as keyof typeof HERO_ART](c, p);
  else ZOMBIE_ART[look as keyof typeof ZOMBIE_ART](c, p);
}

export interface Sprite { img: HTMLCanvasElement; /** 스프라이트 단위로 나타낸 그림의 위치와 크기(빈 여백은 잘라 냄) */ x: number; y: number; w: number; h: number }

/** 스프라이트 한 칸의 논리 크기와 원점 */
const CELL = { w: 210, h: 162, ox: 88, oy: 142 };
const WALK = 8;
const IDLE = 5;
const ATK = 9;
/** 캐시 전체 픽셀 예산(약 100MB) */
const BUDGET = 25e6;

const cache = new Map<string, Sprite>();
let used = 0;

/** 그려지는 범위를 작은 캔버스에서 먼저 재서 꼭 필요한 크기로만 만듦 */
const PROBE = 0.3;
let probe: Ctx | null = null;
function bounds(look: Look, p: Pose, pad: number): [number, number, number, number] {
  if (!probe) {
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(CELL.w * PROBE);
    cv.height = Math.ceil(CELL.h * PROBE);
    probe = cv.getContext('2d', { willReadFrequently: true })!;
  }
  const { width: w, height: h } = probe.canvas;
  probe.setTransform(1, 0, 0, 1, 0, 0);
  probe.clearRect(0, 0, w, h);
  probe.setTransform(PROBE, 0, 0, PROBE, CELL.ox * PROBE, CELL.oy * PROBE);
  drawLook(probe, look, p);
  const d = probe.getImageData(0, 0, w, h).data;
  let [x0, y0, x1, y1] = [w, h, 0, 0];
  for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (d[i]) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  const m = pad + 2;
  return [x0 / PROBE - CELL.ox - m, y0 / PROBE - CELL.oy - m, (x1 - x0 + 1) / PROBE + m * 2, (y1 - y0 + 1) / PROBE + m * 2];
}
let res = 2;

/** 화면 배율이 바뀌면 캐시를 비우고 새 해상도로 다시 그림 */
export function setSpriteScale(pxPerUnit: number): void {
  const r = Math.min(3, Math.max(1, Math.ceil(pxPerUnit * 2) / 2));
  if (r === res) return;
  res = r;
  cache.clear();
  used = 0;
}

/** 포즈를 몇 단계로 나눠 캐싱. 수십 마리가 나와도 drawImage 만 하면 됨 */
export function sprite(look: Look, p: Pose, big = false): Sprite {
  const attacking = p.atk > 0;
  const n = attacking ? Math.min(ATK - 1, Math.floor(p.atk * ATK)) : Math.floor((((p.c % 1) + 1) % 1) * (p.moving ? WALK : IDLE));
  const key = `${look}|${p.f}|${p.phase ?? ''}|${attacking ? 'a' : p.moving ? 'w' : 'i'}${n}${big ? 'b' : ''}`;
  let s = cache.get(key);
  if (s) {
    // 최근 사용 순서 갱신
    cache.delete(key);
    cache.set(key, s);
    return s;
  }
  const k = big ? Math.min(4, res * 1.7) : res;
  const pose: Pose = { ...p, atk: attacking ? (n + 0.5) / ATK : 0, c: attacking ? 0 : n / (p.moving ? WALK : IDLE) };
  const aura = p.f >= 3 ? AURA[look] : undefined;
  const [x, y, w, h] = bounds(look, pose, aura ? 10 : 0);
  const img = document.createElement('canvas');
  img.width = Math.ceil(w * k);
  img.height = Math.ceil(h * k);
  const c = img.getContext('2d')!;
  c.setTransform(k, 0, 0, k, -x * k, -y * k);
  if (aura) {
    c.shadowColor = aura;
    c.shadowBlur = 9 * k;
    drawLook(c, look, pose);
    c.shadowBlur = 0;
  }
  drawLook(c, look, pose);
  s = { img, x, y, w: img.width / k, h: img.height / k };
  cache.set(key, s);
  used += img.width * img.height;
  for (const [old, o] of cache) {
    if (used <= BUDGET || old === key) break;
    cache.delete(old);
    used -= o.img.width * o.img.height;
  }
  return s;
}

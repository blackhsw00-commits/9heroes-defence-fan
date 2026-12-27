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

export interface Sprite { img: HTMLCanvasElement; /** 스프라이트 단위 → 이미지 px */ k: number }

/** 스프라이트 한 칸의 논리 크기와 원점 */
export const CELL = { w: 170, h: 150, ox: 80, oy: 132 };
const WALK = 10;
const IDLE = 6;
const ATK = 10;
const LIMIT = 260;

const cache = new Map<string, Sprite>();
let res = 2;

/** 화면 배율이 바뀌면 캐시를 비우고 새 해상도로 다시 그림 */
export function setSpriteScale(pxPerUnit: number): void {
  const r = Math.min(3, Math.max(1, Math.ceil(pxPerUnit * 2) / 2));
  if (r === res) return;
  res = r;
  cache.clear();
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
  const img = document.createElement('canvas');
  img.width = Math.ceil(CELL.w * k);
  img.height = Math.ceil(CELL.h * k);
  const c = img.getContext('2d')!;
  c.setTransform(k, 0, 0, k, CELL.ox * k, CELL.oy * k);
  const pose: Pose = { ...p, atk: attacking ? (n + 0.5) / ATK : 0, c: attacking ? 0 : n / (p.moving ? WALK : IDLE) };
  const aura = p.f >= 3 ? AURA[look] : undefined;
  if (aura) {
    c.shadowColor = aura;
    c.shadowBlur = 9 * k;
    drawLook(c, look, pose);
    c.shadowBlur = 0;
  }
  drawLook(c, look, pose);
  s = { img, k };
  cache.set(key, s);
  if (cache.size > LIMIT) cache.delete(cache.keys().next().value!);
  return s;
}

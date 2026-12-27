import { FIELD, LANE_H, LANES } from '../data/config';
import type { Rect } from '../ui/draw';
import { clamp } from '../utils/math';

export interface Layout {
  w: number;
  h: number;
  portrait: boolean;
  safe: Rect;
  field: Rect;
  /** 하단 나무판(포션 + 카드) */
  bar: Rect;
  cardRows: 1 | 2;
  /** 월드 1단위당 CSS px */
  scale: number;
  /** 라인 0 의 위쪽 경계(지평선) y */
  horizon: number;
}

const GROUND = LANE_H * LANES + 26;

export function computeLayout(w: number, h: number, inset: { t: number; r: number; b: number; l: number }): Layout {
  const safe: Rect = { x: inset.l, y: inset.t, w: w - inset.l - inset.r, h: h - inset.t - inset.b };
  const portrait = safe.w < safe.h;
  const cardRows = safe.w < 620 ? 2 : 1;
  const barH = cardRows === 2 ? clamp(safe.h * 0.24, 126, 200) : clamp(safe.h * 0.21, 70, 128);
  const bar: Rect = { x: safe.x, y: safe.y + safe.h - barH, w: safe.w, h: barH };
  const field: Rect = { x: 0, y: 0, w, h: Math.max(60, bar.y) };
  const usable = field.h - safe.y;
  // 4라인과 배경 숲이 모두 보이는 크기. 폭이 좁으면 최소 가시 거리를 보장
  const scale = Math.min(usable / 345, w / (portrait ? 430 : 600));
  // 세로 화면은 남는 높이를 위(하늘·숲)와 아래(풀숲)로 나눔
  const spare = Math.max(0, usable - 345 * scale);
  return { w, h, portrait, safe, field, bar, cardRows, scale, horizon: field.h - GROUND * scale - spare * 0.38 };
}

/** 캔버스 백버퍼 크기/DPR/안전영역을 자동으로 추적 */
export class Viewport {
  layout: Layout = computeLayout(800, 450, { t: 0, r: 0, b: 0, l: 0 });
  dpr = 1;
  private key = '';

  constructor(readonly canvas: HTMLCanvasElement, private readonly probe: HTMLElement) {}

  /** 매 프레임 호출. 회전, 창 크기, 주소창, 모니터 이동(DPR 변경)을 모두 감지 */
  sync(): boolean {
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    const dpr = clamp(window.devicePixelRatio || 1, 1, 2.5);
    const key = `${w}x${h}@${dpr}`;
    if (key === this.key) return false;
    this.key = key;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    const cs = getComputedStyle(this.probe);
    const px = (v: string): number => parseFloat(v) || 0;
    this.layout = computeLayout(w, h, { t: px(cs.paddingTop), r: px(cs.paddingRight), b: px(cs.paddingBottom), l: px(cs.paddingLeft) });
    return true;
  }

  toLocal(e: { clientX: number; clientY: number }): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) * this.layout.w) / r.width, y: ((e.clientY - r.top) * this.layout.h) / r.height };
  }
}

/** 화면 y → 라인. 라인 밖이면 가장 가까운 라인, 하늘을 누르면 -1 */
export function laneAt(l: Layout, y: number): number {
  const v = (y - l.horizon) / l.scale - 8;
  if (v < -34) return -1;
  return clamp(Math.floor(v / LANE_H), 0, LANES - 1);
}

export const worldWidth = FIELD.width;

import { CONFIG } from '../data/config';
import type { Rect } from '../ui/draw';
import { clamp } from '../utils/math';

export interface Layout {
  w: number;
  h: number;
  portrait: boolean;
  /** 노치 등을 제외한 안전 영역 */
  safe: Rect;
  hud: Rect;
  field: Rect;
  cards: Rect;
  cardRows: 1 | 2;
  /** 월드 1단위당 CSS px */
  scale: number;
  groundY: number;
}

/** 화면 크기로부터 전체 배치를 계산. 모든 값은 CSS px */
export function computeLayout(w: number, h: number, inset: { t: number; r: number; b: number; l: number }): Layout {
  const safe: Rect = { x: inset.l, y: inset.t, w: w - inset.l - inset.r, h: h - inset.t - inset.b };
  const portrait = safe.w < safe.h;
  // 카드 10장이 터치하기 충분한 폭(52px)을 못 가지면 2줄로
  const cardRows = safe.w / 10 < 52 ? 2 : 1;

  const hudH = portrait ? 112 : clamp(safe.h * 0.1, 72, 84);
  const cardsH = cardRows === 2
    ? clamp(safe.h * 0.26, 116, 210)
    : clamp(safe.h * 0.2, 74, Math.min(160, (safe.w / 10) * 1.35));

  const hud: Rect = { x: safe.x, y: safe.y, w: safe.w, h: hudH };
  const cards: Rect = { x: safe.x, y: safe.y + safe.h - cardsH, w: safe.w, h: cardsH };
  // 전장은 HUD 와 카드 사이만 사용하므로 절대 겹치지 않음
  const top = hud.y + hud.h;
  const field: Rect = { x: 0, y: top, w, h: Math.max(60, cards.y - top) };

  const fit = w / CONFIG.world.width;
  let scale: number;
  if (portrait) {
    // 좁은 화면은 확대하고 카메라가 전선을 따라감
    scale = Math.min(Math.max(fit, w / clamp(w * 1.6, 620, 1000)), field.h / 330);
  } else {
    scale = Math.min(Math.max(fit, Math.min(0.56, field.h / 380)), field.h / 300);
  }
  return { w, h, portrait, safe, hud, field, cards, cardRows, scale, groundY: field.y + field.h * (portrait ? 0.76 : 0.8) };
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

  /** 포인터 이벤트 좌표 → 레이아웃 좌표(CSS px) */
  toLocal(e: { clientX: number; clientY: number }): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * this.layout.w) / r.width,
      y: ((e.clientY - r.top) * this.layout.h) / r.height,
    };
  }
}

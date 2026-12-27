
export type Ctx = CanvasRenderingContext2D;
export interface Rect { x: number; y: number; w: number; h: number }

export const FONT = `"JuaSub", "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR", system-ui, sans-serif`;

export const C = {
  bg: '#12162b', panel: '#1b2140', panelHi: '#2a3260', line: '#46508a',
  text: '#f4f6ff', dim: '#a9b2d8', gold: '#ffc53d', energy: '#4fc3ff',
  ally: '#4f9dff', enemy: '#ff5a4f', good: '#5fd17a',
};

export function text(
  c: Ctx, s: string, x: number, y: number, size: number, color: string = C.text,
  o: { align?: CanvasTextAlign; weight?: number; outline?: string; max?: number } = {},
): void {
  c.font = `${o.weight ?? 700} ${size}px ${FONT}`;
  c.textAlign = o.align ?? 'left';
  c.textBaseline = 'middle';
  if (o.outline) {
    c.strokeStyle = o.outline;
    c.lineWidth = Math.max(2.5, size * 0.22);
    c.lineJoin = 'round';
    c.strokeText(s, x, y, o.max);
  }
  c.fillStyle = color;
  c.fillText(s, x, y, o.max);
}

export function rr(c: Ctx, r: Rect, rad: number): void {
  const k = Math.min(rad, r.w / 2, r.h / 2);
  c.beginPath();
  c.moveTo(r.x + k, r.y);
  c.arcTo(r.x + r.w, r.y, r.x + r.w, r.y + r.h, k);
  c.arcTo(r.x + r.w, r.y + r.h, r.x, r.y + r.h, k);
  c.arcTo(r.x, r.y + r.h, r.x, r.y, k);
  c.arcTo(r.x, r.y, r.x + r.w, r.y, k);
  c.closePath();
}

export function box(c: Ctx, r: Rect, rad: number, fill: string, stroke?: string, lw = 1.5): void {
  rr(c, r, rad);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
}

export function bar(c: Ctx, r: Rect, ratio: number, color: string, back = '#0b0e1e'): void {
  box(c, r, r.h / 2, back);
  if (ratio > 0) {
    c.save();
    rr(c, r, r.h / 2);
    c.clip();
    c.fillStyle = color;
    c.fillRect(r.x, r.y, r.w * Math.min(1, ratio), r.h);
    c.fillStyle = 'rgba(255,255,255,.22)';
    c.fillRect(r.x, r.y, r.w * Math.min(1, ratio), r.h * 0.4);
    c.restore();
  }
  rr(c, r, r.h / 2);
  c.strokeStyle = 'rgba(255,255,255,.25)';
  c.lineWidth = 1;
  c.stroke();
}


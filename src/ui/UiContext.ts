import { E, INK } from '../entities/art';
import { text, type Ctx, type Rect } from './draw';
import { W, woodBoard } from './wood';

interface Region { r: Rect; onPress: (x: number, y: number) => void }

/** 즉시 모드 UI: 그리면서 클릭 영역을 등록하고, 입력은 맨 위부터 검사 */
export class UiContext {
  private regions: Region[] = [];
  pointer: { x: number; y: number } | null = null;

  constructor(readonly c: Ctx) {}

  begin(): void { this.regions = []; }
  block(r: Rect): void { this.regions.push({ r, onPress: () => {} }); }
  region(r: Rect, onPress: Region['onPress']): void { this.regions.push({ r, onPress }); }

  hover(r: Rect): boolean {
    const p = this.pointer;
    return !!p && inside(r, p.x, p.y);
  }

  press(x: number, y: number): boolean {
    for (let i = this.regions.length - 1; i >= 0; i--) {
      const g = this.regions[i]!;
      if (inside(g.r, x, y)) {
        g.onPress(x, y);
        return true;
      }
    }
    return false;
  }

  /** 나무판 버튼 */
  button(r: Rect, label: string, onPress: () => void, o: { on?: boolean; primary?: boolean; disabled?: boolean; size?: number } = {}): void {
    const { c } = this;
    const hot = !o.disabled && this.hover(r);
    woodBoard(c, r, 7, o.disabled ? '#8a8078' : o.on ? '#e8d04a' : o.primary ? (hot ? '#ffc861' : '#f5ae3c') : hot ? W.woodHi : W.wood);
    for (const dx of [6, r.w - 6]) if (r.w > 70) E(c, r.x + dx, r.y + r.h / 2, 2, 2, '#5a3a1c', 0);
    if (label) text(c, label, r.x + r.w / 2, r.y + r.h / 2 + 1, o.size ?? 15, o.disabled ? '#e0d8d0' : W.cream, { align: 'center', weight: 900, max: r.w - 12, outline: o.disabled ? '#5a524c' : INK });
    if (!o.disabled) this.region(r, onPress);
  }
}

function inside(r: Rect, x: number, y: number): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

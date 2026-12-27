import { C, box, text, type Ctx, type Rect } from './draw';

interface Region { r: Rect; onPress: (x: number, y: number) => void }

/**
 * 즉시 모드 UI. 매 프레임 그리면서 클릭 영역을 등록하고,
 * 입력은 가장 나중에 그려진(=맨 위) 영역부터 검사합니다.
 */
export class UiContext {
  private regions: Region[] = [];
  pointer: { x: number; y: number } | null = null;

  constructor(readonly c: Ctx) {}

  begin(): void {
    this.regions = [];
  }

  /** 아래 깔린 영역의 입력을 막음(모달용) */
  block(r: Rect): void {
    this.regions.push({ r, onPress: () => {} });
  }

  region(r: Rect, onPress: Region['onPress']): void {
    this.regions.push({ r, onPress });
  }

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

  button(r: Rect, label: string, onPress: () => void, o: { primary?: boolean; active?: boolean; disabled?: boolean; size?: number } = {}): void {
    const hot = !o.disabled && this.hover(r);
    const fill = o.primary ? (hot ? '#ffd468' : C.gold) : o.active ? '#3b6fd6' : hot ? C.panelHi : C.panel;
    this.c.globalAlpha = o.disabled ? 0.4 : 1;
    box(this.c, r, 9, fill, o.primary ? '#fff0c0' : C.line);
    if (label) text(this.c, label, r.x + r.w / 2, r.y + r.h / 2 + 1, o.size ?? 15, o.primary ? '#2a1c00' : C.text, { align: 'center', weight: 800, max: r.w - 6 });
    this.c.globalAlpha = 1;
    if (!o.disabled) this.region(r, onPress);
  }
}

function inside(r: Rect, x: number, y: number): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

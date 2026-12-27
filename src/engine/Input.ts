import type { Viewport } from './Viewport';

export interface InputHandlers {
  /** UI 가 소비했으면 true */
  press(x: number, y: number): boolean;
  /** 전장을 끌지 않고 누름 */
  tap(x: number, y: number): void;
  drag(dx: number): void;
  hover(p: { x: number; y: number } | null, touch: boolean): void;
  key(e: KeyboardEvent): void;
}

const SLOP = 9;

/** 마우스/터치/펜을 Pointer Events 로 통합. 전장은 누르면 라인 선택, 끌면 카메라 이동 */
export function bindInput(vp: Viewport, h: InputHandlers): void {
  const el = vp.canvas;
  let id: number | null = null;
  let lastX = 0;
  let start = { x: 0, y: 0 };
  let dragging = false;

  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const p = vp.toLocal(e);
    h.hover(e.pointerType === 'mouse' ? p : null, e.pointerType !== 'mouse');
    if (h.press(p.x, p.y)) return;
    if (id !== null) {
      // 다른 손가락이 끌고 있는 중이면 곧바로 탭으로 처리
      h.tap(p.x, p.y);
      return;
    }
    id = e.pointerId;
    lastX = p.x;
    start = p;
    dragging = false;
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    const p = vp.toLocal(e);
    if (e.pointerType === 'mouse') h.hover(p, false);
    if (e.pointerId !== id) return;
    if (!dragging && Math.abs(p.x - start.x) > SLOP) dragging = true;
    if (dragging) h.drag(p.x - lastX);
    lastX = p.x;
  });
  el.addEventListener('pointerup', (e) => {
    if (e.pointerId !== id) return;
    id = null;
    if (!dragging) h.tap(start.x, start.y);
  });
  el.addEventListener('pointercancel', (e) => {
    if (e.pointerId === id) id = null;
  });
  el.addEventListener('pointerleave', () => h.hover(null, false));
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) h.key(e);
  });
}

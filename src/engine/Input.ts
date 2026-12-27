import type { Viewport } from './Viewport';

export interface InputHandlers {
  /** true 를 반환하면 UI 가 소비한 입력(드래그로 이어지지 않음) */
  press(x: number, y: number): boolean;
  drag(dx: number): void;
  hover(p: { x: number; y: number } | null, touch: boolean): void;
  key(e: KeyboardEvent): void;
}

/** 마우스/터치/펜을 Pointer Events 로 통합 처리 */
export function bindInput(vp: Viewport, h: InputHandlers): void {
  const el = vp.canvas;
  let dragId: number | null = null;
  let lastX = 0;

  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    const p = vp.toLocal(e);
    h.hover(e.pointerType === 'mouse' ? p : null, e.pointerType !== 'mouse');
    if (!h.press(p.x, p.y) && dragId === null) {
      dragId = e.pointerId;
      lastX = p.x;
      el.setPointerCapture(e.pointerId);
    }
  });
  el.addEventListener('pointermove', (e) => {
    const p = vp.toLocal(e);
    if (e.pointerType === 'mouse') h.hover(p, false);
    if (e.pointerId === dragId) {
      h.drag(p.x - lastX);
      lastX = p.x;
    }
  });
  const end = (e: PointerEvent): void => {
    if (e.pointerId === dragId) dragId = null;
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('pointerleave', () => h.hover(null, false));
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    h.key(e);
  });
}

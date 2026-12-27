import { FIELD } from '../data/config';
import { clamp } from '../utils/math';
import type { Layout } from './Viewport';
import type { World } from './World';

/** 전선을 자동으로 따라가는 카메라. 드래그하면 잠시 수동 */
export class Camera {
  x = 0;
  private manual = 0;

  visible(l: Layout): number { return l.field.w / l.scale; }
  scrollable(l: Layout): boolean { return this.visible(l) < FIELD.width - 1; }

  drag(dxCss: number, l: Layout): void {
    this.x -= dxCss / l.scale;
    this.manual = 4;
    this.limit(l);
  }

  jumpTo(worldX: number, l: Layout): void {
    this.x = worldX - this.visible(l) / 2;
    this.manual = 4;
    this.limit(l);
  }

  reset(): void {
    this.x = 0;
    this.manual = 0;
  }

  update(w: World, l: Layout, dt: number): void {
    this.manual = Math.max(0, this.manual - dt);
    if (this.manual <= 0) {
      const v = this.visible(l);
      const ally = w.frontAllyX() ?? FIELD.allyBaseX;
      const enemy = w.frontZombieX();
      // 좀비가 아군 선두보다 깊이 들어왔으면 그쪽을 우선해서 비춤
      const focus = enemy === null ? ally + v * 0.15 : enemy < ally ? enemy + v * 0.12 : Math.min((enemy + ally) / 2, ally + v * 0.3);
      this.x += (focus - v / 2 - this.x) * (1 - Math.exp(-2.6 * dt));
    }
    this.limit(l);
  }

  private limit(l: Layout): void {
    const v = this.visible(l);
    this.x = v >= FIELD.width ? (FIELD.width - v) / 2 : clamp(this.x, 0, FIELD.width - v);
  }
}

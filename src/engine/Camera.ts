import { CONFIG } from '../data/config';
import { clamp } from '../utils/math';
import type { World } from './World';
import type { Layout } from './Viewport';

/** 월드가 화면보다 넓을 때 전선을 자동으로 따라가는 카메라. 드래그하면 잠시 수동 */
export class Camera {
  /** 화면 왼쪽 끝의 월드 x */
  x = 0;
  private manual = 0;

  visible(l: Layout): number {
    return l.field.w / l.scale;
  }

  scrollable(l: Layout): boolean {
    return this.visible(l) < CONFIG.world.width - 1;
  }

  drag(dxCss: number, l: Layout): void {
    this.x -= dxCss / l.scale;
    this.manual = 2.5;
    this.limit(l);
  }

  jumpTo(worldX: number, l: Layout): void {
    this.x = worldX - this.visible(l) / 2;
    this.manual = 2.5;
    this.limit(l);
  }

  reset(): void {
    this.x = 0;
    this.manual = 0;
  }

  update(w: World, l: Layout, dt: number): void {
    this.manual = Math.max(0, this.manual - dt);
    if (this.manual <= 0 && this.scrollable(l)) {
      const ally = w.frontAllyX();
      const enemy = w.frontEnemyX();
      let focus = ally ?? CONFIG.world.allyBaseX + 100;
      if (enemy !== null) {
        const near = Math.abs(enemy - focus) < this.visible(l) * 0.9;
        // 아군이 없거나 적이 근접했으면 둘의 중간, 아니면 아군 선두를 앞쪽 여백을 두고 비춤
        focus = near ? (enemy + focus) / 2 : focus + this.visible(l) * 0.2;
      }
      const goal = focus - this.visible(l) / 2;
      this.x += (goal - this.x) * (1 - Math.exp(-3.2 * dt));
    }
    this.limit(l);
  }

  private limit(l: Layout): void {
    const v = this.visible(l);
    this.x = v >= CONFIG.world.width ? (CONFIG.world.width - v) / 2 : clamp(this.x, 0, CONFIG.world.width - v);
  }
}

import { STAGES } from '../data/waves';
import { drawCards } from '../ui/CardBar';
import { drawBanner, drawHud } from '../ui/Hud';
import { drawPause, drawResult, drawTitle } from '../ui/Modals';
import { UiContext } from '../ui/UiContext';
import { Sfx } from '../utils/audio';
import { clamp } from '../utils/math';
import { loadNumber, saveNumber } from '../utils/storage';
import { Camera } from './Camera';
import { bindInput } from './Input';
import { Renderer } from './Renderer';
import { Viewport } from './Viewport';
import { World } from './World';

const STEP = 1 / 60;
/** 승패 확정 후 결과창까지의 연출 시간 */
const RESULT_DELAY = 1.2;

type Screen = 'title' | 'battle';

export class Game {
  world: World;
  private readonly vp: Viewport;
  private readonly renderer: Renderer;
  private readonly ui: UiContext;
  private readonly camera = new Camera();
  private readonly sfx = new Sfx(loadNumber('muted', 0) === 1);
  private screen: Screen = 'title';
  private paused = false;
  private speed: 1 | 2 = 1;
  private unlocked = clamp(Math.floor(loadNumber('unlocked', 0)), 0, STAGES.length - 1);
  private selected = this.unlocked;
  private touch = window.matchMedia('(pointer: coarse)').matches;
  private last = 0;
  private acc = 0;
  private time = 0;
  private resultT = 0;

  constructor(canvas: HTMLCanvasElement, probe: HTMLElement) {
    this.vp = new Viewport(canvas, probe);
    this.renderer = new Renderer(this.vp);
    this.ui = new UiContext(this.renderer.ctx);
    this.world = this.createWorld(this.selected);
    bindInput(this.vp, {
      press: (x, y) => {
        this.sfx.unlock();
        return this.ui.press(x, y);
      },
      drag: (dx) => {
        if (this.screen === 'battle') this.camera.drag(dx, this.vp.layout);
      },
      hover: (p, touch) => {
        this.ui.pointer = p;
        if (touch) this.touch = true;
        else if (p) this.touch = false;
      },
      key: (e) => this.onKey(e),
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.fighting) this.paused = true;
    });
  }

  start(): void {
    const frame = (now: number): void => {
      requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - this.last) / 1000 || 0);
      this.last = now;
      this.time += dt;
      this.vp.sync();
      this.tick(dt);
      this.render();
    };
    requestAnimationFrame(frame);
  }

  private get fighting(): boolean {
    return this.screen === 'battle' && this.world.outcome === 'playing';
  }

  private createWorld(stage: number): World {
    return new World(stage, (n) => this.sfx.play(n));
  }

  /** 고정 시간 간격 시뮬레이션. 배속은 스텝 수만 늘려 결과가 달라지지 않음 */
  private tick(dt: number): void {
    if (this.screen !== 'battle') return;
    if (!this.paused) {
      this.acc += dt * (this.fighting ? this.speed : 1);
      while (this.acc >= STEP) {
        this.acc -= STEP;
        this.world.update(STEP);
      }
      if (!this.fighting) {
        if (this.resultT === 0 && this.world.outcome === 'win') this.unlockNext();
        this.resultT += dt;
      }
    }
    this.camera.update(this.world, this.vp.layout, dt);
  }

  private unlockNext(): void {
    const next = Math.min(STAGES.length - 1, this.world.stageIndex + 1);
    if (next > this.unlocked) {
      this.unlocked = next;
      saveNumber('unlocked', next);
    }
  }

  private render(): void {
    const { ui, world, vp } = this;
    const l = vp.layout;
    ui.begin();
    this.renderer.drawWorld(world, this.camera, this.time);
    drawBanner(ui.c, l, world);
    drawHud(ui, l, world, this.camera, { speed: this.speed, muted: this.sfx.muted, paused: this.paused }, {
      toggleSpeed: () => { this.speed = this.speed === 1 ? 2 : 1; this.sfx.play('click'); },
      togglePause: () => this.togglePause(),
      toggleMute: () => this.toggleMute(),
      toggleCheat: () => { world.setCheat(!world.cheat); this.sfx.play('click'); },
    });
    drawCards(ui, l, world, this.time, !this.touch, (i) => this.summon(i));

    if (this.screen === 'title') {
      drawTitle(ui, l, this.time, {
        unlocked: this.unlocked, selected: this.selected, touch: this.touch,
        onSelect: (i) => { this.selected = i; this.world = this.createWorld(i); this.sfx.play('click'); },
        onStart: () => this.startStage(this.selected),
      });
    } else if (this.paused) {
      drawPause(ui, l, {
        onResume: () => this.togglePause(),
        onRestart: () => this.startStage(world.stageIndex),
        onMenu: () => this.toTitle(),
      });
    } else if (world.outcome !== 'playing' && this.resultT > RESULT_DELAY) {
      drawResult(ui, l, world, {
        onRestart: () => this.startStage(world.stageIndex),
        onNext: () => this.startStage(world.stageIndex + 1),
        onMenu: () => this.toTitle(),
      });
    }
  }

  private startStage(i: number): void {
    const cheat = this.screen === 'battle' && this.world.cheat;
    this.selected = i;
    this.world = this.createWorld(i);
    this.world.setCheat(cheat);
    this.screen = 'battle';
    this.paused = false;
    this.resultT = 0;
    this.acc = 0;
    this.camera.reset();
    this.sfx.play('click');
  }

  private toTitle(): void {
    this.selected = Math.min(this.world.stageIndex, this.unlocked);
    this.world = this.createWorld(this.selected);
    this.screen = 'title';
    this.paused = false;
    this.camera.reset();
    this.sfx.play('click');
  }

  private summon(i: number): void {
    if (this.fighting && !this.paused) this.world.summon(i);
  }

  private togglePause(): void {
    if (!this.fighting) return;
    this.paused = !this.paused;
    this.sfx.play('click');
  }

  private toggleMute(): void {
    this.sfx.setMuted(!this.sfx.muted);
    saveNumber('muted', this.sfx.muted ? 1 : 0);
    this.sfx.play('click');
  }

  private onKey(e: KeyboardEvent): void {
    this.sfx.unlock();
    const digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
    if (digit) {
      this.summon((Number(digit[1]) + 9) % 10);
      return;
    }
    switch (e.code) {
      case 'Space':
      case 'KeyP':
      case 'Escape':
        e.preventDefault();
        this.togglePause();
        break;
      case 'KeyM':
        this.toggleMute();
        break;
      case 'Enter':
        if (this.screen === 'title') this.startStage(this.selected);
        break;
    }
  }
}

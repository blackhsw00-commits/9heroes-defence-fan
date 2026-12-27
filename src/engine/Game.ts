import { BASE_UPGRADES, HERO_MAX_LV, SKILL_MAX_LV, SKILLS, SUPER_MAX_LV, LANES, formOf, heroUpCost, skillUpCost, superUpCost } from '../data/config';
import { HEROES, SUPERS } from '../data/heroes';
import { STAGE_COUNT, STAGES_PER_WORLD, WORLDS } from '../data/waves';
import { drawHud, type Aim } from '../ui/Battle';
import { drawHub, type Tab } from '../ui/Hub';
import { drawPause, drawResult, drawStory, drawTitle } from '../ui/Screens';
import { UiContext } from '../ui/UiContext';
import { Sfx } from '../utils/audio';
import { clamp } from '../utils/math';
import { loadNumber, saveNumber } from '../utils/storage';
import { Camera } from './Camera';
import { bindInput } from './Input';
import { Renderer } from './Renderer';
import { heroOpen, loadSave, newSave, skillOpen, superOpen, writeSave, type SaveData } from './Save';
import { Viewport, laneAt } from './Viewport';
import { World } from './World';

const STEP = 1 / 60;
const RESULT_DELAY = 1.3;
type Screen = 'title' | 'story' | 'hub' | 'battle';

export class Game {
  save: SaveData = loadSave();
  world: World;
  screen: Screen = 'title';
  aim: Aim = null;
  private readonly vp: Viewport;
  private readonly renderer: Renderer;
  private readonly ui: UiContext;
  private readonly camera = new Camera();
  private readonly sfx = new Sfx(loadNumber('muted', 0) === 1);
  private paused = false;
  private speed: 1 | 2 = 1;
  private cheat = false;
  private superTab = false;
  private tab: Tab = 'map';
  private mapWorld = this.currentWorld();
  private pick = 0;
  private superPick = 0;
  private touch = window.matchMedia('(pointer: coarse)').matches;
  private last = 0;
  private acc = 0;
  private time = 0;
  private screenT = 0;
  private resultT = 0;
  private firstClear = false;
  private confirmReset = false;

  constructor(canvas: HTMLCanvasElement, probe: HTMLElement) {
    this.vp = new Viewport(canvas, probe);
    this.renderer = new Renderer(this.vp);
    this.ui = new UiContext(this.renderer.ctx);
    this.world = this.createWorld(Math.min(this.save.cleared, STAGE_COUNT - 1));
    bindInput(this.vp, {
      press: (x, y) => {
        this.sfx.unlock();
        return this.ui.press(x, y);
      },
      tap: (_, y) => {
        const lane = laneAt(this.vp.layout, y);
        if (lane >= 0) this.deploy(lane);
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
      this.screenT += dt;
      this.vp.sync();
      this.tick(dt);
      this.render();
    };
    requestAnimationFrame(frame);
  }

  private get fighting(): boolean { return this.screen === 'battle' && this.world.outcome === 'playing'; }
  private currentWorld(): number { return Math.min(WORLDS.length - 1, Math.floor(this.save.cleared / STAGES_PER_WORLD)); }

  private createWorld(stage: number): World {
    const s = this.save;
    const w = new World(stage, {
      save: s,
      heroes: HEROES.map((_, i) => heroOpen(s, i, this.cheat)),
      skills: SKILLS.map((_, i) => skillOpen(s, i, this.cheat)),
      supers: superOpen(s, this.cheat) ? s.superPick : [],
    }, (n) => this.sfx.play(n));
    w.setCheat(this.cheat);
    return w;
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
        if (this.resultT === 0) this.settle();
        this.resultT += dt;
      }
    }
    this.camera.update(this.world, this.vp.layout, dt);
  }

  /** 결과를 한 번만 저장 */
  private settle(): void {
    const { world: w, save: s } = this;
    s.food += w.food;
    this.firstClear = false;
    this.aim = null;
    if (w.outcome === 'win') {
      s.food += w.stage.clearBonus;
      s.superFood += w.stage.superFood;
      if (w.stage.index + 1 > s.cleared) {
        this.firstClear = true;
        s.cleared = w.stage.index + 1;
      }
    }
    writeSave(s);
  }

  private render(): void {
    const { ui, vp, world } = this;
    const l = vp.layout;
    ui.begin();
    ui.c.setTransform(vp.dpr, 0, 0, vp.dpr, 0, 0);
    if (this.screen === 'title') {
      drawTitle(ui, l, this.time, {
        started: this.save.cleared > 0 || this.save.food > 0, muted: this.sfx.muted, confirmReset: this.confirmReset,
        onStart: () => this.go(this.save.cleared === 0 && this.save.food === 0 ? 'story' : 'hub'),
        onMute: () => this.toggleMute(),
        onReset: () => {
          if (!this.confirmReset) { this.confirmReset = true; return; }
          this.save = newSave();
          writeSave(this.save);
          this.confirmReset = false;
        },
      });
      return;
    }
    if (this.screen === 'story') {
      drawStory(ui, l, this.screenT, () => this.startStage(0));
      return;
    }
    if (this.screen === 'hub') {
      this.renderHub();
      return;
    }

    let hoverLane: number | null = null;
    if (this.aim && this.fighting) {
      const p = ui.pointer;
      hoverLane = p && p.y < l.field.h ? laneAt(l, p.y) : -1;
    }
    this.renderer.drawWorld(world, this.camera, this.time, hoverLane);
    drawHud(ui, l, world, this.camera, {
      speed: this.speed, muted: this.sfx.muted, paused: this.paused, aim: this.aim, superTab: this.superTab, showKeys: !this.touch, superFood: this.save.superFood, time: this.time,
    }, {
      speed: () => { this.speed = this.speed === 1 ? 2 : 1; this.sfx.play('click'); },
      pause: () => this.togglePause(),
      mute: () => this.toggleMute(),
      cheat: () => {
        this.cheat = !this.cheat;
        world.setCheat(this.cheat);
        // 켜면 그 자리에서 모든 히어로·스킬·슈퍼히어로를 쓸 수 있음
        const f = this.createWorld(world.stage.index);
        Object.assign(world.load, f.load);
        if (this.cheat || !f.load.supers.length) world.supersLeft = [...f.load.supers];
        this.sfx.play('click');
      },
      aim: (a) => this.setAim(a),
      superTab: () => { this.superTab = !this.superTab; this.aim = null; this.sfx.play('click'); },
    });
    if (this.aim && this.fighting) this.hint(l.w / 2, l.field.h - 30);

    if (this.paused) drawPause(ui, l, { onResume: () => this.togglePause(), onRestart: () => this.startStage(world.stage.index), onMap: () => this.toHub('map') });
    else if (!this.fighting && this.resultT > RESULT_DELAY) {
      drawResult(ui, l, world, {
        firstClear: this.firstClear,
        onRestart: () => this.startStage(world.stage.index),
        onNext: () => this.startStage(world.stage.index + 1),
        onMap: () => this.toHub('map'),
        onUpgrade: () => this.toHub('up'),
      });
    }
  }

  private hint(x: number, y: number): void {
    const { c } = this.ui;
    const verb = this.aim!.kind === 'skill' ? '스킬을 쓸' : '보낼';
    c.font = '800 14px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineWidth = 4;
    c.lineJoin = 'round';
    c.strokeStyle = '#211a22';
    c.fillStyle = '#fff06a';
    const s = `${verb} 라인을 누르세요`;
    c.strokeText(s, x, y);
    c.fillText(s, x, y);
  }

  private renderHub(): void {
    const s = this.save;
    const click = (): void => this.sfx.play('click');
    drawHub(this.ui, this.vp.layout, s, { tab: this.tab, world: this.mapWorld, pick: this.pick, superPick: this.superPick, cheat: this.cheat, time: this.time }, {
      tab: (t) => { this.tab = t; click(); },
      world: (w) => { this.mapWorld = clamp(w, 0, WORLDS.length - 1); click(); },
      start: (i) => this.startStage(i),
      back: () => this.go('title'),
      cheat: () => { this.cheat = !this.cheat; if (!this.cheat && !superOpen(s, false) && this.tab === 'super') this.tab = 'map'; click(); },
      pick: (i) => { this.pick = i; click(); },
      superPick: (i) => { this.superPick = i; click(); },
      upgrade: (i) => this.upgrade(i),
      upgradeSuper: (i) => {
        const cost = superUpCost(s.superLv[i]!);
        if (s.superLv[i]! >= SUPER_MAX_LV || (!this.cheat && s.superFood < cost)) return;
        if (!this.cheat) s.superFood -= cost;
        s.superLv[i]!++;
        this.sfx.play('upgrade');
        writeSave(s);
      },
      toggleSuper: (i) => {
        const at = s.superPick.indexOf(i);
        if (at >= 0) s.superPick.splice(at, 1);
        else if (s.superPick.length < 3 && SUPERS[i]) s.superPick.push(i);
        click();
        writeSave(s);
      },
    });
  }

  private upgrade(i: number): void {
    const s = this.save;
    const pay = (cost: number): boolean => {
      if (this.cheat) return true;
      if (s.food < cost) return false;
      s.food -= cost;
      return true;
    };
    if (i < 10) {
      const lv = s.heroLv[i]!;
      if (lv >= HERO_MAX_LV || !pay(heroUpCost(HEROES[i]!.cost, lv))) return;
      s.heroLv[i] = lv + 1;
      this.sfx.play(formOf(lv + 1) > formOf(lv) ? 'nova' : 'upgrade');
    } else if (i < 13) {
      const lv = s.skillLv[i - 10]!;
      if (lv >= SKILL_MAX_LV || !pay(skillUpCost(lv))) return;
      s.skillLv[i - 10] = lv + 1;
      this.sfx.play('upgrade');
    } else {
      const b = BASE_UPGRADES[i - 13]!;
      const lv = s.baseLv[i - 13]!;
      if (lv >= b.max || !pay(b.cost(lv))) return;
      s.baseLv[i - 13] = lv + 1;
      this.sfx.play('upgrade');
    }
    writeSave(s);
  }

  private go(s: Screen): void {
    this.screen = s;
    this.screenT = 0;
    this.confirmReset = false;
    this.sfx.play('click');
  }

  startStage(i: number): void {
    this.world = this.createWorld(i);
    this.go('battle');
    this.paused = false;
    this.aim = this.world.stage.index === 0 ? { kind: 'hero', i: 0 } : null;
    this.superTab = false;
    this.resultT = 0;
    this.acc = 0;
    this.camera.reset();
  }

  private toHub(t: Tab): void {
    this.tab = t;
    this.mapWorld = this.currentWorld();
    this.paused = false;
    this.go('hub');
  }

  private setAim(a: Aim): void {
    if (!this.fighting || this.paused) return;
    this.aim = a;
    this.sfx.play('click');
  }

  /** 선택한 카드/스킬을 라인에 투입. 히어로는 선택이 유지되어 연속으로 보낼 수 있음 */
  private deploy(lane: number): void {
    if (!this.fighting || this.paused || !this.aim) return;
    const { kind, i } = this.aim;
    if (kind === 'hero') this.world.summon(i, lane);
    else if (kind === 'skill') { if (this.world.castSkill(i, lane)) this.aim = null; }
    else if (this.world.summonSuper(i, lane)) this.aim = null;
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
    if (e.code === 'KeyM') { this.toggleMute(); return; }
    if (this.screen !== 'battle') return;
    const d = /^(?:Digit|Numpad)(\d)$/.exec(e.code);
    if (d) {
      const i = (Number(d[1]) + 9) % 10;
      if (this.superTab) { if (i < this.world.supersLeft.length) this.setAim({ kind: 'super', i }); }
      else if (this.world.load.heroes[i]) this.setAim({ kind: 'hero', i });
      return;
    }
    const lane = ['KeyQ', 'KeyW', 'KeyE', 'KeyR'].indexOf(e.code);
    if (lane >= 0 && lane < LANES) { this.deploy(lane); return; }
    const sk = ['KeyZ', 'KeyX', 'KeyC'].indexOf(e.code);
    if (sk >= 0) { if (this.world.load.skills[sk]) this.setAim({ kind: 'skill', i: sk }); return; }
    if (e.code === 'Space' || e.code === 'KeyP' || e.code === 'Escape') {
      e.preventDefault();
      this.togglePause();
    }
  }
}

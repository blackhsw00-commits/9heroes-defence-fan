export type SfxName =
  | 'summon' | 'hit' | 'shoot' | 'explode' | 'freeze' | 'heal' | 'nova' | 'denied' | 'click'
  | 'baseHit' | 'quake' | 'bossWarn' | 'dive' | 'impact' | 'roar' | 'claw' | 'win' | 'lose' | 'cannon' | 'zap' | 'upgrade';

/** 같은 효과음이 겹쳐 시끄러워지지 않도록 하는 최소 간격(초) */
const MIN_GAP: Partial<Record<SfxName, number>> = {
  hit: 0.06, shoot: 0.08, explode: 0.1, freeze: 0.15, heal: 0.25, baseHit: 0.15, claw: 0.1, cannon: 0.12, zap: 0.12,
};

interface ToneOpts { type?: OscillatorType; from: number; to?: number; dur: number; vol: number; delay?: number }
interface NoiseOpts { filter: BiquadFilterType; from: number; to?: number; dur: number; vol: number; delay?: number; q?: number }

/** Web Audio API 프로시저럴 효과음 */
export class Sfx {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private last = new Map<SfxName, number>();

  constructor(public muted: boolean) {}

  /** 브라우저 자동재생 정책 때문에 사용자 입력 핸들러 안에서 호출해야 함 */
  unlock(): void {
    if (!this.ctx) {
      if (typeof AudioContext === 'undefined') return;
      const ctx = new AudioContext();
      const master = ctx.createGain();
      const comp = ctx.createDynamicsCompressor();
      master.gain.value = this.muted ? 0 : 0.5;
      master.connect(comp).connect(ctx.destination);
      const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      this.ctx = ctx;
      this.master = master;
      this.noiseBuf = buf;
    }
    if (this.ctx.state !== 'running') void this.ctx.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(muted ? 0 : 0.5, this.ctx.currentTime, 0.02);
  }

  play(name: SfxName): void {
    const ctx = this.ctx;
    if (!ctx || this.muted || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    if (now - (this.last.get(name) ?? -1) < (MIN_GAP[name] ?? 0.03)) return;
    this.last.set(name, now);

    switch (name) {
      case 'summon':
        this.tone({ type: 'triangle', from: 380, to: 760, dur: 0.14, vol: 0.3 });
        this.tone({ type: 'triangle', from: 760, to: 1140, dur: 0.14, vol: 0.2, delay: 0.08 });
        break;
      case 'hit':
        this.noise({ filter: 'bandpass', from: 1500, to: 500, dur: 0.07, vol: 0.28 });
        this.tone({ type: 'square', from: 190, to: 80, dur: 0.06, vol: 0.09 });
        break;
      case 'shoot':
        this.noise({ filter: 'highpass', from: 2200, to: 4000, dur: 0.06, vol: 0.1 });
        break;
      case 'explode':
        this.noise({ filter: 'lowpass', from: 1300, to: 120, dur: 0.32, vol: 0.4 });
        this.tone({ from: 130, to: 45, dur: 0.25, vol: 0.3 });
        break;
      case 'freeze':
        this.tone({ type: 'triangle', from: 1900, to: 900, dur: 0.22, vol: 0.12 });
        this.noise({ filter: 'highpass', from: 5000, to: 2500, dur: 0.2, vol: 0.1 });
        break;
      case 'heal':
        this.tone({ from: 660, dur: 0.12, vol: 0.09 });
        this.tone({ from: 990, dur: 0.16, vol: 0.08, delay: 0.07 });
        break;
      case 'nova':
        [523, 659, 784, 1046].forEach((f, i) => this.tone({ type: 'triangle', from: f, dur: 0.4, vol: 0.13, delay: i * 0.03 }));
        break;
      case 'denied':
        this.tone({ type: 'square', from: 150, to: 110, dur: 0.12, vol: 0.12 });
        break;
      case 'click':
        this.tone({ type: 'triangle', from: 620, to: 520, dur: 0.05, vol: 0.2 });
        break;
      case 'baseHit':
        this.noise({ filter: 'lowpass', from: 700, to: 150, dur: 0.16, vol: 0.35 });
        break;
      case 'quake':
        this.tone({ from: 95, to: 30, dur: 0.5, vol: 0.6 });
        this.noise({ filter: 'lowpass', from: 500, to: 60, dur: 0.5, vol: 0.5 });
        break;
      case 'bossWarn':
        [0, 0.32].forEach((d) => this.tone({ type: 'sawtooth', from: 196, to: 185, dur: 0.26, vol: 0.17, delay: d }));
        break;
      case 'dive':
        this.noise({ filter: 'bandpass', from: 400, to: 3600, dur: 0.55, vol: 0.4, q: 3 });
        this.tone({ type: 'sawtooth', from: 900, to: 180, dur: 0.55, vol: 0.09 });
        break;
      case 'impact':
        this.tone({ from: 150, to: 26, dur: 0.75, vol: 0.9 });
        this.noise({ filter: 'lowpass', from: 2600, to: 60, dur: 0.6, vol: 0.75 });
        this.tone({ type: 'square', from: 70, to: 30, dur: 0.25, vol: 0.2 });
        break;
      case 'roar':
        this.roar();
        break;
      case 'claw':
        [0, 0.035, 0.07].forEach((d) => this.noise({ filter: 'bandpass', from: 3800, to: 900, dur: 0.09, vol: 0.2, delay: d, q: 2 }));
        break;
      case 'cannon':
        this.tone({ from: 180, to: 50, dur: 0.18, vol: 0.4 });
        this.noise({ filter: 'lowpass', from: 1800, to: 200, dur: 0.15, vol: 0.3 });
        break;
      case 'zap':
        this.tone({ type: 'sawtooth', from: 1500, to: 240, dur: 0.12, vol: 0.1 });
        this.noise({ filter: 'bandpass', from: 5000, to: 1800, dur: 0.1, vol: 0.12 });
        break;
      case 'upgrade':
        [440, 554, 659, 880].forEach((f, i) => this.tone({ type: 'square', from: f, dur: 0.12, vol: 0.09, delay: i * 0.06 }));
        break;
      case 'win':
        [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone({ type: 'triangle', from: f, dur: 0.35, vol: 0.25, delay: i * 0.12 }));
        break;
      case 'lose':
        [392, 330, 262, 196].forEach((f, i) => this.tone({ type: 'triangle', from: f, dur: 0.45, vol: 0.25, delay: i * 0.18 }));
        break;
    }
  }

  private env(vol: number, dur: number, at: number): GainNode {
    const gain = this.ctx!.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(vol, at + Math.min(0.015, dur * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    gain.connect(this.master!);
    return gain;
  }

  private tone(o: ToneOpts): void {
    const ctx = this.ctx!;
    const at = ctx.currentTime + (o.delay ?? 0);
    const osc = ctx.createOscillator();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(o.from, at);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, at + o.dur);
    osc.connect(this.env(o.vol, o.dur, at));
    osc.start(at);
    osc.stop(at + o.dur + 0.02);
  }

  private noise(o: NoiseOpts): void {
    const ctx = this.ctx!;
    const at = ctx.currentTime + (o.delay ?? 0);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = o.filter;
    filter.Q.value = o.q ?? 0.8;
    filter.frequency.setValueAtTime(o.from, at);
    if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to, at + o.dur);
    src.connect(filter).connect(this.env(o.vol, o.dur, at));
    src.start(at, Math.random() * 0.3);
    src.stop(at + o.dur + 0.02);
  }

  /** 떨리는 톱니파 + 저역 노이즈로 만든 호랑이 포효 */
  private roar(): void {
    const ctx = this.ctx!;
    const at = ctx.currentTime;
    const dur = 0.85;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, at);
    osc.frequency.linearRampToValueAtTime(155, at + 0.18);
    osc.frequency.linearRampToValueAtTime(62, at + dur);
    lfo.frequency.value = 31;
    lfoGain.gain.value = 26;
    lfo.connect(lfoGain).connect(osc.frequency);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(500, at);
    filter.frequency.linearRampToValueAtTime(1500, at + 0.2);
    filter.frequency.linearRampToValueAtTime(260, at + dur);
    osc.connect(filter).connect(this.env(0.6, dur, at));
    osc.start(at);
    lfo.start(at);
    osc.stop(at + dur + 0.02);
    lfo.stop(at + dur + 0.02);
    this.noise({ filter: 'bandpass', from: 700, to: 260, dur, vol: 0.4, q: 1.2 });
  }
}

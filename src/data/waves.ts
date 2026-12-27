import type { ZombieLook } from './types';
import { LANES } from './config';
import { ZOMBIES } from './enemies';

export type Theme = 'snow' | 'forest' | 'desert' | 'harbor' | 'lake' | 'road' | 'volcano' | 'graveyard' | 'cave' | 'bridge';

export interface WorldDef {
  name: string;
  theme: Theme;
  /** 뒤 스테이지로 갈수록 뒤쪽 좀비까지 등장 */
  pool: readonly ZombieLook[];
  boss: ZombieLook;
}

export const STAGES_PER_WORLD = 10;

/** 원작처럼 10월드 × 10스테이지. 1·2·3·10월드의 배경은 원작 화면에서 확인한 것 */
export const WORLDS: readonly WorldDef[] = [
  { name: '눈 덮인 숲', theme: 'snow', pool: ['walker', 'doctor', 'archer'], boss: 'baby' },
  { name: '깊은 숲', theme: 'forest', pool: ['walker', 'doctor', 'archer', 'baseball'], boss: 'knight' },
  { name: '사막', theme: 'desert', pool: ['walker', 'archer', 'baseball', 'chef', 'pumpkin'], boss: 'chief' },
  { name: '밤의 항구', theme: 'harbor', pool: ['doctor', 'archer', 'chef', 'pumpkin', 'afro'], boss: 'baby' },
  { name: '푸른 호수', theme: 'lake', pool: ['doctor', 'baseball', 'chef', 'pumpkin', 'afro', 'santa'], boss: 'knight' },
  { name: '버려진 도로', theme: 'road', pool: ['doctor', 'archer', 'baseball', 'afro', 'santa', 'atv'], boss: 'chief' },
  { name: '화산', theme: 'volcano', pool: ['baseball', 'chef', 'pumpkin', 'santa', 'atv', 'brute'], boss: 'baby' },
  { name: '공동묘지', theme: 'graveyard', pool: ['archer', 'chef', 'afro', 'santa', 'atv', 'brute'], boss: 'knight' },
  { name: '수정 동굴', theme: 'cave', pool: ['chef', 'pumpkin', 'afro', 'santa', 'atv', 'brute'], boss: 'chief' },
  { name: '구름다리', theme: 'bridge', pool: ['baseball', 'pumpkin', 'afro', 'santa', 'atv', 'brute'], boss: 'ufo' },
];

export const STAGE_COUNT = WORLDS.length * STAGES_PER_WORLD;

export interface Spawn { t: number; zombie: ZombieLook; lane: number }
export interface WaveDef { duration: number; spawns: Spawn[]; label?: string }
export interface StageDef {
  index: number;
  world: number;
  stage: number;
  label: string;
  theme: Theme;
  enemyBaseHp: number;
  hpMul: number;
  atkMul: number;
  boss: ZombieLook | null;
  clearBonus: number;
  superFood: number;
  waves: WaveDef[];
}

/** 난이도 곡선 */
export const CURVE = {
  world: 1.5,
  stage: 0.042,
  atkWorld: 1.42,
  /** 슈퍼히어로가 열린 뒤(6월드~)의 완만한 증가율 */
  lateWorld: 1.34,
  lateAtk: 1.27,
  baseHp: 900,
  waveSec: 13,
};

/** 같은 스테이지는 항상 같은 웨이브가 나오도록 하는 시드 난수 */
function rng(seed: number): () => number {
  let s = (seed * 2654435761) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeStage(index: number): StageDef {
  const w = Math.floor(index / STAGES_PER_WORLD);
  const s = index % STAGES_PER_WORLD;
  const world = WORLDS[w]!;
  const rand = rng(index + 1);
  const isBoss = s === STAGES_PER_WORLD - 1;
  // 스테이지가 진행될수록 등장 종류가 늘어남
  const pool = world.pool.slice(0, Math.max(1, Math.ceil(((s + 2) / 9) * world.pool.length)));
  const count = 5 + Math.floor(s / 3) + (isBoss ? 1 : 0);
  const waves: WaveDef[] = [];

  for (let i = 0; i < count; i++) {
    let budget = 1.8 + s * 0.42 + i * (0.8 + s * 0.09) + w * 1.1;
    const spawns: Spawn[] = [];
    // 방패 경찰이 4라인을 동시에 막는 벽
    const wall = (s >= 7 || w >= 3) && i > 1 && i % 3 === 2;
    if (wall) for (let l = 0; l < LANES; l++) spawns.push({ t: 1, zombie: 'shield', lane: l });
    const picks: ZombieLook[] = [];
    while (budget > 0.6 && picks.length < 16) {
      const options = pool.filter((p) => ZOMBIES[p].budget <= Math.max(budget, 1.7));
      const pick = options.length ? options[Math.floor(rand() * options.length)]! : pool[0]!;
      picks.push(pick);
      budget -= ZOMBIES[pick].budget;
    }
    picks.forEach((zombie, k) => spawns.push({ t: (k / picks.length) * CURVE.waveSec * 0.8 + rand(), zombie, lane: Math.floor(rand() * LANES) }));
    waves.push({ duration: CURVE.waveSec, spawns, label: wall ? '방패 부대 접근' : undefined });
  }

  const early = Math.min(w, 5);
  const late = Math.max(0, w - 5);
  const hpMul = CURVE.world ** early * CURVE.lateWorld ** late * (1 + CURVE.stage * s);
  return {
    index, world: w, stage: s, label: `${w + 1}-${s + 1}`, theme: world.theme,
    enemyBaseHp: Math.round((CURVE.baseHp * hpMul * (1 + s * 0.06)) / 10) * 10,
    hpMul,
    atkMul: CURVE.atkWorld ** early * CURVE.lateAtk ** late * (1 + CURVE.stage * s),
    boss: isBoss ? world.boss : null,
    clearBonus: Math.round(110 * 1.42 ** w * (1 + s * 0.12)),
    superFood: isBoss ? 10 + w * 4 : w >= 5 ? 3 : 0,
    waves,
  };
}

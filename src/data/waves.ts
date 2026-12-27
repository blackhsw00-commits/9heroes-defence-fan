import type { EnemyId } from './enemies';

export interface SpawnGroup {
  enemy: EnemyId;
  count: number;
  /** 그룹 내 소환 간격(초) */
  interval: number;
  /** 웨이브 시작 후 지연(초) */
  delay?: number;
}

export interface WaveDef {
  /** 다음 웨이브까지의 시간(초) */
  duration: number;
  groups: SpawnGroup[];
}

export interface StageDef {
  name: string;
  theme: 'meadow' | 'canyon' | 'snow' | 'dusk' | 'inferno';
  enemyBaseHp: number;
  hpMul: number;
  atkMul: number;
  boss: EnemyId;
  waves: WaveDef[];
  /** 마지막 웨이브 이후 반복되는 증원 */
  reinforcement: SpawnGroup[];
}

const g = (enemy: EnemyId, count: number, interval = 1.2, delay = 0): SpawnGroup => ({ enemy, count, interval, delay });

/** 보스는 각 스테이지 마지막 웨이브(또는 적 성 HP 50%)에 1회 출현합니다. */
export const STAGES: readonly StageDef[] = [
  {
    name: '초원의 관문', theme: 'meadow', enemyBaseHp: 6500, hpMul: 0.9, atkMul: 0.9, boss: 'ogre',
    waves: [
      { duration: 15, groups: [g('goblin', 3, 2)] },
      { duration: 16, groups: [g('goblin', 5, 1.4)] },
      { duration: 18, groups: [g('goblin', 4), g('skeleton', 2, 2, 3)] },
      { duration: 20, groups: [g('wolf', 2, 2), g('goblin', 5, 1.2, 3)] },
      { duration: 22, groups: [g('goblin', 5), g('skeleton', 3, 1.5, 4)] },
    ],
    reinforcement: [g('goblin', 4), g('skeleton', 1, 1, 3)],
  },
  {
    name: '붉은 협곡', theme: 'canyon', enemyBaseHp: 9500, hpMul: 1.1, atkMul: 1.1, boss: 'ogre',
    waves: [
      { duration: 14, groups: [g('goblin', 5, 1.4)] },
      { duration: 16, groups: [g('goblin', 4), g('skeleton', 3, 1.5, 3)] },
      { duration: 18, groups: [g('orc', 1), g('goblin', 5, 1.2, 2)] },
      { duration: 18, groups: [g('wolf', 4, 1.5), g('skeleton', 3, 1.5, 4)] },
      { duration: 20, groups: [g('orc', 2, 4), g('skeleton', 4, 1.5, 4)] },
      { duration: 22, groups: [g('goblin', 6, 1), g('warlock', 2, 3, 5)] },
    ],
    reinforcement: [g('goblin', 4), g('skeleton', 2, 1, 3), g('orc', 1, 1, 5)],
  },
  {
    name: '서리 고개', theme: 'snow', enemyBaseHp: 13000, hpMul: 1.35, atkMul: 1.25, boss: 'blackknight',
    waves: [
      { duration: 14, groups: [g('goblin', 6, 1.1)] },
      { duration: 16, groups: [g('wolf', 4, 1.2), g('skeleton', 3, 1.5, 4)] },
      { duration: 18, groups: [g('orc', 2, 3), g('warlock', 2, 3, 4)] },
      { duration: 18, groups: [g('goblin', 8, 0.8), g('skeleton', 4, 1.2, 3)] },
      { duration: 20, groups: [g('orc', 3, 3), g('wolf', 4, 1, 5)] },
      { duration: 22, groups: [g('goblin', 6, 1), g('warlock', 3, 2, 3), g('orc', 1, 1, 6)] },
    ],
    reinforcement: [g('goblin', 4), g('skeleton', 2, 1, 2), g('orc', 1, 1, 5), g('wolf', 2, 1, 7)],
  },
  {
    name: '황혼의 폐허', theme: 'dusk', enemyBaseHp: 17000, hpMul: 1.6, atkMul: 1.4, boss: 'blackknight',
    waves: [
      { duration: 14, groups: [g('goblin', 6, 1), g('skeleton', 2, 1.5, 4)] },
      { duration: 16, groups: [g('wolf', 6, 1)] },
      { duration: 18, groups: [g('orc', 3, 2.5), g('skeleton', 4, 1.2, 4)] },
      { duration: 18, groups: [g('goblin', 8, 0.7), g('warlock', 3, 2, 3)] },
      { duration: 20, groups: [g('orc', 3, 2.5), g('warlock', 3, 2, 4)] },
      { duration: 20, groups: [g('wolf', 6, 0.8), g('skeleton', 5, 1, 3)] },
      { duration: 22, groups: [g('orc', 3, 2.5), g('goblin', 8, 0.8, 3)] },
    ],
    reinforcement: [g('goblin', 5, 1), g('warlock', 2, 1.5, 3), g('orc', 2, 2, 4)],
  },
  {
    name: '마룡의 옥좌', theme: 'inferno', enemyBaseHp: 22000, hpMul: 1.9, atkMul: 1.6, boss: 'dragon',
    waves: [
      { duration: 14, groups: [g('goblin', 8, 0.8)] },
      { duration: 16, groups: [g('wolf', 5, 1), g('skeleton', 4, 1.2, 3)] },
      { duration: 18, groups: [g('orc', 3, 2.5), g('warlock', 3, 2, 4)] },
      { duration: 18, groups: [g('goblin', 8, 0.7), g('wolf', 5, 1, 4)] },
      { duration: 20, groups: [g('orc', 4, 2), g('skeleton', 5, 1, 4)] },
      { duration: 20, groups: [g('warlock', 4, 1.6), g('goblin', 8, 0.7, 2)] },
      { duration: 22, groups: [g('orc', 4, 2), g('wolf', 6, 0.8, 4)] },
      { duration: 24, groups: [g('goblin', 8, 0.8), g('warlock', 3, 2, 4)] },
    ],
    reinforcement: [g('goblin', 5, 1), g('warlock', 2, 1.5, 2), g('orc', 2, 2, 4), g('wolf', 3, 1, 7)],
  },
];

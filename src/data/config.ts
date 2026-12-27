/** 전역 규칙 수치 */
export const CONFIG = {
  world: {
    width: 1600,
    allyBaseX: 130,
    enemyBaseX: 1470,
  },
  cost: {
    max: 10,
    start: 4,
    regenPerSec: 0.62,
  },
  allyBaseHp: 3000,
  /** 마지막 웨이브 이후 증원 반복 간격(초) */
  reinforceInterval: 13,
  /** 적 성 체력이 이 비율 이하가 되면 아직 안 나온 보스가 즉시 출현 */
  bossCastleTrigger: 0.5,
} as const;

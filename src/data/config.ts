import type { Armor } from './types';

export const LANES = 4;
export const LANE_H = 56;

export const FIELD = {
  width: 1400,
  allyBaseX: 165,
  enemyBaseX: 1235,
  /** 생쥐 수비대 위치 */
  guardX: 205,
};

/** 방어 타입별 받는 피해 배율. 폭발·스킬은 감소분의 절반만 적용 */
export const ARMOR_MUL: Record<Armor, number> = { light: 1, medium: 0.85, heavy: 0.65, hero: 0.55 };

export const HERO_MAX_LV = 50;
export const SUPER_MAX_LV = 30;
/** 이 레벨에 도달하면 변신(총 3회) */
export const FORM_LEVELS = [5, 12, 30] as const;
/** 슈퍼히어로가 열리는 월드 */
export const SUPER_WORLD = 6;

export const formOf = (lv: number): number => FORM_LEVELS.filter((l) => lv >= l).length;
/** 레벨당 +11% 복리에 가까운 성장, 변신마다 +20% */
export const levelMul = (lv: number): number => (1 + 0.1 * (lv - 1)) * 1.022 ** (lv - 1) * 1.2 ** formOf(lv);
export const heroUpCost = (cost: number, lv: number): number => Math.round((40 + cost * 0.9) * lv ** 1.15 * 1.045 ** (lv - 1) / 5) * 5;
export const superUpCost = (lv: number): number => 5 + lv * 4;

/** 본부 강화. value(lv) 는 1레벨부터 */
export const BASE_UPGRADES = [
  { id: 'max', name: '포션 용량', desc: '생명 포션 최대치', max: 10, cost: (l: number) => 90 * l * l, value: (l: number) => [100, 200, 300, 450, 600, 800, 1000, 1300, 1600, 2000][l - 1]! },
  { id: 'regen', name: '포션 회복', desc: '초당 생명 포션 회복', max: 20, cost: (l: number) => Math.round(80 * l ** 1.75), value: (l: number) => Math.round((8 + (l - 1) * 2.6) * 10) / 10 },
  { id: 'ship', name: '해적선 체력', desc: '아군 기지 체력', max: 30, cost: (l: number) => Math.round(60 * l ** 1.6), value: (l: number) => Math.round(1200 * levelMul(l)) },
  { id: 'mouse', name: '생쥐 창병', desc: '라인 수비대 능력', max: 30, cost: (l: number) => Math.round(50 * l ** 1.6), value: (l: number) => Math.round(160 * levelMul(l)) },
] as const;

export interface SkillDef {
  id: 'burst' | 'fire' | 'meteor';
  name: string;
  desc: string;
  cooldown: number;
  dmg: number;
  /** 몇 번째 스테이지(전체 순번)를 깨면 열리는지 */
  unlockAt: number;
}
export const SKILL_MAX_LV = 30;
export const SKILLS: readonly SkillDef[] = [
  { id: 'burst', name: '섬광탄', desc: '라인 선두 좀비에게 폭발 + 기절', cooldown: 14, dmg: 90, unlockAt: 0 },
  { id: 'fire', name: '불바다', desc: '라인 전체를 4초간 태움', cooldown: 26, dmg: 55, unlockAt: 5 },
  { id: 'meteor', name: '운석', desc: '선택 라인과 이웃 라인에 거대 운석', cooldown: 45, dmg: 320, unlockAt: 13 },
];
export const skillUpCost = (lv: number): number => Math.round(110 * lv ** 1.7);

/** 스테이지를 이만큼 깨면 열리는 히어로 (순서 = 카드 순서) */
export const HERO_UNLOCK = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

import { BASE_UPGRADES, HERO_UNLOCK, SKILLS, SUPER_WORLD } from '../data/config';
import { HEROES, SUPERS } from '../data/heroes';
import { STAGE_COUNT, STAGES_PER_WORLD } from '../data/waves';

export interface SaveData {
  /** 깬 스테이지 수(= 다음에 도전할 스테이지 순번) */
  cleared: number;
  food: number;
  superFood: number;
  heroLv: number[];
  superLv: number[];
  skillLv: number[];
  baseLv: number[];
  superPick: number[];
}

const KEY = '9heroes.save.v2';

export function newSave(): SaveData {
  return {
    cleared: 0, food: 0, superFood: 0,
    heroLv: HEROES.map(() => 1), superLv: SUPERS.map(() => 1), skillLv: SKILLS.map(() => 1), baseLv: BASE_UPGRADES.map(() => 1),
    superPick: [0, 6, 8],
  };
}

const num = (v: unknown, lo: number, hi: number, d: number): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.floor(v))) : d);
const list = (v: unknown, d: number[], hi: number): number[] => d.map((x, i) => num(Array.isArray(v) ? v[i] : undefined, 1, hi, x));

export function loadSave(): SaveData {
  const d = newSave();
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<SaveData> | null;
    if (!raw) return d;
    const pick = Array.isArray(raw.superPick) ? [...new Set(raw.superPick)].filter((i) => Number.isInteger(i) && i >= 0 && i < SUPERS.length).slice(0, 3) : d.superPick;
    return {
      cleared: num(raw.cleared, 0, STAGE_COUNT, 0),
      food: num(raw.food, 0, 1e9, 0),
      superFood: num(raw.superFood, 0, 1e9, 0),
      heroLv: list(raw.heroLv, d.heroLv, 50),
      superLv: list(raw.superLv, d.superLv, 30),
      skillLv: list(raw.skillLv, d.skillLv, 30),
      baseLv: BASE_UPGRADES.map((b, i) => num(raw.baseLv?.[i], 1, b.max, 1)),
      superPick: pick,
    };
  } catch {
    return d;
  }
}

export function writeSave(s: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* 저장 불가 환경에서는 무시 */
  }
}

export const heroOpen = (s: SaveData, i: number, cheat: boolean): boolean => cheat || s.cleared >= HERO_UNLOCK[i]!;
export const skillOpen = (s: SaveData, i: number, cheat: boolean): boolean => cheat || s.cleared >= SKILLS[i]!.unlockAt;
export const superOpen = (s: SaveData, cheat: boolean): boolean => cheat || s.cleared >= (SUPER_WORLD - 1) * STAGES_PER_WORLD;

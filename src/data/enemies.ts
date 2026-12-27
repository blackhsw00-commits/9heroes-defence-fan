import type { EnemyDef } from './types';

export type EnemyId =
  | 'goblin' | 'skeleton' | 'wolf' | 'warlock' | 'orc'
  | 'ogre' | 'blackknight' | 'dragon';

/** 적 기본 능력치. 스테이지 배율(waves.ts)이 HP/공격력에 곱해집니다. */
export const ENEMIES: Readonly<Record<EnemyId, EnemyDef>> = {
  goblin: {
    id: 'goblin', name: '고블린', look: 'goblin', bounty: 0.15,
    hp: 170, atk: 16, def: 0, attackInterval: 0.9, range: 14, speed: 60,
    radius: 13, size: 0.88, resist: 0,
    attack: { kind: 'single' },
  },
  skeleton: {
    id: 'skeleton', name: '해골 궁병', look: 'skeleton', bounty: 0.2,
    hp: 140, atk: 24, def: 0, attackInterval: 1.4, range: 225, speed: 50,
    radius: 13, size: 0.95, resist: 0,
    attack: { kind: 'projectile', projectile: 'bone', projectileSpeed: 480 },
  },
  wolf: {
    id: 'wolf', name: '늑대 돌격병', look: 'wolf', bounty: 0.25,
    hp: 280, atk: 30, def: 5, attackInterval: 0.7, range: 14, speed: 145,
    radius: 20, size: 0.95, resist: 0.1,
    attack: { kind: 'single' },
  },
  warlock: {
    id: 'warlock', name: '암흑 마법사', look: 'warlock', bounty: 0.35,
    hp: 270, atk: 44, def: 0, attackInterval: 2.2, range: 245, speed: 46,
    radius: 14, size: 1, resist: 0,
    attack: { kind: 'projectile', projectile: 'dark', projectileSpeed: 340, splash: 70 },
  },
  orc: {
    id: 'orc', name: '중갑 오크', look: 'orc', bounty: 0.5,
    hp: 950, atk: 48, def: 50, attackInterval: 1.5, range: 18, speed: 38,
    radius: 20, size: 1.2, resist: 0.5,
    attack: { kind: 'single', knockback: 10 },
  },
  ogre: {
    id: 'ogre', name: '오우거 대장', look: 'ogre', bounty: 2, boss: true,
    hp: 4200, atk: 105, def: 20, attackInterval: 1.8, range: 40, speed: 32,
    radius: 34, size: 1.7, resist: 0.8,
    attack: { kind: 'cleave', fx: 'slash', knockback: 15 },
    skill: { type: 'quake', every: 3, mult: 1.5, radius: 150, stun: 0.6, knockback: 70 },
  },
  blackknight: {
    id: 'blackknight', name: '흑기사 군주', look: 'blackknight', bounty: 2.5, boss: true,
    hp: 5600, atk: 135, def: 45, attackInterval: 1.4, range: 55, speed: 38,
    radius: 28, size: 1.65, resist: 0.85,
    attack: { kind: 'cleave', fx: 'slash', knockback: 12 },
    skill: { type: 'quake', every: 4, mult: 1.8, radius: 170, stun: 0.8, knockback: 60 },
  },
  dragon: {
    id: 'dragon', name: '마룡 그라토스', look: 'dragon', bounty: 3, boss: true,
    hp: 9000, atk: 150, def: 40, attackInterval: 1.9, range: 170, speed: 30,
    radius: 52, size: 1.75, resist: 0.92,
    attack: { kind: 'cleave', fx: 'breath', burn: { dps: 0.12, duration: 3 } },
    skill: { type: 'quake', every: 4, mult: 1.6, radius: 230, stun: 1, knockback: 110 },
  },
};

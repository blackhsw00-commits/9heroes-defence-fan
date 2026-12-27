import type { ZombieDef, ZombieLook } from './types';

const z = (d: Partial<ZombieDef> & Pick<ZombieDef, 'look' | 'name' | 'hp' | 'atk' | 'food' | 'budget' | 'speed'>): ZombieDef => ({
  id: d.look, armor: 'light', type: 'melee', interval: 1, range: 9, body: 13, size: 1, resist: 0, attack: { kind: 'melee' }, ...d,
});

/** 1월드 1스테이지 기준 능력치. 스테이지 배율이 곱해짐 */
export const ZOMBIES: Readonly<Record<ZombieLook, ZombieDef>> = {
  walker: z({ look: 'walker', name: '좀비', hp: 68, atk: 9, speed: 27, food: 7, budget: 1 }),
  doctor: z({ look: 'doctor', name: '의사 좀비', hp: 115, atk: 14, speed: 38, food: 10, budget: 1.7 }),
  archer: z({ look: 'archer', name: '양궁 좀비', hp: 85, atk: 14, speed: 27, interval: 1.6, range: 205, type: 'range', attack: { kind: 'shot', projectile: 'arrow', speed: 420 }, food: 12, budget: 2.1 }),
  baseball: z({ look: 'baseball', name: '야구 좀비', hp: 290, atk: 27, speed: 31, interval: 1.2, armor: 'medium', size: 1.15, body: 16, resist: 0.2, attack: { kind: 'melee', knockback: 14 }, food: 18, budget: 3.6 }),
  shield: z({ look: 'shield', name: '방패 경찰 좀비', hp: 480, atk: 9, speed: 22, interval: 1.4, armor: 'heavy', size: 1.05, body: 15, resist: 0.6, food: 20, budget: 3.6 }),
  chef: z({ look: 'chef', name: '요리사 좀비', hp: 230, atk: 36, speed: 42, interval: 0.9, size: 1.08, food: 18, budget: 3.6 }),
  pumpkin: z({ look: 'pumpkin', name: '호박 외발이', hp: 140, atk: 22, speed: 96, interval: 0.8, food: 15, budget: 2.9 }),
  afro: z({ look: 'afro', name: '아프로 좀비', hp: 640, atk: 42, speed: 29, interval: 1.1, armor: 'medium', size: 1.25, body: 18, resist: 0.3, attack: { kind: 'cleave' }, food: 28, budget: 6 }),
  santa: z({ look: 'santa', name: '산타 바주카', hp: 260, atk: 44, speed: 26, interval: 2.4, range: 245, type: 'range', size: 1.1, attack: { kind: 'splash', projectile: 'rocket', speed: 330, radius: 48 }, food: 28, budget: 5.6 }),
  atv: z({ look: 'atv', name: '사륜차 좀비', hp: 520, atk: 46, speed: 112, interval: 0.9, armor: 'medium', size: 1.15, body: 25, resist: 0.4, food: 32, budget: 6.6 }),
  brute: z({ look: 'brute', name: '거구 좀비', hp: 1400, atk: 82, speed: 23, interval: 1.6, armor: 'heavy', size: 1.45, body: 24, resist: 0.7, attack: { kind: 'cleave', knockback: 24 }, food: 48, budget: 9.5 }),

  baby: z({ look: 'baby', name: '초록 거인 좀비', hp: 2300, atk: 70, speed: 17, interval: 1.7, armor: 'medium', range: 24, size: 2.5, body: 48, resist: 0.9, attack: { kind: 'cleave', knockback: 40 }, food: 160, budget: 0, boss: true }),
  knight: z({ look: 'knight', name: '철갑 기사 좀비', hp: 2700, atk: 88, speed: 18, interval: 1.5, armor: 'heavy', range: 34, size: 2.4, body: 42, resist: 0.92, attack: { kind: 'cleave', knockback: 30 }, food: 200, budget: 0, boss: true }),
  chief: z({ look: 'chief', name: '경찰서장 좀비', hp: 3000, atk: 84, speed: 18, interval: 1.9, armor: 'medium', range: 270, type: 'range', size: 2.4, body: 42, resist: 0.92, attack: { kind: 'splash', projectile: 'rocket', speed: 380, radius: 80, knockback: 24 }, food: 220, budget: 0, boss: true }),
  ufo: z({ look: 'ufo', name: 'UFO 우주인 좀비', hp: 3300, atk: 78, speed: 20, interval: 1.2, armor: 'medium', range: 250, type: 'air', size: 2.3, body: 50, resist: 0.95, attack: { kind: 'pierce', projectile: 'laser', speed: 620 }, food: 260, budget: 0, boss: true }),
};

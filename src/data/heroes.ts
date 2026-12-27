import type { HeroDef } from './types';

/**
 * 1~10코스트 영웅 데이터. 밸런스 조정은 이 파일만 수정하면 됩니다.
 * (순서 = 코스트 = 카드 순서 = 단축키 1~9, 0)
 */
export const HEROES: readonly HeroDef[] = [
  {
    id: 'soldier', name: '경보병', look: 'soldier', cost: 1, cooldown: 2.2,
    role: 'vanguard', roleName: '전위', color: '#6fbf5b',
    desc: '싸고 빠르게 뽑는 초반 전선 유지병',
    hp: 230, atk: 20, def: 5, attackInterval: 0.8, range: 14, speed: 82,
    radius: 14, size: 0.95, resist: 0,
    attack: { kind: 'single' },
  },
  {
    id: 'archer', name: '궁수', look: 'archer', cost: 2, cooldown: 3.5,
    role: 'ranged', roleName: '사수', color: '#3fa796',
    desc: '후방 단일 딜러. 4번째 화살마다 강화 사격',
    hp: 170, atk: 33, def: 0, attackInterval: 1.05, range: 250, speed: 64,
    radius: 13, size: 0.95, resist: 0,
    attack: { kind: 'projectile', projectile: 'arrow', projectileSpeed: 620 },
    skill: { type: 'powerShot', every: 4, mult: 2 },
  },
  {
    id: 'shield', name: '방패기사', look: 'shield', cost: 3, cooldown: 7,
    role: 'tank', roleName: '탱커', color: '#7f93b2',
    desc: '전선을 버티는 벽. 투사체 피해 40% 감소',
    hp: 980, atk: 24, def: 45, attackInterval: 1.2, range: 14, speed: 58,
    radius: 17, size: 1.08, resist: 0.5,
    attack: { kind: 'single', knockback: 6 },
    skill: { type: 'guard', projectileReduction: 0.4 },
  },
  {
    id: 'priest', name: '성직자', look: 'priest', cost: 4, cooldown: 9,
    role: 'healer', roleName: '힐러', color: '#f0d98a',
    desc: '가장 다친 아군을 지속 회복',
    hp: 340, atk: 30, def: 5, attackInterval: 1.4, range: 230, speed: 62,
    radius: 14, size: 0.98, resist: 0,
    attack: { kind: 'heal', healRatio: 2.4, projectile: 'holy', projectileSpeed: 420 },
  },
  {
    id: 'pyro', name: '화염술사', look: 'pyro', cost: 5, cooldown: 9,
    role: 'mage', roleName: '광역 딜러', color: '#e8553a',
    desc: '폭발 화염구로 무리를 태움',
    hp: 330, atk: 72, def: 0, attackInterval: 1.8, range: 270, speed: 58,
    radius: 14, size: 1, resist: 0,
    attack: {
      kind: 'projectile', projectile: 'fire', projectileSpeed: 400, splash: 85,
      burn: { dps: 0.15, duration: 3 },
    },
  },
  {
    id: 'assassin', name: '암살자', look: 'assassin', cost: 6, cooldown: 11,
    role: 'assassin', roleName: '돌격 폭딜', color: '#8a5bd1',
    desc: '첫 타격 3배 기습. 처치 시 기습 재장전',
    hp: 780, atk: 118, def: 15, attackInterval: 0.7, range: 16, speed: 140,
    radius: 14, size: 1, resist: 0.2,
    attack: { kind: 'single' },
    skill: { type: 'ambush', mult: 3 },
  },
  {
    id: 'cryo', name: '빙결술사', look: 'cryo', cost: 7, cooldown: 14,
    role: 'control', roleName: 'CC 서포터', color: '#5cb8ee',
    desc: '광역 둔화. 4번째 시전마다 빙결',
    hp: 520, atk: 78, def: 5, attackInterval: 1.8, range: 285, speed: 58,
    radius: 14, size: 1.02, resist: 0,
    attack: {
      kind: 'projectile', projectile: 'ice', projectileSpeed: 420, splash: 125,
      slow: { move: 0.45, attack: 0.35, duration: 2.6 },
    },
    skill: { type: 'deepFreeze', every: 4, stun: 1.1 },
  },
  {
    id: 'dragoon', name: '용기사', look: 'dragoon', cost: 8, cooldown: 18,
    role: 'dragon', roleName: '광역 브루저', color: '#d8433f',
    desc: '비룡의 브레스로 전방 전체를 휩쓺',
    hp: 1800, atk: 135, def: 28, attackInterval: 1.5, range: 150, speed: 72,
    radius: 26, size: 1.12, resist: 0.6,
    attack: { kind: 'cleave', fx: 'breath', burn: { dps: 0.15, duration: 3 } },
  },
  {
    id: 'archangel', name: '대천사', look: 'archangel', cost: 9, cooldown: 24,
    role: 'paragon', roleName: '올라운더', color: '#ffd45c',
    desc: '4번째 공격마다 광역 피해+아군 회복',
    hp: 2900, atk: 185, def: 42, attackInterval: 1.1, range: 60, speed: 68,
    radius: 22, size: 1.25, resist: 0.7,
    attack: { kind: 'cleave', fx: 'slash' },
    skill: { type: 'holyNova', every: 4, mult: 1.6, radius: 190, healRatio: 1.1 },
  },
  {
    id: 'biho', name: '비호', look: 'biho', cost: 10, cooldown: 30,
    role: 'biho', roleName: '급습 딜탱', color: '#ffb52e',
    desc: '적 최전방에 급강하. 포효 후 재강하',
    hp: 3300, atk: 150, def: 45, attackInterval: 0.95, range: 75, speed: 84,
    radius: 30, size: 1.2, resist: 0.85,
    attack: { kind: 'cleave', fx: 'claw', knockback: 8 },
    skill: {
      type: 'biho',
      entry: { duration: 0.6, radius: 210, mult: 2.4, knockback: 130, stun: 1.5 },
      leap: {
        interval: 10, hpTrigger: 0.5, hpRearm: 0.65, minGap: 4,
        rise: 0.3, hover: 0.4, dive: 0.3, reach: 420,
      },
      roar: { radius: 340, slow: { move: 0.3, attack: 0.3, duration: 3 } },
      slam: { radius: 180, mult: 1.8, knockback: 60, shieldRatio: 0.15 },
    },
  },
];

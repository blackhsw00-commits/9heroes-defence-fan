import type { HeroDef, SuperDef } from './types';

/**
 * 1~9번 슬롯의 비용은 원작 화면에서 확인한 값입니다(15·30·50·70·100·140·190·250·300).
 * HP·공격력 등 세부 수치는 공개 자료가 없어 새로 정했습니다. 10번 슬롯이 신규 영웅 비호입니다.
 */
export const HEROES: readonly HeroDef[] = [
  {
    id: 'cat', name: '샴고양이', look: 'cat', cost: 15, cooldown: 1.8, desc: '값싼 근접 병사. 초반 라인을 메운다',
    forms: ['몽둥이 샴고양이', '도끼 샴고양이', '해적 샴고양이', '황금 샴고양이'],
    hp: 95, atk: 14, armor: 'light', type: 'melee', interval: 0.8, range: 10, speed: 58, body: 13, size: 1, resist: 0,
    attack: { kind: 'melee' },
  },
  {
    id: 'rooster', name: '수탉', look: 'rooster', cost: 30, cooldown: 2.8, desc: '긴 창으로 찌르는 튼튼한 전사',
    forms: ['죽창 수탉', '장검 수탉', '사무라이 수탉', '봉황 수탉'],
    hp: 215, atk: 23, armor: 'medium', type: 'melee', interval: 1, range: 26, speed: 52, body: 16, size: 1.02, resist: 0.1,
    attack: { kind: 'melee' },
  },
  {
    id: 'fox', name: '여우', look: 'fox', cost: 50, cooldown: 4, desc: '뒤에서 쏘는 원거리 총잡이',
    forms: ['권총 여우', '쌍권총 여우', '황야의 여우', '황금총 여우'],
    hp: 125, atk: 27, armor: 'light', type: 'range', interval: 1.05, range: 235, speed: 50, body: 14, size: 1, resist: 0,
    attack: { kind: 'shot', projectile: 'bullet', speed: 620 },
  },
  {
    id: 'boar', name: '멧돼지', look: 'boar', cost: 70, cooldown: 6, desc: '망치로 여럿을 밀쳐내는 방패막이',
    forms: ['통나무 멧돼지', '돌망치 멧돼지', '철퇴 멧돼지', '흑철 멧돼지'],
    hp: 680, atk: 40, armor: 'heavy', type: 'melee', interval: 1.7, range: 22, speed: 38, body: 22, size: 1.08, resist: 0.5,
    attack: { kind: 'cleave', knockback: 26 },
  },
  {
    id: 'goose', name: '거위', look: 'goose', cost: 100, cooldown: 8, desc: '창을 겨누고 돌격. 첫 타격 3배',
    forms: ['돌격 거위', '창기병 거위', '기사 거위', '백조 기사'],
    hp: 430, atk: 82, armor: 'medium', type: 'melee', interval: 1.05, range: 34, speed: 112, body: 16, size: 1.05, resist: 0.2,
    attack: { kind: 'melee', knockback: 10 }, charge: 3,
  },
  {
    id: 'raccoon', name: '너구리', look: 'raccoon', cost: 140, cooldown: 10, desc: '라인을 꿰뚫는 전격포',
    forms: ['발명가 너구리', '전격 너구리', '플라즈마 너구리', '번개왕 너구리'],
    hp: 330, atk: 74, armor: 'light', type: 'range', interval: 1.5, range: 215, speed: 46, body: 16, size: 1.05, resist: 0.1,
    attack: { kind: 'pierce', projectile: 'bolt', speed: 560 },
  },
  {
    id: 'bear', name: '분홍곰', look: 'bear', cost: 190, cooldown: 14, desc: '맨주먹 광역 타격. 라인의 기둥',
    forms: ['앞치마 곰', '레슬러 곰', '챔피언 곰', '가면 곰'],
    hp: 1900, atk: 105, armor: 'heavy', type: 'melee', interval: 1.25, range: 28, speed: 42, body: 27, size: 1.2, resist: 0.6,
    attack: { kind: 'cleave', knockback: 16 },
  },
  {
    id: 'frog', name: '개구리 대포', look: 'frog', cost: 250, cooldown: 18, desc: '이웃 라인까지 터지는 장거리 포격',
    forms: ['개구리 대포', '강철 대포', '쌍발 대포', '에메랄드 대포'],
    hp: 620, atk: 190, armor: 'medium', type: 'range', interval: 2.7, range: 390, speed: 28, body: 28, size: 1.15, resist: 0.5,
    attack: { kind: 'splash', projectile: 'cannonball', speed: 430, radius: 88, knockback: 18 },
  },
  {
    id: 'dragon', name: '백룡', look: 'dragon', cost: 300, cooldown: 22, desc: '공중 유닛. 근접 좀비가 때릴 수 없다',
    forms: ['새끼 백룡', '백룡', '빙룡', '비취룡'],
    hp: 1250, atk: 150, armor: 'medium', type: 'air', interval: 1.3, range: 165, speed: 54, body: 24, size: 1.15, resist: 0.7,
    attack: { kind: 'splash', projectile: 'breath', speed: 380, radius: 62 },
  },
  {
    id: 'biho', name: '비호', look: 'biho', cost: 400, cooldown: 30, desc: '선두 좀비에게 급강하. 포효 후 재강하',
    forms: ['비호', '전장의 비호', '백호', '금강 비호'],
    hp: 2700, atk: 135, armor: 'hero', type: 'melee', interval: 0.95, range: 48, speed: 62, body: 28, size: 1.02, resist: 0.85,
    attack: { kind: 'cleave', knockback: 8 },
    biho: {
      entry: { duration: 0.6, radius: 150, mult: 2.4, knockback: 120, stun: 1.5 },
      leap: { interval: 10, hpTrigger: 0.5, hpRearm: 0.65, minGap: 4, rise: 0.3, hover: 0.4, dive: 0.3, reach: 380 },
      roar: { radius: 260, slow: { move: 0.3, attack: 0.3, duration: 3 } },
      slam: { radius: 135, mult: 1.8, knockback: 55, shieldRatio: 0.15 },
    },
  },
];

const sup = (d: Omit<SuperDef, 'armor' | 'type' | 'resist'> & Partial<SuperDef>): SuperDef => ({ armor: 'hero', type: 'melee', resist: 0.85, ...d });

/** 슈퍼히어로 9종. 전투마다 3명까지 데려가 한 번씩 부를 수 있음 */
export const SUPERS: readonly SuperDef[] = [
  sup({ id: 's-cat', name: '흑표 대장', look: 'cat', hp: 3200, atk: 190, interval: 0.6, range: 22, speed: 95, body: 20, size: 1.7, attack: { kind: 'cleave' }, quote: '내 발톱은 보이지 않지.', skillName: '그림자 난무', burst: { every: 6, radius: 130, mult: 2.4, effect: 'stun' } }),
  sup({ id: 's-rooster', name: '펑크 수탉', look: 'rooster', hp: 4600, atk: 210, interval: 0.9, range: 40, speed: 66, body: 24, size: 1.65, attack: { kind: 'cleave' }, quote: '아침이다, 일어나!', skillName: '기상 나팔', burst: { every: 7, radius: 220, mult: 1.6, effect: 'stun' } }),
  sup({ id: 's-fox', name: '애꾸 백여우', look: 'fox', hp: 2600, atk: 230, interval: 0.55, range: 280, speed: 60, body: 20, size: 1.6, type: 'range', attack: { kind: 'pierce', projectile: 'bullet', speed: 760 }, quote: '한 발이면 충분해.', skillName: '무법자의 일격', burst: { every: 6, radius: 170, mult: 2, effect: 'knock' } }),
  sup({ id: 's-boar', name: '암흑 멧돼지', look: 'boar', hp: 8200, atk: 230, interval: 1.4, range: 34, speed: 44, body: 32, size: 1.65, attack: { kind: 'cleave', knockback: 40 }, quote: '길을 비켜라!', skillName: '대지 강타', burst: { every: 7, radius: 190, mult: 2, effect: 'knock' } }),
  sup({ id: 's-goose', name: '닌자 거위', look: 'goose', hp: 3800, atk: 320, interval: 0.8, range: 44, speed: 125, body: 22, size: 1.6, attack: { kind: 'cleave' }, charge: 3, quote: '꽥 소리도 못 낼 거다.', skillName: '일섬', burst: { every: 6, radius: 150, mult: 2.4, effect: 'stun' } }),
  sup({ id: 's-raccoon', name: '총독 너구리', look: 'raccoon', hp: 3300, atk: 310, interval: 1.1, range: 260, speed: 52, body: 24, size: 1.6, type: 'range', attack: { kind: 'pierce', projectile: 'bolt', speed: 640 }, quote: '과학의 힘을 보여주지.', skillName: '번개 폭풍', burst: { every: 7, radius: 230, mult: 1.8, effect: 'slow' } }),
  sup({ id: 's-bear', name: '보라곰 여왕', look: 'bear', hp: 9500, atk: 260, interval: 1.1, range: 38, speed: 46, body: 38, size: 1.75, attack: { kind: 'cleave', knockback: 24 }, quote: '모두 내 뒤로 와.', skillName: '치유의 포옹', burst: { every: 7, radius: 240, mult: 1.2, effect: 'heal' } }),
  sup({ id: 's-frog', name: '황금 개구리', look: 'frog', hp: 4200, atk: 480, interval: 2, range: 430, speed: 34, body: 38, size: 1.6, type: 'range', attack: { kind: 'splash', projectile: 'cannonball', speed: 480, radius: 120, knockback: 30 }, quote: '개굴. 발사 준비 끝.', skillName: '집중 포화', burst: { every: 8, radius: 260, mult: 1.4, effect: 'burn' } }),
  sup({ id: 's-dragon', name: '홍염룡', look: 'dragon', hp: 5600, atk: 340, interval: 1.1, range: 200, speed: 62, body: 34, size: 1.7, type: 'air', attack: { kind: 'splash', projectile: 'breath', speed: 440, radius: 90 }, quote: '바비큐로 만들어 주마!', skillName: '화염 공격', burst: { every: 7, radius: 240, mult: 1.8, effect: 'burn' } }),
];

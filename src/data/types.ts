export type Team = 'ally' | 'enemy';
export type Armor = 'light' | 'medium' | 'heavy' | 'hero';
export type UnitType = 'melee' | 'range' | 'air';
export type HeroLook = 'cat' | 'rooster' | 'fox' | 'boar' | 'goose' | 'raccoon' | 'bear' | 'frog' | 'dragon' | 'biho';
export type ZombieLook =
  | 'walker' | 'doctor' | 'archer' | 'baseball' | 'shield' | 'chef' | 'pumpkin' | 'afro' | 'santa' | 'atv' | 'brute'
  | 'baby' | 'knight' | 'chief' | 'ufo';
export type Look = HeroLook | ZombieLook | 'mouse';
export type ProjectileLook = 'bullet' | 'bolt' | 'cannonball' | 'breath' | 'arrow' | 'rocket' | 'laser';

export interface Slow { move: number; attack: number; duration: number }

export interface AttackDef {
  /** melee: 단일, cleave: 사거리 내 같은 라인 전체, shot: 단일 투사체, pierce: 라인 관통, splash: 폭발(이웃 라인 포함) */
  kind: 'melee' | 'cleave' | 'shot' | 'pierce' | 'splash';
  projectile?: ProjectileLook;
  speed?: number;
  radius?: number;
  knockback?: number;
}

export interface UnitDef {
  id: string;
  name: string;
  look: Look;
  hp: number;
  atk: number;
  armor: Armor;
  type: UnitType;
  /** 공격 간격(초) */
  interval: number;
  range: number;
  speed: number;
  /** 몸통 반경 */
  body: number;
  size: number;
  /** 넉백·스턴 저항 0~1 */
  resist: number;
  attack: AttackDef;
  /** 돌격: 첫 타격 배율 */
  charge?: number;
}

export interface BihoSkill {
  entry: { duration: number; radius: number; mult: number; knockback: number; stun: number };
  leap: { interval: number; hpTrigger: number; hpRearm: number; minGap: number; rise: number; hover: number; dive: number; reach: number };
  roar: { radius: number; slow: Slow };
  slam: { radius: number; mult: number; knockback: number; shieldRatio: number };
}

export interface HeroDef extends UnitDef {
  look: HeroLook;
  cost: number;
  cooldown: number;
  desc: string;
  /** 변신 단계별 이름(기본 + 3회 변신) */
  forms: readonly [string, string, string, string];
  biho?: BihoSkill;
}

export type BurstEffect = 'stun' | 'knock' | 'burn' | 'slow' | 'heal';
export interface SuperDef extends UnitDef {
  look: HeroLook;
  quote: string;
  skillName: string;
  /** 주기적으로 사용하는 고유 스킬 */
  burst: { every: number; radius: number; mult: number; effect: BurstEffect };
}

export interface ZombieDef extends UnitDef {
  look: ZombieLook;
  /** 처치 시 푸드 */
  food: number;
  /** 웨이브 생성 예산 */
  budget: number;
  /** 보스는 위아래 1라인까지 막아섬 */
  boss?: boolean;
}

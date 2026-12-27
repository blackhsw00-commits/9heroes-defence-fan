export type Team = 'ally' | 'enemy';
export type Role = 'vanguard' | 'ranged' | 'tank' | 'healer' | 'mage' | 'assassin' | 'control' | 'dragon' | 'paragon' | 'biho';
export type HeroLook =
  | 'soldier' | 'archer' | 'shield' | 'priest' | 'pyro'
  | 'assassin' | 'cryo' | 'dragoon' | 'archangel' | 'biho';
export type EnemyLook = 'goblin' | 'skeleton' | 'warlock' | 'orc' | 'wolf' | 'ogre' | 'blackknight' | 'dragon';
export type Look = HeroLook | EnemyLook;
export type ProjectileLook = 'arrow' | 'bone' | 'fire' | 'ice' | 'holy' | 'dark';

/** 둔화. move/attack 은 감소 비율(0.3 = 30% 감소) */
export interface SlowDef { move: number; attack: number; duration: number }
/** 화상. dps 는 시전자 공격력 대비 초당 계수 */
export interface BurnDef { dps: number; duration: number }

export interface AttackDef {
  /** single: 근접 단일, cleave: 전방 범위 전체, projectile: 투사체, heal: 아군 회복(대상이 없으면 약한 투사체) */
  kind: 'single' | 'cleave' | 'projectile' | 'heal';
  projectile?: ProjectileLook;
  projectileSpeed?: number;
  splash?: number;
  knockback?: number;
  slow?: SlowDef;
  burn?: BurnDef;
  /** heal 전용: 공격력 대비 회복 계수 */
  healRatio?: number;
  /** cleave 이펙트 종류 */
  fx?: 'slash' | 'claw' | 'breath';
}

export interface BihoSkill {
  type: 'biho';
  entry: { duration: number; radius: number; mult: number; knockback: number; stun: number };
  leap: {
    /** 재강하 주기(초) */
    interval: number;
    /** 이 체력 비율 이하로 떨어지는 순간에도 발동 */
    hpTrigger: number;
    /** 이 비율 이상 회복되어야 체력 조건이 다시 장전됨 */
    hpRearm: number;
    /** 연속 발동 방지 최소 간격(초) */
    minGap: number;
    /** 상승/체공/강하 시간. 합계가 무적 시간 */
    rise: number;
    hover: number;
    dive: number;
    reach: number;
  };
  roar: { radius: number; slow: SlowDef };
  slam: { radius: number; mult: number; knockback: number; shieldRatio: number };
}

export type SkillDef =
  | { type: 'powerShot'; every: number; mult: number }
  | { type: 'guard'; projectileReduction: number }
  | { type: 'ambush'; mult: number }
  | { type: 'deepFreeze'; every: number; stun: number }
  | { type: 'holyNova'; every: number; mult: number; radius: number; healRatio: number }
  | { type: 'quake'; every: number; mult: number; radius: number; stun: number; knockback: number }
  | BihoSkill;

export interface UnitDef {
  id: string;
  name: string;
  look: Look;
  hp: number;
  atk: number;
  /** 피해 배율 = 100 / (100 + def) */
  def: number;
  /** 공격 간격(초) */
  attackInterval: number;
  /** 몸통 가장자리 사이의 사거리(월드 단위) */
  range: number;
  /** 이동 속도(월드 단위/초) */
  speed: number;
  /** 몸통 반경 */
  radius: number;
  /** 그리기 배율 */
  size: number;
  /** 넉백/스턴 저항 0~1 */
  resist: number;
  attack: AttackDef;
  skill?: SkillDef;
}

export interface HeroDef extends UnitDef {
  look: HeroLook;
  cost: number;
  cooldown: number;
  role: Role;
  roleName: string;
  desc: string;
  color: string;
}

export interface EnemyDef extends UnitDef {
  look: EnemyLook;
  /** 처치 시 획득하는 보너스 코스트 */
  bounty: number;
  boss?: boolean;
}

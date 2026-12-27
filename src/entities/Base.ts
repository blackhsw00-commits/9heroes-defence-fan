import type { Team } from '../data/types';

/** 기지(해적선 / 묘비). x 는 앞면 위치 */
export class Base {
  hp: number;
  hitFlash = 0;

  constructor(readonly team: Team, readonly x: number, readonly maxHp: number) {
    this.hp = maxHp;
  }
}

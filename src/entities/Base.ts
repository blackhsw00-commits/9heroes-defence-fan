import type { Team } from '../data/types';

/** 성(기지). x 는 성벽 앞면 위치 */
export class Base {
  hp: number;
  hitFlash = 0;

  constructor(readonly team: Team, readonly x: number, readonly maxHp: number) {
    this.hp = maxHp;
  }
}

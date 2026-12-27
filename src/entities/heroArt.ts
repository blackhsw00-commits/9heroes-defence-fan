import type { HeroLook } from '../data/types';
import { E, INK, L, P, at, bend, eye, limb, muzzle, swing, thrust, wave, type Ctx, type Pose } from './art';
import { drawBiho } from './drawBiho';

/** 단계별 색: [기본, 변신1, 변신2, 변신3, 슈퍼] */
const pick = (p: Pose, ...v: string[]): string => v[Math.min(p.f, v.length - 1)]!;
const GOLD = '#ffc93c';

/** 최종 변신의 검은 눈가면 */
function mask(c: Ctx, x: number, y: number, s = 1): void {
  at(c, x, y, 0, () => P(c, 'M-10,-4 Q0,-7 11,-4 Q12,3 5,4 Q1,1 -3,4 Q-11,3 -10,-4 Z', '#2a2230', 1.4), s);
}

function legs(c: Ctx, p: Pose, x1: number, x2: number, top: number, w: number, col: string, foot: string, fw = 5): void {
  const s = p.moving ? wave(p) : 0;
  for (const [x, k] of [[x1, 1], [x2, -1]] as const) {
    const fx = x + s * k * 7;
    const fy = -2 - Math.max(0, p.moving ? wave(p, 1, k > 0 ? 0.25 : 0.75) : 0) * 4;
    limb(c, x, top, fx, fy - 1, w, col);
    E(c, fx + 2, fy, fw, 3, foot, 1.8);
  }
}

const bob = (p: Pose): number => (p.moving ? -Math.abs(wave(p)) * 2.4 : wave(p) * 0.9);

function cat(c: Ctx, p: Pose): void {
  const fur = pick(p, '#f0dcb8', '#f0dcb8', '#f5e6c8', '#ffe07a', '#4a4f78');
  const dark = pick(p, '#5b4334', '#5b4334', '#4b362c', '#8a5a1c', '#22253f');
  const vest = pick(p, '#c9a15e', '#d9b13c', '#c0392f', '#7a3fb0', '#c0392f');
  bend(c, -7, -14, -24, -10, -22, -30 + wave(p) * 4, 4, dark);
  legs(c, p, -5, 5, -13, 5.5, fur, dark);
  c.save();
  c.translate(0, bob(p));
  P(c, 'M-8,-30 Q-12,-16 -8,-9 Q0,-5 8,-9 Q12,-17 8,-30 Z', fur);
  P(c, 'M-8,-30 Q-12,-18 -9,-11 L-2,-12 L-1,-30 Z M8,-30 Q12,-18 9,-11 L4,-12 L3,-30 Z', vest, 1.8);
  L(c, 'M-9,-13 Q0,-9 9,-13', dark, 3);
  // 머리
  P(c, 'M-13,-50 L-15,-64 L-4,-56 Z M5,-57 L14,-65 L15,-51 Z', dark, 2.2);
  P(c, 'M-15,-44 Q-15,-58 0,-58 Q16,-58 16,-44 Q16,-32 1,-31 Q-15,-32 -15,-44 Z', fur);
  P(c, 'M0,-49 Q15,-53 15,-42 Q13,-33 4,-33 Q-4,-36 0,-49 Z', dark, 0);
  if (p.f === 2 || p.f === 4) P(c, 'M-15,-48 Q-12,-60 1,-60 Q15,-60 16,-49 Q0,-53 -15,-48 Z M-14,-50 L-24,-46 L-20,-54 Z', p.f === 4 ? '#c0392f' : '#2f4f9e', 2);
  if (p.f === 3) mask(c, 5, -45);
  eye(c, 2, -44, 3.6, p.f > 0, true);
  eye(c, 11, -44, 3.4, p.f > 0, true);
  P(c, 'M7,-39 L11,-39 L9,-36.5 Z', INK, 0);
  L(c, 'M9,-37 Q6,-34 4,-36 M9,-37 Q12,-34 14,-36');
  // 무기
  at(c, 6, -24, swing(p.atk), () => {
    limb(c, 0, 0, 9, 1, 4.6, fur);
    at(c, 10, 1, -0.9, () => {
      if (p.f === 0) P(c, 'M-5,-2 L12,-3 Q26,-8 27,0 Q26,8 12,3 L-5,2 Z', '#a9733c');
      else if (p.f === 1) { limb(c, -5, 0, 24, 0, 2.6, '#8a5a30'); P(c, 'M14,-2 Q12,-14 24,-15 Q30,-6 26,-1 Z', '#cfd8e6'); }
      else { P(c, 'M0,-2.5 Q20,-6 36,-13 Q30,2 0,3 Z', p.f === 3 ? GOLD : '#e4ecf7'); P(c, 'M-1,-6 L2,-6 L2,6 L-1,6 Z', GOLD, 1.6); limb(c, -8, 0, -2, 0, 2.6, '#6b2f2a'); }
    });
  });
  c.restore();
}

function rooster(c: Ctx, p: Pose): void {
  const body = pick(p, '#3c4a38', '#46584a', '#8f2f2a', '#c8362c', '#e0459a');
  const neck = pick(p, '#e58a2c', '#e58a2c', '#d9402f', '#ff6a2a', '#ff8ad0');
  const comb = pick(p, '#e0352b', '#e0352b', '#ff3b30', GOLD, '#8dff6a');
  const s = p.moving ? wave(p) * 7 : 0;
  for (const [x, k] of [[-3, 1], [5, -1]] as const) {
    limb(c, x, -14, x + s * k, -3, 2.6, '#f2b632');
    L(c, `M${x + s * k - 4},-1 L${x + s * k + 7},-1 M${x + s * k},-2 L${x + s * k + 5},-5`, '#f2b632', 2.6);
  }
  c.save();
  c.translate(0, bob(p));
  // 꽁지깃
  const t = wave(p) * 2;
  P(c, `M-12,-26 Q-34,-30 -34,${-54 + t} Q-24,-46 -20,-42 Q-26,-54 -20,${-62 + t} Q-14,-48 -8,-36 Z`, pick(p, '#26302a', '#26302a', '#3a1d38', '#8a1f4f', '#4a1f6a'));
  P(c, 'M-19,-24 Q-20,-40 0,-41 Q18,-40 18,-24 Q17,-9 0,-9 Q-16,-10 -19,-24 Z', body);
  if (p.f >= 2) { P(c, 'M-15,-34 L16,-14 L13,-10 L-18,-29 Z', '#7a4a24', 1.8); E(c, 2, -21, 3.4, 3.4, GOLD, 1.5); }
  P(c, 'M-14,-28 Q-4,-34 2,-26 Q-2,-14 -13,-17 Q-19,-22 -14,-28 Z', p.f >= 3 ? GOLD : body, 2);
  // 목과 머리
  P(c, 'M0,-34 Q0,-54 10,-57 Q22,-57 21,-45 Q22,-34 15,-28 L11,-31 L7,-26 L4,-31 Z', neck);
  P(c, p.f === 4 ? 'M4,-55 L-4,-72 L5,-66 L6,-78 L12,-68 L18,-76 L17,-56 Z' : 'M7,-56 Q4,-65 10,-64 Q12,-70 16,-64 Q22,-65 18,-55 Z', comb, 2);
  P(c, 'M20,-50 L31,-46 L20,-42 Z', '#f2b632', 2);
  P(c, 'M19,-42 Q23,-34 18,-34 Q15,-37 17,-42 Z', comb, 1.6);
  eye(c, 15, -49, 3.7, p.f > 0);
  // 창 / 장검
  at(c, 6 + thrust(p.atk) * 13, -20, 0.12, () => {
    if (p.f === 0) { limb(c, -26, 0, 30, 0, 3, '#c99a55'); P(c, 'M28,-4 L42,1 L28,4 Z', '#ecd9a8', 1.8); }
    else { limb(c, -14, 0, -1, 0, 3.4, '#4a2f24'); P(c, 'M-1,-6 L2,-6 L2,6 L-1,6 Z', GOLD, 1.6); P(c, 'M2,-3 Q26,-6 47,-1 Q28,4 2,3 Z', p.f === 3 ? '#ffe9a0' : p.f === 4 ? '#b8ffea' : '#e4ecf7'); }
    E(c, 2, 1, 4.4, 4, neck, 1.8);
  });
  c.restore();
}

function gun(c: Ctx, metal: string, long: boolean): void {
  P(c, long ? 'M0,-4 L30,-4 L30,1 L9,1 L7,8 L1,8 Z' : 'M0,-4 L19,-4 L19,1 L8,1 L6,9 L0,8 Z', metal, 2);
  L(c, long ? 'M12,-1.5 L28,-1.5' : 'M9,-1.5 L17,-1.5', 'rgba(255,255,255,.6)', 1.4);
}

function fox(c: Ctx, p: Pose): void {
  const fur = pick(p, '#ee7a2a', '#ee7a2a', '#f08c32', '#ffc83a', '#f2f4fb');
  const tip = p.f === 4 ? '#b9c6e6' : '#fff6e6';
  const w = wave(p) * 4;
  P(c, `M-7,-16 Q-24,-8 -36,${-20 + w} Q-42,${-34 + w} -30,${-38 + w} Q-22,-30 -6,-24 Z`, fur);
  P(c, `M-28,${-14 + w * 0.8} Q-40,${-20 + w} -38,${-31 + w} Q-34,${-38 + w} -30,${-38 + w} Q-33,-26 -28,${-14 + w * 0.8} Z`, tip, 1.6);
  legs(c, p, -5, 5, -14, 5, fur, '#3a2a28');
  c.save();
  c.translate(0, bob(p));
  c.rotate(0.06);
  P(c, 'M-7,-32 Q-11,-18 -7,-11 Q0,-8 7,-11 Q10,-20 7,-32 Z', fur);
  P(c, 'M0,-31 Q6,-22 3,-11 Q8,-10 8,-18 Q9,-26 6,-32 Z', tip, 0);
  if (p.f > 0) P(c, p.f === 1 ? 'M-8,-30 Q0,-26 8,-30 L9,-25 Q0,-21 -9,-25 Z' : 'M-9,-32 Q-14,-18 -11,-8 L-3,-12 L-2,-28 L4,-28 L5,-12 L11,-9 Q12,-20 8,-32 Z', pick(p, '', '#c0392f', '#8a5a34', '#5b2f86', '#26304f'), 2);
  // 머리
  P(c, 'M-10,-50 L-12,-67 L0,-57 Z M4,-58 L13,-68 L14,-52 Z', fur, 2.2);
  P(c, 'M-13,-46 Q-11,-58 2,-58 Q14,-57 17,-46 L30,-39 Q20,-31 4,-32 Q-12,-34 -13,-46 Z', fur);
  P(c, 'M3,-39 Q18,-44 29,-39 Q18,-32 6,-33 Q0,-34 3,-39 Z', tip, 0);
  E(c, 29, -39.5, 2.6, 2.2, INK, 0);
  if (p.f === 2) { P(c, 'M-17,-53 Q2,-60 22,-52 Q14,-60 12,-62 Q8,-72 0,-68 Q-8,-71 -9,-61 Z', '#a8743c', 2.2); L(c, 'M-9,-60 Q2,-65 12,-60', '#5a3620', 3); }
  if (p.f === 3) mask(c, 8, -47);
  eye(c, 5, -47, 3.6, p.f > 0);
  if (p.f === 4) { P(c, 'M9,-50 L18,-49 L16,-42 L11,-43 Z', INK, 1); L(c, 'M-12,-54 L16,-48', INK, 1.8); } else eye(c, 14, -46, 3.3, p.f > 0);
  // 총
  const kick = p.atk > 0.45 && p.atk < 0.75 ? -4 : 0;
  const metal = pick(p, '#7f8796', '#7f8796', '#a9b4c8', GOLD, '#3b4260');
  if (p.f >= 1) at(c, 2 + kick * 0.6, -28, 0, () => { limb(c, 0, 0, 13, -1, 4, fur); at(c, 14, -2, 0, () => gun(c, metal, p.f >= 2)); });
  at(c, 4 + kick, -22, 0, () => {
    limb(c, 0, 0, 14, 0, 4.4, fur);
    at(c, 15, -1, 0, () => gun(c, metal, p.f >= 2));
    if (p.atk > 0.48 && p.atk < 0.68) muzzle(c, p.f >= 2 ? 46 : 35, -3, 0.9);
  });
  c.restore();
}

function boar(c: Ctx, p: Pose): void {
  const fur = pick(p, '#5a4034', '#5a4034', '#4a3a44', '#3b3560', '#2a2433');
  const belly = pick(p, '#7a5a48', '#7a5a48', '#6a5562', '#59508a', '#4b4060');
  legs(c, p, -10, 10, -12, 8, fur, '#2a1f1e', 6);
  c.save();
  c.translate(0, bob(p) * 0.7);
  P(c, 'M-25,-28 Q-26,-52 -4,-56 Q20,-56 25,-32 Q26,-10 4,-8 Q-23,-8 -25,-28 Z', fur);
  P(c, 'M-23,-40 L-30,-48 L-19,-48 L-22,-57 L-11,-53 L-10,-62 L-2,-55 Z', '#231a1e', 1.8);
  E(c, 7, -22, 14, 11, belly, 0);
  P(c, 'M-25,-24 Q0,-14 25,-24 L25,-17 Q0,-7 -23,-17 Z', p.f >= 3 ? '#7f3fc0' : '#8a5a30', 2);
  E(c, 6, -15, 4, 4, GOLD, 1.6);
  if (p.f >= 2) for (const x of [-16, -8, 0]) P(c, `M${x},-51 L${x + 3},-60 L${x + 6},-50 Z`, '#c9d2e0', 1.6);
  // 머리
  P(c, 'M-2,-52 L-2,-64 L9,-56 Z', fur, 2.2);
  P(c, 'M0,-40 Q0,-56 16,-56 Q30,-54 32,-42 Q32,-28 16,-27 Q0,-28 0,-40 Z', fur);
  P(c, 'M22,-42 Q36,-46 38,-37 Q38,-28 26,-29 Q18,-32 22,-42 Z', pick(p, '#c98a7a', '#c98a7a', '#b77a86', '#a58ad0', '#8a5a8a'));
  E(c, 30, -37, 1.7, 2.6, INK, 0);
  E(c, 35, -36, 1.4, 2.3, INK, 0);
  P(c, 'M18,-30 Q22,-42 26,-40 Q25,-33 23,-29 Z', '#fff8e0', 1.8);
  eye(c, 14, -45, 4, true);
  // 망치
  at(c, 6, -34, swing(p.atk) * 0.95 - 0.25, () => {
    limb(c, -4, 2, 12, 0, 7, fur);
    at(c, 13, 0, -1.05, () => {
      limb(c, -10, 0, 30, 0, 3.4, '#7a5030');
      if (p.f === 0) { P(c, 'M22,-13 L42,-13 L42,13 L22,13 Z', '#b98246'); E(c, 32, -13, 10, 4, '#e6c288', 2); L(c, 'M26,-13 Q32,-11 38,-13', '#a06a34', 1.4); }
      else { P(c, 'M20,-17 L44,-17 L44,17 L20,17 Z', pick(p, '', '#9aa3b2', '#8f2f3a', '#4a3f8a', '#701f2f')); P(c, 'M20,-17 L44,-17 L44,-11 L20,-11 Z M20,11 L44,11 L44,17 L20,17 Z', p.f >= 3 ? GOLD : '#d8dfea', 2); E(c, 32, 0, 5, 5, p.f >= 3 ? '#ff5a5a' : '#e9eef6', 1.8); }
    });
  });
  c.restore();
}

function goose(c: Ctx, p: Pose): void {
  const white = pick(p, '#fbfaf4', '#fbfaf4', '#ffffff', '#ffffff', '#d9dcf2');
  const s = p.moving ? wave(p) * 9 : 0;
  for (const [x, k] of [[-5, 1], [4, -1]] as const) {
    limb(c, x, -12, x + s * k, -3, 3, '#f29a2e');
    P(c, `M${x + s * k - 3},-3 L${x + s * k + 9},-1 L${x + s * k - 3},1 Z`, '#f29a2e', 1.8);
  }
  c.save();
  c.translate(0, bob(p));
  c.rotate(p.moving ? 0.1 : 0);
  P(c, 'M-22,-26 L-34,-34 L-30,-24 L-36,-20 L-20,-14 Z', white, 2.2);
  P(c, 'M-22,-22 Q-20,-38 0,-37 Q15,-35 15,-22 Q14,-9 -2,-9 Q-19,-9 -22,-22 Z', white);
  // 긴 목
  bend(c, 7, -30, 16, -44, 8, -56, 8, white);
  if (p.f > 0) P(c, 'M0,-36 Q10,-30 17,-35 L16,-27 Q8,-23 -1,-29 Z', pick(p, '', '#3f7fd8', '#c0392f', '#7a3fb0', '#222845'), 2);
  if (p.f >= 2 && p.f < 4) P(c, 'M-20,-28 Q-34,-14 -28,2 L-12,-8 Z', pick(p, '', '', '#c0392f', '#7a3fb0'), 2);
  P(c, 'M-2,-59 Q-1,-70 10,-70 Q21,-69 21,-59 Q20,-50 9,-50 Q-1,-51 -2,-59 Z', white);
  if (p.f < 2) P(c, 'M0,-67 L-8,-74 L2,-72 L1,-80 L8,-73 L12,-79 L12,-69 Z', white, 2);
  else if (p.f < 4) { P(c, 'M-4,-58 Q-5,-73 10,-73 Q23,-72 22,-63 L10,-64 L8,-54 Z', p.f === 3 ? GOLD : '#9fabc2', 2.2); P(c, 'M2,-72 Q-8,-86 -14,-74 Q-8,-74 -4,-66 Z', '#e0352b', 1.8); }
  else { P(c, 'M-3,-65 L21,-65 L21,-58 L-3,-58 Z', '#222845', 1.8); P(c, 'M-3,-62 L-16,-68 L-14,-58 Z', '#c0392f', 1.6); }
  P(c, 'M18,-61 Q32,-61 33,-56 Q26,-51 17,-53 Z', '#f29a2e', 2);
  eye(c, 13, -60, 3.5, true);
  // 창
  at(c, 2 + thrust(p.atk) * 16, -24, p.f === 4 ? -0.05 : 0.02, () => {
    if (p.f === 4) { limb(c, -14, 0, -2, 0, 3, '#222845'); P(c, 'M-1,-3 L46,-2 L52,2 L-1,3 Z', '#c8f4ff'); }
    else {
      limb(c, -22, 0, 4, 0, 4, '#8a5a30');
      P(c, 'M4,-7 L56,0 L4,7 Z', pick(p, '#5b86d8', '#5b86d8', '#c7d0de', GOLD));
      L(c, 'M14,-5 L18,5 M26,-3.6 L30,3.6 M38,-2 L41,2', p.f >= 2 ? '#8a4ad0' : '#ffffff', 2.6);
      P(c, 'M0,-9 L6,-9 L6,9 L0,9 Z', GOLD, 1.8);
    }
    P(c, 'M-10,-6 Q2,-10 8,-1 Q0,8 -12,4 Z', white, 2);
  });
  c.restore();
}

function raccoon(c: Ctx, p: Pose): void {
  const fur = pick(p, '#6b5a50', '#6b5a50', '#7a5a44', '#b0722c', '#3d4a58');
  const cream = '#f6ead2';
  const w = wave(p) * 3;
  // 줄무늬 꼬리
  bend(c, -9, -12, -26, -8, -30, -28 + w, 11, pick(p, '#e0b860', '#e0b860', '#f0b040', GOLD, '#9ad0c0'));
  for (const k of [0.3, 0.55, 0.8]) {
    const x = -9 * (1 - k) ** 2 + 2 * k * (1 - k) * -26 - 30 * k * k;
    const y = -12 * (1 - k) ** 2 + 2 * k * (1 - k) * -8 + (-28 + w) * k * k;
    E(c, x, y, 4.4, 6.4, '#33272a', 0, k * 1.4 - 0.4);
  }
  legs(c, p, -6, 6, -11, 6.5, fur, '#33272a');
  c.save();
  c.translate(0, bob(p));
  P(c, 'M-12,-36 Q-17,-18 -11,-8 Q0,-4 11,-8 Q16,-19 11,-36 Z', fur);
  P(c, 'M-4,-34 Q-7,-18 -3,-8 Q4,-5 10,-10 Q13,-22 8,-35 Z', cream, 0);
  if (p.f >= 2) P(c, 'M-13,-34 Q0,-28 13,-34 L14,-27 Q0,-21 -15,-27 Z', pick(p, '', '', '#c0392f', '#7a3fb0', '#2f6b4a'), 2);
  P(c, 'M-12,-54 Q-18,-66 -7,-63 Z M5,-63 Q16,-68 14,-54 Z', fur, 2.2);
  P(c, 'M-15,-48 Q-14,-62 1,-62 Q16,-61 18,-49 Q17,-36 2,-35 Q-14,-36 -15,-48 Z', cream);
  P(c, 'M-15,-50 Q-13,-62 1,-62 Q15,-61 18,-50 Q8,-56 1,-53 Q-6,-56 -15,-50 Z', fur, 1.8);
  P(c, 'M-9,-49 Q0,-54 3,-47 Q8,-54 17,-49 Q17,-41 9,-42 Q4,-43 3,-45 Q0,-41 -5,-42 Q-10,-43 -9,-49 Z', '#33272a', 0);
  eye(c, -1, -47, 3.4);
  eye(c, 11, -47, 3.4);
  E(c, 7, -40, 2.4, 1.8, INK, 0);
  if (p.f === 1) { L(c, 'M-15,-55 Q2,-60 17,-55', '#7a5030', 3.4); E(c, -1, -57, 4.4, 4, '#9fe3ff', 2); E(c, 10, -57, 4.4, 4, '#9fe3ff', 2); }
  if (p.f === 4) { P(c, 'M-14,-57 L16,-57 L13,-78 L-10,-78 Z', '#2f6b4a'); P(c, 'M-20,-55 L22,-55 L22,-59 L-20,-59 Z', GOLD, 1.8); E(c, 2, -68, 4, 4, GOLD, 1.6); }
  // 전격포
  const kick = p.atk > 0.45 && p.atk < 0.8 ? -5 : 0;
  at(c, 5 + kick, -23, -0.04, () => {
    const metal = pick(p, '#a9733c', '#8f9bb0', '#6f7fa8', GOLD, '#3f8f6a');
    P(c, 'M-16,-7 L18,-7 L18,7 L-16,7 Q-21,0 -16,-7 Z', metal);
    P(c, 'M18,-10 L25,-10 L25,10 L18,10 Z', p.f >= 1 ? '#dfe6f2' : '#c99a5a', 2);
    const glow = pick(p, '#ffe36b', '#7fe0ff', '#c08aff', '#fff3a0', '#8dffce');
    for (const x of [-8, 0, 8]) E(c, x, 0, 2.7, 4.4, glow, 1.4);
    limb(c, 25, 0, 32, 0, 2.6, '#dfe6f2');
    E(c, 34, 0, 4, 4, glow, 1.8);
    if (p.atk > 0.46 && p.atk < 0.72) muzzle(c, 38, 0, 1.2, glow);
    limb(c, -6, 7, 3, 7, 4.6, fur);
  });
  c.restore();
}

function bear(c: Ctx, p: Pose): void {
  const fur = pick(p, '#f2899f', '#f2899f', '#f07a90', '#ff9a78', '#a98ac8');
  const light = pick(p, '#ffd2da', '#ffd2da', '#ffd2da', '#ffe4c8', '#ded0f0');
  legs(c, p, -11, 11, -14, 11, fur, light, 8);
  c.save();
  c.translate(0, bob(p) * 0.7);
  c.rotate(p.atk > 0 ? thrust(p.atk) * 0.08 : 0);
  const punch = thrust(p.atk) * 20;
  limb(c, -15, -42, -24 - punch * 0.4, -24, 10, fur);
  P(c, 'M-20,-50 Q-29,-26 -21,-12 Q0,-4 21,-12 Q29,-26 19,-50 Z', fur);
  E(c, 5, -24, 14, 13, light, 0);
  if (p.f === 0) P(c, 'M-9,-46 L15,-46 L20,-14 Q4,-8 -12,-13 Z M-9,-46 L-14,-50 M15,-46 L18,-50', '#ffffff', 2);
  if (p.f === 1) P(c, 'M-24,-22 Q0,-12 24,-22 L22,-13 Q0,-5 -22,-13 Z', '#3f7fd8', 2.2);
  if (p.f === 2) { P(c, 'M-24,-24 Q0,-14 24,-24 L22,-13 Q0,-3 -22,-13 Z', '#2c2836', 2.2); E(c, 6, -16, 8, 6.5, GOLD, 2); }
  if (p.f >= 3) P(c, 'M-19,-50 Q-38,-22 -34,0 L-18,-10 Z M-17,-51 Q0,-42 18,-51 L18,-44 Q0,-36 -20,-44 Z', p.f === 4 ? '#5b2f86' : '#e0452f', 2.2);
  // 머리
  E(c, -10, -78, 7, 7, fur);
  E(c, 14, -79, 7, 7, fur);
  E(c, 14, -78, 3.4, 3.4, light, 0);
  P(c, 'M-18,-62 Q-17,-81 3,-81 Q23,-80 25,-62 Q24,-45 4,-44 Q-17,-45 -18,-62 Z', fur);
  P(c, 'M6,-58 Q16,-65 25,-58 Q27,-48 16,-47 Q5,-48 6,-58 Z', light, 1.8);
  E(c, 19, -58, 4, 2.8, INK, 0);
  L(c, 'M18,-55 Q17,-51 12,-51 M18,-55 Q20,-51 23,-52');
  // 소용돌이 볼
  L(c, 'M-8,-55 Q-4,-60 -1,-55 Q-2,-50 -7,-51 Q-11,-54 -8,-59 Q-2,-63 2,-57', '#ffffff', 1.8);
  if (p.f >= 3) mask(c, 11, -66, 1.3);
  eye(c, 6, -66, 4.2, p.f > 0);
  eye(c, 18, -66, 4, p.f > 0);
  if (p.f === 4) P(c, 'M-8,-79 L-10,-94 L-2,-87 L4,-97 L10,-87 L18,-94 L16,-79 Z', GOLD, 2.2);
  // 주먹
  limb(c, 14, -42, 22 + punch, -32 + Math.min(0, -punch * 0.2), 11, fur);
  E(c, 27 + punch, -32 - punch * 0.2, 9.5, 8.5, p.f === 1 || p.f === 2 ? '#d9362c' : fur, 2.6);
  if (p.f === 0 || p.f >= 3) for (const y of [-5, 0, 5]) P(c, `M${34 + punch},${-33 + y - punch * 0.2} l6,1.6 l-6,1.6 Z`, '#ffffff', 1.3);
  c.restore();
}

function frog(c: Ctx, p: Pose): void {
  const wood = pick(p, '#b5793c', '#8f98aa', '#7a4a34', '#4a7a5a', '#c98f2a');
  const barrel = pick(p, '#4a4a55', '#5f6a80', '#3a3440', '#2f9a5a', GOLD);
  const band = pick(p, '#f2c23c', '#f2c23c', '#d8402f', '#c8ffdc', '#ffffff');
  const rec = p.atk > 0.45 && p.atk < 0.85 ? -7 * (1 - (p.atk - 0.45) / 0.4) : 0;
  const spin = p.moving ? p.c * Math.PI * 2 : 0;
  c.save();
  c.translate(rec, 0);
  // 개구리 조종석
  limb(c, -26, -20, -28, -58, 2.4, wood);
  limb(c, -4, -24, -4, -58, 2.4, wood);
  P(c, 'M-34,-58 L2,-58 L-2,-67 L-29,-67 Z', pick(p, '#f2ead8', '#d8402f', '#f2ead8', '#7fe0a0', '#d8402f'), 2.2);
  const b = wave(p) * 1.2;
  P(c, `M-26,${-26 + b} Q-29,${-46 + b} -15,${-47 + b} Q-1,${-46 + b} -4,${-26 + b} Z`, '#8fd645');
  E(c, -21, -47 + b, 5, 5, '#8fd645', 2);
  E(c, -9, -47 + b, 5, 5, '#8fd645', 2);
  eye(c, -20, -47 + b, 3.2);
  eye(c, -8, -47 + b, 3.2);
  L(c, `M-20,${-37 + b} Q-13,${-33 + b} -6,${-37 + b}`, INK, 2);
  if (p.f >= 2) L(c, `M-27,${-43 + b} Q-14,${-39 + b} -3,${-43 + b}`, '#d8402f', 3.4);
  // 수레
  P(c, 'M-36,-26 L14,-26 L20,-12 L-32,-12 Z', wood);
  L(c, 'M-33,-19 L16,-19', 'rgba(0,0,0,.35)', 1.6);
  // 포신
  const one = (y: number, s: number): void => at(c, 2, y, -0.3, () => {
    P(c, 'M-14,-11 Q-22,0 -14,11 L26,13 L26,-13 Z', barrel);
    P(c, 'M4,-12 L11,-12.5 L11,12.5 L4,12 Z', band, 1.8);
    P(c, 'M24,-15 L33,-16 L33,16 L24,15 Z', barrel);
    E(c, 33, 0, 4.5, 11, '#15121a', 2);
    if (p.atk > 0.46 && p.atk < 0.7) muzzle(c, 38, 0, 1.9);
  }, s);
  if (p.f === 2) one(-40, 0.8);
  one(-27, 1);
  for (const [x, r] of [[-24, 11], [12, 11]] as const) {
    E(c, x, -r, r, r, wood, 2.6);
    E(c, x, -r, 3.2, 3.2, GOLD, 1.6);
    for (let i = 0; i < 4; i++) { const a = spin + (i * Math.PI) / 2; L(c, `M${(x + Math.cos(a) * 3.6).toFixed(1)},${(-r + Math.sin(a) * 3.6).toFixed(1)} L${(x + Math.cos(a) * (r - 2)).toFixed(1)},${(-r + Math.sin(a) * (r - 2)).toFixed(1)}`, INK, 1.8); }
  }
  c.restore();
}

function dragon(c: Ctx, p: Pose): void {
  const skin = pick(p, '#f4f8ff', '#f4f8ff', '#d4f0ff', '#bff5c4', '#4a1f2a');
  const spot = pick(p, '#66c6f0', '#66c6f0', '#3f8fe0', '#2fae6a', '#e0352b');
  const belly = pick(p, '#fff0cf', '#fff0cf', '#fff6e0', '#fff8d8', '#f0a050');
  const flap = wave(p, 2) * 0.35;
  const y = wave(p) * 2.5;
  const open = p.atk > 0.3 && p.atk < 0.85;
  c.save();
  c.translate(0, y);
  const wing = (k: number, col: string): void => at(c, -6, -34, flap * k, () => {
    P(c, 'M0,0 Q-6,-26 -28,-34 Q-24,-26 -34,-22 Q-26,-18 -32,-10 Q-20,-12 -8,6 Z', col);
    L(c, 'M-2,-2 Q-12,-18 -27,-33 M-3,0 Q-16,-12 -33,-21', INK, 1.3);
  });
  wing(1.2, spot);
  bend(c, -12, -14, -34, -6, -36, -26, 7, skin);
  P(c, 'M-41,-25 L-37,-39 L-30,-27 Z', spot, 2);
  P(c, 'M-17,-20 Q-18,-38 -2,-40 Q16,-38 16,-22 Q14,-6 -2,-6 Q-15,-7 -17,-20 Z', skin);
  P(c, 'M2,-38 Q16,-34 15,-20 Q12,-8 0,-7 Q8,-20 2,-38 Z', belly, 0);
  L(c, 'M6,-31 L14,-30 M7,-23 L15,-22 M5,-15 L12,-14', 'rgba(0,0,0,.25)', 1.3);
  limb(c, -7, -9, -9, -1, 6, skin);
  limb(c, 7, -9, 9, -1, 6, skin);
  for (const [x, yy, r] of [[-11, -26, 3], [-5, -33, 2.4], [-7, -17, 3.4]] as const) E(c, x, yy, r, r, spot, 0);
  // 목과 머리
  const lx = open ? 4 : 0;
  bend(c, 6, -34, 14, -46, 12 + lx, -58, 11, skin);
  P(c, `M2,-48 L-5,-54 L3,-56 L-4,-64 L5,-64 Z`, spot, 1.8);
  P(c, `M${2 + lx},-72 L${-6 + lx},-84 L${8 + lx},-77 Z M${14 + lx},-77 L${14 + lx},-89 L${21 + lx},-76 Z`, p.f >= 3 ? GOLD : '#e8dcc0', 2);
  if (open) { P(c, `M${10 + lx},-58 L${34 + lx},-52 L${26 + lx},-46 L${8 + lx},-51 Z`, skin); P(c, `M${12 + lx},-59 L${32 + lx},-60 L${31 + lx},-53 L${12 + lx},-54 Z`, '#c0392f', 0); }
  P(c, `M${-3 + lx},-64 Q${-2 + lx},-79 ${12 + lx},-79 Q${22 + lx},-78 ${26 + lx},-70 Q${38 + lx},-69 ${37 + lx},-61 Q${28 + lx},-55 ${12 + lx},-55 Q${-2 + lx},-55 ${-3 + lx},-64 Z`, skin);
  E(c, 33 + lx, -65, 1.5, 1.8, INK, 0);
  E(c, 2 + lx, -62, 2.6, 2.6, spot, 0);
  if (p.f === 3) mask(c, 14 + lx, -69, 1.05);
  eye(c, 14 + lx, -69, 4, true);
  wing(1, p.f === 4 ? '#8a1f2a' : skin);
  c.restore();
}

/** 라인 수비대: 창 든 생쥐 */
export function mouse(c: Ctx, p: Pose): void {
  legs(c, p, -4, 4, -9, 4, '#cfd6e2', '#e8a0a0', 4);
  bend(c, -7, -8, -18, -6, -20, -14, 1.8, '#e8a0a0');
  const b = wave(p) * 0.8;
  E(c, 0, -16 + b, 11, 10, '#e9eef6');
  P(c, `M-10,${-15 + b} L10,${-15 + b} L9,${-9 + b} L-9,${-9 + b} Z`, '#7a4a3a', 2);
  E(c, -7, -39 + b, 6.5, 6.5, '#9fb4cc');
  E(c, 7, -40 + b, 6.5, 6.5, '#9fb4cc');
  E(c, 1, -30 + b, 11.5, 10, '#b7c9de');
  P(c, `M9,${-32 + b} Q18,${-30 + b} 17,${-27 + b} Q12,${-23 + b} 7,${-25 + b} Z`, '#e9eef6', 1.8);
  E(c, 17, -28.5 + b, 2, 1.7, '#e07a7a', 1.2);
  eye(c, 5, -32 + b, 3);
  at(c, 4 + thrust(p.atk) * 14, -17, 0.06, () => {
    limb(c, -24, 0, 34, 0, 2.2, '#9a6a3a');
    P(c, 'M33,-4 L48,0 L33,4 L36,0 Z', '#dfe7f2', 1.8);
    E(c, 2, 0, 3.6, 3.4, '#b7c9de', 1.6);
  });
}

export const HERO_ART: Record<HeroLook, (c: Ctx, p: Pose) => void> = { cat, rooster, fox, boar, goose, raccoon, bear, frog, dragon, biho: drawBiho };

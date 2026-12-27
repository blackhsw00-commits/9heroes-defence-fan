import type { ZombieLook } from '../data/types';
import { E, INK, L, P, at, limb, muzzle, swing, thrust, wave, type Ctx, type Pose } from './art';

const SKIN = '#7fa3b8';
const SKIN_D = '#5c7f96';

interface Human {
  skin?: string;
  /** 몸통 폭 배율 */
  w?: number;
  top: string;
  pants: string;
  shoe?: string;
  hair?: (c: Ctx) => void;
  torso?: (c: Ctx) => void;
  /** 앞손에 든 것. 원점 = 손, 휘두르기 적용됨 */
  hand?: (c: Ctx, p: Pose) => void;
  /** 휘두르기 대신 내지르기 */
  poke?: boolean;
  noLegs?: boolean;
  lean?: number;
}

function zEye(c: Ctx, x: number, y: number, r: number): void {
  E(c, x, y, r, r, '#fffbe0', 1.8);
}

/** 구부정한 자세의 푸른 피부 좀비 */
function human(c: Ctx, p: Pose, h: Human): void {
  const skin = h.skin ?? SKIN;
  const w = h.w ?? 1;
  const s = p.moving ? wave(p) * 7 : 0;
  const b = p.moving ? -Math.abs(wave(p)) * 2 : wave(p) * 0.8;
  if (!h.noLegs) {
    for (const [x, k] of [[-4 * w, 1], [4 * w, -1]] as const) {
      limb(c, x, -16, x + s * k, -4, 5.6 * w, h.pants);
      P(c, `M${x + s * k - 4},-4 L${x + s * k + 3},-5 Q${x + s * k + 9},-3 ${x + s * k + 8},0 L${x + s * k - 4},0 Z`, h.shoe ?? '#4a3a34', 1.8);
    }
  }
  c.save();
  c.translate(0, b);
  c.rotate((h.lean ?? 0.1) + (p.atk > 0 ? thrust(p.atk) * 0.12 : 0));
  // 뒤쪽 팔: 좀비답게 앞으로 뻗음
  limb(c, 3 * w, -31, 15 * w, -27 + wave(p, 1, 0.3) * 2, 4 * w, skin);
  c.save();
  c.scale(w, 1);
  P(c, 'M-8,-36 Q-12,-24 -8,-12 L8,-12 Q11,-24 8,-36 Z', h.top);
  c.restore();
  h.torso?.(c);
  // 머리
  P(c, 'M-10,-46 Q-12,-61 3,-61 Q17,-60 16,-46 Q16,-35 4,-34 Q-9,-35 -10,-46 Z', skin);
  P(c, 'M-10,-46 Q-11,-58 -2,-61 Q-7,-50 -3,-36 Q-9,-37 -10,-46 Z', SKIN_D, 0);
  zEye(c, 3, -49, 4.1);
  zEye(c, 12, -49, 3.7);
  P(c, 'M3,-41 L15,-42 L14,-37 L4,-36.5 Z', '#3a1f2a', 1.4);
  P(c, 'M5,-41 L7,-41 L6.8,-38.5 L5.3,-38.5 Z M10,-41.5 L12.4,-41.6 L12,-39 L10.4,-39 Z', '#fffbe0', 0);
  L(c, 'M-6,-56 L-2,-53 M-5,-52 L-1,-54', '#3a4f5e', 1.4);
  h.hair?.(c);
  const amp = h.poke ? 0 : 1;
  at(c, 1 * w + (h.poke ? thrust(p.atk) * 9 : 0), -28, swing(p.atk) * amp, () => {
    limb(c, 0, 0, 12 * w, 3, 4.4 * w, skin);
    c.translate(13 * w, 3);
    if (h.hand) h.hand(c, p);
    else for (const y of [-3, 0, 3]) L(c, `M0,${y} L5,${y * 1.4}`, INK, 1.8);
  });
  c.restore();
}

const walker = (c: Ctx, p: Pose): void => human(c, p, {
  top: '#8a6a4a', pants: '#5a5f72',
  torso: () => { P(c, 'M-8,-13 L-9,-7 L-4,-11 L0,-6 L3,-11 L8,-7 L8,-13 Z', '#8a6a4a', 1.6); L(c, 'M-4,-28 L3,-25 M-3,-22 L4,-20', '#5a4029', 1.6); },
  hair: () => P(c, 'M-8,-56 Q-6,-66 -2,-61 Q0,-69 4,-61 Q8,-67 9,-59 Z', '#6a4a3a', 1.8),
});

const doctor = (c: Ctx, p: Pose): void => human(c, p, {
  top: '#f7f7f2', pants: '#8fa0b0', poke: true,
  torso: () => { P(c, 'M-10,-30 L-13,-3 L10,-4 L9,-30 Z', '#f7f7f2'); L(c, 'M1,-34 L2,-5', '#b8c0c8', 1.6); L(c, 'M4,-24 L8,-24 M6,-26 L6,-22', '#e0352b', 2.2); },
  hair: () => P(c, 'M-11,-49 Q-15,-66 3,-66 Q19,-65 15,-54 Q9,-59 1,-57 Q-6,-57 -7,-46 Z', '#f0dc8a', 2),
  hand: () => { P(c, 'M0,-3 L14,-3 L14,3 L0,3 Z', '#d8f0ff', 1.8); P(c, 'M1,-2 L8,-2 L8,2 L1,2 Z', '#8fe04a', 0); L(c, 'M14,0 L24,0', '#dfe6f0', 2); L(c, 'M-4,0 L0,0 M-4,-4 L-4,4', INK, 2.2); },
});

const archer = (c: Ctx, p: Pose): void => human(c, p, {
  top: '#c0392f', pants: SKIN, shoe: '#c0392f', poke: true, lean: 0,
  torso: () => { P(c, 'M-9,-18 L9,-18 L12,-8 L-12,-8 Z', '#3f5fa8', 2); at(c, -9, -30, -0.4, () => { P(c, 'M-3,-9 L3,-9 L3,9 L-3,9 Z', '#8a5a30', 1.8); L(c, 'M-1,-9 L-1,-14 M2,-9 L2,-13', '#ffffff', 1.6); }); },
  hair: () => P(c, 'M-12,-32 Q-18,-66 3,-66 Q19,-65 16,-54 Q8,-59 -1,-56 Q-4,-48 -4,-34 Z', '#f0982e', 2.2),
  hand: (_, q) => {
    const pull = q.atk > 0 && q.atk < 0.5 ? q.atk * 20 : 0;
    L(c, 'M-2,-20 Q14,-12 14,0 Q14,12 -2,20', INK, 5);
    L(c, 'M-2,-20 Q14,-12 14,0 Q14,12 -2,20', '#a9733c', 2.6);
    L(c, `M-2,-20 L${-2 - pull},0 L-2,20`, '#f0f0f0', 1.2);
    if (q.atk < 0.5) { L(c, `M${-2 - pull},0 L${18 - pull},0`, '#e8d8b0', 2.2); P(c, `M${17 - pull},-3 L${23 - pull},0 L${17 - pull},3 Z`, '#dfe6f0', 1.2); }
  },
});

const bat = (c: Ctx): void => at(c, 0, 0, -1.1, () => P(c, 'M-4,-2 L10,-2.5 Q26,-8 33,-5 Q37,0 33,5 Q26,8 10,2.5 L-4,2 Z', '#d99a52', 2.2));
const baseball = (c: Ctx, p: Pose): void => human(c, p, {
  top: '#e8ecf4', pants: '#dfe4ee', shoe: '#2a2f45', w: 1.12,
  torso: () => { L(c, 'M-6,-35 L-7,-14 M0,-36 L0,-13 M6,-35 L7,-14', '#7f8db0', 1.4); P(c, 'M-12,-17 L12,-17 L12,-13 L-12,-13 Z', '#2a2f45', 1.5); },
  hair: () => { P(c, 'M-12,-48 Q-14,-68 3,-68 Q20,-67 18,-54 L-4,-54 L-5,-44 Z', '#2a3560', 2.2); P(c, 'M9,-57 L25,-55 L23,-51 L9,-53 Z', '#2a3560', 2); E(c, 1, -60, 3.4, 3.4, '#e0352b', 1.4); },
  hand: bat,
});

const shield = (c: Ctx, p: Pose): void => {
  human(c, p, {
    top: '#2f3f78', pants: '#26325e', w: 1.05, poke: true, lean: 0,
    hair: () => { P(c, 'M-13,-46 Q-14,-69 3,-69 Q20,-68 19,-50 L9,-54 L-3,-54 L-5,-42 Z', '#e8eef8', 2.2); P(c, 'M-13,-56 Q3,-61 19,-56 L19,-52 Q3,-57 -13,-52 Z', '#3a5fc0', 1.5); E(c, 5, -63, 2.8, 2.8, GOLD, 1.3); },
    hand: () => { limb(c, -2, 2, 18, -4, 2.6, '#22222c'); },
  });
  const x = 13 + thrust(p.atk) * 7;
  at(c, x, 0, 0.03, () => {
    P(c, 'M0,-50 Q12,-52 14,-46 L14,-8 Q12,-2 0,-4 Q-3,-26 0,-50 Z', 'rgba(150,205,240,.94)', 2.6);
    L(c, 'M4,-44 L4,-30', '#ffffff', 2.4);
    P(c, 'M0,-27 L14,-27 L14,-18 L0,-18 Z', '#26325e', 1.8);
    L(c, 'M4,-22.5 L10,-22.5', '#ffffff', 2);
  });
};
const GOLD = '#ffc93c';

const chef = (c: Ctx, p: Pose): void => human(c, p, {
  top: '#ffffff', pants: '#3f4658', w: 1.08,
  torso: () => { for (const y of [-30, -24, -18]) { E(c, -2, y, 1.4, 1.4, INK, 0); E(c, 5, y, 1.4, 1.4, INK, 0); } P(c, 'M-7,-37 L9,-37 L2,-31 Z', '#e0352b', 1.7); },
  hair: () => P(c, 'M-10,-55 L-11,-64 Q-20,-72 -9,-77 Q-4,-86 5,-81 Q15,-86 17,-76 Q25,-69 16,-64 L16,-55 Z', '#ffffff', 2.4),
  hand: () => at(c, 0, 0, -0.9, () => { limb(c, -5, 0, 5, 0, 3, '#6a3f28'); P(c, 'M5,-3 L27,-10 L29,4 L5,3 Z', '#dfe6f0', 2); L(c, 'M10,2.5 L27,3', '#c0392f', 1.8); }),
});

const pumpkin = (c: Ctx, p: Pose): void => {
  const a = p.moving ? p.c * Math.PI * 2 : 0;
  E(c, 0, -12, 12, 12, 'rgba(255,255,255,.35)', 3);
  for (let i = 0; i < 3; i++) at(c, 0, -12, a + (i * Math.PI) / 3, () => L(c, 'M-11,0 L11,0', INK, 1.4));
  limb(c, 0, -12, 0, -26, 2.6, '#8a8f9c');
  P(c, 'M-8,-28 Q0,-31 8,-28 L6,-24 L-6,-24 Z', '#4a2f24', 1.8);
  limb(c, 0, -28, 7, -16, 4.6, '#3a2f55');
  c.save();
  c.translate(0, -14);
  human(c, p, {
    top: '#3a2f55', pants: '#3a2f55', noLegs: true, lean: 0.16,
    torso: () => P(c, 'M-8,-34 Q-24,-26 -26,-8 L-16,-13 L-8,-10 Z', '#5a2f8a', 2),
    hair: () => {
      P(c, 'M-15,-46 Q-16,-66 3,-65 Q22,-66 21,-46 Q20,-31 3,-31 Q-14,-31 -15,-46 Z', '#f28a24', 2.6);
      L(c, 'M-6,-63 Q-10,-48 -5,-33 M12,-63 Q16,-48 11,-33', '#c9640f', 2);
      P(c, 'M1,-65 L0,-73 L6,-73 L6,-65 Z', '#5f9e2f', 2);
      P(c, 'M-3,-51 L4,-55 L5,-47 Z M10,-55 L17,-51 L10,-47 Z M-3,-42 L2,-44 L6,-41 L11,-44 L17,-42 Q8,-32 -3,-42 Z', '#ffe36b', 1.8);
    },
    hand: () => at(c, 0, 0, -0.8, () => { limb(c, -6, 0, 4, 0, 3, '#6a3f28'); P(c, 'M4,-3 Q20,-9 32,-14 Q30,3 4,3 Z', '#dfe6f0', 2); }),
  });
  c.restore();
};

const afro = (c: Ctx, p: Pose): void => human(c, p, {
  top: '#e0702e', pants: '#7a3f9a', w: 1.2, skin: '#66899e',
  torso: () => { P(c, 'M-4,-37 L6,-37 L2,-22 Z', '#66899e', 1.6); L(c, 'M-3,-35 Q1,-25 5,-35', GOLD, 2.4); },
  hair: () => {
    c.save();
    c.translate(1, -58);
    P(c, 'M-15,8 Q-29,4 -23,-9 Q-25,-23 -10,-22 Q0,-33 11,-23 Q26,-24 24,-9 Q31,4 16,7 Q14,-3 1,-3 Q-11,-4 -15,8 Z', '#43322e', 2.6);
    L(c, 'M-16,-8 Q-12,-14 -8,-8 M-2,-17 Q3,-23 7,-16 M11,-9 Q16,-14 19,-7', '#6a5048', 2);
    c.restore();
  },
  hand: () => { E(c, 3, 0, 6, 5.5, '#66899e', 2); L(c, 'M1,-3 L7,-3 M1,1 L8,1', GOLD, 2.2); },
});

const santa = (c: Ctx, p: Pose): void => human(c, p, {
  top: '#d8332c', pants: '#d8332c', shoe: '#22222c', w: 1.18, poke: true, lean: 0,
  torso: () => { P(c, 'M-14,-18 L14,-18 L14,-13 L-14,-13 Z', '#22222c', 1.8); P(c, 'M-2,-19 L4,-19 L4,-12 L-2,-12 Z', GOLD, 1.5); },
  hair: () => {
    P(c, 'M-10,-41 Q-9,-27 5,-25 Q19,-28 17,-41 Q12,-35 4,-35 Q-5,-35 -10,-41 Z', '#ffffff', 2);
    P(c, 'M-12,-55 Q-8,-74 6,-73 Q-12,-68 -22,-56 Z', '#d8332c', 2.2);
    P(c, 'M-13,-52 L18,-54 L18,-60 L-13,-58 Z', '#d8332c', 0);
    P(c, 'M-14,-52 Q2,-57 19,-53 L18,-59 Q2,-63 -13,-58 Z', '#ffffff', 2);
    E(c, -22, -55, 4, 4, '#ffffff', 1.8);
  },
  hand: (_, q) => {
    const k = q.atk > 0.45 && q.atk < 0.8 ? -5 : 0;
    P(c, `M${-26 + k},-16 L${20 + k},-16 L${20 + k},-4 L${-26 + k},-4 Z`, '#5a6b4a', 2.4);
    P(c, `M${20 + k},-19 L${27 + k},-20 L${27 + k},0 L${20 + k},-1 Z`, '#3f4a34', 2.2);
    if (q.atk > 0.46 && q.atk < 0.7) muzzle(c, 30, -10, 1.4);
  },
});

const atv = (c: Ctx, p: Pose): void => {
  c.save();
  c.translate(-3, -13);
  human(c, { ...p, moving: false }, {
    top: '#7a4a34', pants: '#4a5f9a', noLegs: true, poke: true, lean: 0.2,
    torso: () => P(c, 'M-5,-36 L5,-36 L3,-14 L-4,-14 Z', '#e8e0d0', 1.6),
    hair: () => P(c, 'M-12,-34 Q-19,-68 3,-67 Q20,-66 16,-55 Q8,-61 -1,-57 Q-4,-48 -3,-34 Z', '#6a3a24', 2.2),
  });
  c.restore();
  const shake = p.moving ? wave(p, 3) * 0.8 : 0;
  c.save();
  c.translate(0, shake);
  P(c, 'M-28,-27 L-10,-28 L-4,-22 L10,-23 L17,-31 L30,-24 L30,-13 L-26,-13 Z', '#3f78d0', 2.6);
  P(c, 'M-32,-26 Q-22,-33 -8,-26 L-10,-21 Q-22,-26 -30,-20 Z M12,-26 Q22,-33 34,-23 L31,-17 Q22,-26 13,-21 Z', '#ffffff', 2);
  limb(c, 14, -28, 8, -40, 2.4, '#33333f');
  E(c, 31, -22, 3.4, 3.4, '#fff3a0', 1.8);
  c.restore();
  const a = p.moving ? p.c * Math.PI * 2 : 0;
  for (const x of [-20, 20]) {
    E(c, x, -10, 11, 11, '#33333f', 2.4);
    E(c, x, -10, 5, 5, '#c8cedb', 1.6);
    for (let i = 0; i < 4; i++) at(c, x, -10, a + (i * Math.PI) / 2, () => L(c, 'M7.5,0 L10.5,0', '#77798a', 2.6));
  }
  if (p.moving) for (const k of [0, 1]) E(c, -36 - k * 8, -6 - k * 3 + wave(p, 1, k * 0.3) * 2, 4 - k, 3.4 - k, 'rgba(230,230,230,.7)', 0);
};

const brute = (c: Ctx, p: Pose): void => human(c, p, {
  top: '#8a6238', pants: '#5a7a9a', w: 1.55, skin: '#6f8f9c',
  torso: () => { P(c, 'M-12,-37 L-5,-37 L-4,-12 L-14,-12 Z M8,-37 L13,-37 L15,-12 L9,-12 Z', '#a87a48', 2); L(c, 'M-3,-30 L7,-30 M-3,-23 L8,-23', '#d8d0c0', 1.8); },
  hair: () => { P(c, 'M-11,-50 Q-13,-64 3,-64 Q17,-63 16,-54 Q3,-60 -11,-50 Z', '#c0392f', 2.2); E(c, 2, -65, 3.6, 3.6, '#ffffff', 1.7); },
  hand: () => at(c, 0, 0, -0.95, () => { limb(c, -6, 0, 22, 0, 4, '#7a5030'); P(c, 'M18,-14 L40,-14 L40,14 L18,14 Z', '#8f98aa', 2.6); L(c, 'M22,-9 L36,-9', '#d8dfea', 2); }),
});

// ───────────── 보스 ─────────────

const baby = (c: Ctx, p: Pose): void => {
  const g = '#4f9a58';
  const s = p.moving ? wave(p) * 4 : 0;
  const b = p.moving ? -Math.abs(wave(p)) * 1.6 : wave(p) * 0.8;
  for (const [x, k] of [[-8, 1], [8, -1]] as const) { limb(c, x, -12, x + s * k, -4, 9, g); E(c, x + s * k + 2, -2, 7, 3, g, 1.8); }
  c.save();
  c.translate(0, b);
  P(c, 'M-17,-32 Q-25,-14 -16,-8 Q0,-3 17,-8 Q24,-16 16,-32 Z', g);
  P(c, 'M-20,-19 Q0,-12 20,-19 Q20,-7 9,-5 Q0,-2 -9,-5 Q-20,-7 -20,-19 Z', '#ffffff', 2);
  E(c, 0, -14, 2, 2, '#ffd84a', 1.2);
  E(c, 5, -25, 1.5, 1.5, '#2f6a3a', 0);
  P(c, 'M-20,-44 Q-20,-64 1,-65 Q22,-64 22,-44 Q21,-29 2,-28 Q-19,-29 -20,-44 Z', g);
  P(c, 'M-20,-44 Q-20,-60 -6,-64 Q-14,-48 -8,-31 Q-19,-33 -20,-44 Z', '#3f7f48', 0);
  P(c, 'M-1,-64 Q-4,-73 4,-71 Q8,-68 3,-66', '#6a4a3a', 1.6);
  zEye(c, 5, -48, 4.6);
  zEye(c, 16, -48, 4);
  E(c, 0, -39, 3, 2, '#e88a8a', 0);
  P(c, 'M6,-38 L19,-39 L17,-32 L8,-31.5 Z', '#3a1f2a', 1.5);
  P(c, 'M10,-38.4 L13,-38.6 L12.6,-35.4 L10.4,-35.4 Z', '#fffbe0', 0);
  P(c, 'M-15,-32 Q-2,-26 14,-31 L12,-26 Q0,-22 -13,-27 Z', '#ffd9e4', 1.7);
  at(c, 6, -27, swing(p.atk) * 0.9, () => {
    limb(c, 0, 0, 13, 3, 6.4, g);
    at(c, 15, 2, -0.8, () => { limb(c, -4, 0, 10, 0, 2, '#ffffff'); E(c, 15, 0, 7, 7, '#ff8ab0', 2); L(c, 'M10,-3 Q15,-6 20,-2', '#ffffff', 1.6); });
  });
  c.restore();
};

const knight = (c: Ctx, p: Pose): void => human(c, p, {
  top: '#8a97b8', pants: '#5f6c8e', shoe: '#3f4866', w: 1.3,
  torso: () => {
    P(c, 'M-15,-37 Q0,-32 13,-37 L15,-14 L-14,-14 Z', '#8a97b8', 2.2);
    L(c, 'M0,-35 L0,-15 M-12,-24 Q0,-20 12,-24', '#5f6c8e', 1.6);
    E(c, -11, -36, 6.5, 5.5, '#aab6d2', 2);
    P(c, 'M-14,-34 Q-28,-20 -26,0 L-14,-8 Z', '#6a2f7f', 2);
  },
  hair: () => {
    P(c, 'M-13,-44 Q-14,-67 3,-67 Q20,-66 19,-44 L15,-34 L0,-33 L-9,-36 Z', '#8a97b8', 2.3);
    P(c, 'M-1,-54 L19,-54 L18,-45 L0,-45 Z', '#1d1f30', 1.8);
    E(c, 5, -49.5, 2.6, 2.6, '#ff5a4a', 0);
    E(c, 13, -49.5, 2.4, 2.4, '#ff5a4a', 0);
    L(c, 'M4,-42 L4,-36 M9,-42 L9,-36 M14,-42 L13,-36', '#4a5472', 1.5);
    P(c, 'M0,-67 Q-6,-80 -20,-74 Q-12,-70 -8,-62 Z', '#d8332c', 1.8);
  },
  hand: () => at(c, 0, 0, -0.9, () => { P(c, 'M0,-3.4 L36,-4 L43,0 L36,4 L0,3.4 Z', '#cfd8ea', 2.2); P(c, 'M-2,-8 L2,-8 L2,8 L-2,8 Z', GOLD, 1.6); limb(c, -9, 0, -3, 0, 2.6, '#4a2f24'); }),
});

const chief = (c: Ctx, p: Pose): void => human(c, p, {
  top: '#26325e', pants: '#1f294e', shoe: '#15151d', w: 1.5, skin: '#5f8a78', poke: true, lean: 0,
  torso: () => { P(c, 'M-3,-37 L7,-37 L4,-20 L0,-20 Z', '#15151d', 1.5); P(c, 'M-13,-31 l2.4,3 l3.6,0 l-2.4,3 l1.2,3.6 l-4,-2 l-3.6,2 l.8,-4 l-2.8,-2.6 l3.8,-.4 Z', GOLD, 1.3); P(c, 'M-17,-17 L17,-17 L17,-13 L-17,-13 Z', '#15151d', 1.5); },
  hair: () => { P(c, 'M-12,-52 Q-20,-66 3,-70 Q26,-67 19,-53 Z', '#26325e', 2.3); P(c, 'M-10,-54 L22,-53 Q24,-49 14,-49 L-6,-50 Z', '#15151d', 1.7); E(c, 5, -61, 3.6, 3.6, GOLD, 1.5); P(c, 'M-3,-52 L8,-52 L7,-46 L-1,-46 Z M9,-52 L18,-52 L17,-46 L10,-46 Z', '#15151d', 1.3); },
  hand: (_, q) => { const k = q.atk > 0.45 && q.atk < 0.8 ? -4 : 0; P(c, `M${-8 + k},-6 L${26 + k},-6 L${26 + k},3 L${6 + k},3 L${3 + k},10 L${-4 + k},9 Z`, '#4a4f60', 2.2); if (q.atk > 0.46 && q.atk < 0.7) muzzle(c, 28, -2, 1.2); },
});

const ufo = (c: Ctx, p: Pose): void => {
  c.save();
  c.translate(0, wave(p) * 2 - 8);
  E(c, 0, -2, 17, 4, 'rgba(140,255,180,.45)', 0);
  // 조종석의 우주인
  P(c, 'M-11,-24 Q-13,-38 2,-38 Q16,-38 14,-24 Z', '#e8edf6', 2);
  P(c, 'M-15,-50 Q-15,-68 2,-68 Q20,-68 20,-50 Q19,-35 2,-34 Q-14,-35 -15,-50 Z', '#f4f7fc', 2.4);
  P(c, 'M-7,-50 Q-7,-62 6,-62 Q18,-61 18,-50 Q17,-40 6,-39 Q-6,-40 -7,-50 Z', SKIN, 2);
  zEye(c, 3, -52, 3.7);
  zEye(c, 11, -52, 3.4);
  L(c, 'M1,-44 L5,-45.5 L9,-44 L14,-45.5', '#3a1f2a', 1.8);
  L(c, 'M-4,-55 Q-1,-60 4,-60', '#ffffff', 2);
  limb(c, -11, -66, -15, -76, 1.6, '#9aa3b8');
  E(c, -16, -77, 2.8, 2.8, '#ff5a4a', 1.4);
  // 접시
  P(c, 'M-34,-18 Q-22,-30 0,-30 Q24,-30 36,-18 Q24,-7 0,-6 Q-24,-7 -34,-18 Z', '#5f86d8', 2.6);
  P(c, 'M-34,-18 Q0,-11 36,-18 Q24,-7 0,-6 Q-24,-7 -34,-18 Z', '#3f5fa8', 2);
  for (const x of [-20, -7, 7, 20]) E(c, x, -20 + Math.abs(x) * 0.06, 2.8, 2.6, wave(p, 2, x * 0.05) > 0 ? '#ffe36b' : '#8dffb0', 1.3);
  if (p.atk > 0.4 && p.atk < 0.75) E(c, 34, -18, 6, 6, '#ff5a5a', 1.8);
  c.restore();
};

export const ZOMBIE_ART: Record<ZombieLook, (c: Ctx, p: Pose) => void> = {
  walker, doctor, archer, baseball, shield, chef, pumpkin, afro, santa, atv, brute, baby, knight, chief, ufo,
};

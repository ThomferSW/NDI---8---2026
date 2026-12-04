// lib.js — logique pure (sans three.js) : cadrages, interpolation, FOV.
// Les cadrages ont été retrouvés en superposant la géométrie du .glb sur les
// rendus 1, 2 et 3 (le .glb ne contient aucune caméra).
//
// Convention (identique à three.js, Euler 'YXZ') :
//   la caméra regarde vers -Z local ; yaw = rotation autour de Y,
//   pitch = rotation autour de X (négatif = regarde vers le bas), roll = autour de Z.
//   yaw = 0 regarde vers -Z, yaw = +90° vers -X, yaw = -90° vers +X.

export const REF_ASPECT = 16 / 9; // format des rendus Blender (1920 x 1080)

export const VIEWS = [
  {
    id: 'retro',
    title: 'PC rétro',
    subtitle: 'Bureau 01',
    position: [2.3656, 5.1959, -1.1531],
    yaw: 1.63584,
    pitch: -0.12453,
    roll: -0.01433,
    hfov: 0.70658, // champ horizontal en radians (≈ 40,5° ; objectif ≈ 50 mm)
  },
  {
    id: 'laptop',
    title: 'Ordinateur portable',
    subtitle: 'Bureau 02',
    position: [4.7741, 4.4292, -6.5137],
    yaw: 0.01005,
    pitch: -0.14507,
    roll: -0.00815,
    hfov: 1.05575, // ≈ 60,5°
  },
  {
    id: 'holo',
    title: 'Hologramme',
    subtitle: 'Bureau 03',
    position: [4.1417, 2.4245, -1.0424],
    yaw: -1.50765,
    pitch: 0.0399,
    roll: 0,
    hfov: 0.70651, // ≈ 40,5°
  },
];

const TAU = Math.PI * 2;
export const clamp01 = (t) => Math.min(1, Math.max(0, t));
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Champ vertical (en DEGRÉS, pour THREE.PerspectiveCamera) à partir du champ
 * horizontal du rendu de référence. Le cadre 16:9 reste toujours entièrement
 * visible : fenêtre plus large -> on garde le champ vertical, fenêtre plus
 * étroite -> on garde le champ horizontal.
 */
export function verticalFov(hfov, aspect) {
  const t = Math.tan(hfov / 2);
  const vf = aspect >= REF_ASPECT ? 2 * Math.atan(t / REF_ASPECT) : 2 * Math.atan(t / aspect);
  return (vf * 180) / Math.PI;
}

/**
 * Variation de yaw de `from` vers `to`, toujours dans le sens demandé :
 * dir > 0 -> la caméra tourne vers la droite (yaw décroissant, sens horaire vu du dessus),
 * dir < 0 -> vers la gauche. Peut dépasser 180° (la caméra ne « revient » jamais en arrière).
 */
export function yawDelta(from, to, dir) {
  let d = (to - from) % TAU;
  if (d < 0) d += TAU;
  if (d < 1e-9) return 0;
  return dir > 0 ? d - TAU : d;
}

export function viewPose(v) {
  return { position: [...v.position], yaw: v.yaw, pitch: v.pitch, roll: v.roll, hfov: v.hfov };
}

export function makeTransition(fromIdx, toIdx, dir, durationMs) {
  const a = VIEWS[fromIdx];
  const b = VIEWS[toIdx];
  return { a, b, dyaw: yawDelta(a.yaw, b.yaw, dir), toIdx, dir, duration: durationMs, start: 0 };
}

/** Pose de la caméra au progrès brut t ∈ [0,1] (easing appliqué ici). */
export function poseAt(tr, t) {
  const e = easeInOutCubic(clamp01(t));
  const { a, b } = tr;
  return {
    position: [
      lerp(a.position[0], b.position[0], e),
      lerp(a.position[1], b.position[1], e),
      lerp(a.position[2], b.position[2], e),
    ],
    yaw: a.yaw + tr.dyaw * e,
    pitch: lerp(a.pitch, b.pitch, e),
    roll: lerp(a.roll, b.roll, e),
    hfov: lerp(a.hfov, b.hfov, e),
  };
}
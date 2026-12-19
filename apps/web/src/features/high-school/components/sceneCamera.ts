import type { HighSchoolExperimentId } from '@physics-lab/physics/high-school';
export type SceneCameraView = 'perspective' | 'front' | 'top';
type Point = [number, number, number];

// A low viewing axis keeps track motion legible. A higher one exposes the
// orientation of contacts, scale markings or vectors lying on a tabletop.
const profiles: Partial<Record<HighSchoolExperimentId, [Point, number]>> = {
  'momentum-conservation': [[3.1, 2.42, 8.7], -0.23],
  'uniform-acceleration': [[3.15, 2.6, 8.75], 0.12],
  'newton-second-law': [[2.4, 2.1, 7.6], -0.08],
  'projectile-motion': [[2.4, 2.4, 9.2], 0.65],
  pendulum: [[4.25, 3.38, 8.55], 0.77],
  'spring-force': [[3.7, 3.3, 8.9], 0.75],
  'mechanical-energy': [[3.4, 2.45, 8.45], 0.61],
  'sensor-control': [[3.3, 3.8, 8.92], 0.21],
  'refractive-index': [[2.31, 7.7, 6.15], -0.38],
  'capacitor-charge': [[2.85, 6.8, 8.5], -0.4],
  'free-fall': [[3.35, 2.5, 8.4], 0.64],
  'centripetal-force': [[2.9, 7.36, 6.8], -0.56],
  'oil-film': [[3.4, 6.5, 7.4], -0.22],
  'gas-pressure-volume': [[3.25, 3.8, 8.6], -0.28],
  'photoelectric-effect': [[3.2, 3.22, 8.35], 0.44],
  'precision-length': [[2.8, 6.36, 7.8], -0.37],
  'transformer-ratio': [[3.2, 3.65, 8.85], 0.16],
  'induced-current': [[4.7, 3.75, 8.8], 0.24],
  resistivity: [[2.95, 6.2, 7.85], -0.4],
  'emf-internal-resistance': [[3.15, 6.1, 8.25], -0.2],
  multimeter: [[3.05, 7.5, 7.8], -0.32],
  'charged-particle-field': [[3.2, 7.4, 7.2], -0.25],
};

export function sceneCameraTarget(id: HighSchoolExperimentId, view: SceneCameraView): Point {
  return [0, view === 'perspective' ? (profiles[id]?.[1] ?? 0.4) : 0.4, 0];
}

export function sceneCameraZoom(width: number, height: number) {
  return width > 0 && height > 0 ? Math.min(1, width / (height * 1.5)) : 1;
}

export function sceneCameraPosition(id: HighSchoolExperimentId, view: SceneCameraView): [number, number, number] {
  if (view === 'front') return [0, 0.4, 11];
  // A small z offset prevents the camera-up vector from becoming parallel to its direction.
  if (view === 'top') return [0, 12, 0.025];
  const profile = profiles[id];
  if (profile) return [...profile[0]];
  return id === 'force-composition' ? [7.5, 8.5, 10] : [id === 'double-slit' ? -7.4 : 7.4, 4.5, 8];
}

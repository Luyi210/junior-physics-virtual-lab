import { clamp } from "./rig";

export interface CameraPose {
  yaw: number;
  pitch: number;
  zoom: number;
  preset?: "above" | "front";
  ease?: boolean;
}
type Orientation = Pick<CameraPose, "yaw" | "pitch" | "zoom">;

export function viewAngles(home: Pick<CameraPose, "yaw" | "pitch">, pose: CameraPose): Orientation {
  const basePitch = pose.preset === "above" ? 78 : pose.preset === "front" ? 1 : home.pitch;
  return {
    yaw: (pose.preset ? 0 : home.yaw) + pose.yaw,
    pitch: clamp(basePitch + pose.pitch, 1, 86),
    zoom: pose.zoom
  };
}

// Return to the instrument by the shortest arc even after several full rotations.
export function betweenViews(from: Orientation, to: Orientation, progress: number): Orientation {
  if (progress >= 1) return to;
  const t = 1 - (1 - clamp(progress)) ** 3;
  const arc = ((((to.yaw - from.yaw) % 360) + 540) % 360) - 180;
  return {
    yaw: from.yaw + t * arc,
    pitch: from.pitch + t * (to.pitch - from.pitch),
    zoom: from.zoom + t * (to.zoom - from.zoom)
  };
}

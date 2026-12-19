import { calculateSensorControl, sensorRelayTransitions } from "@physics-lab/physics/high-school/expandedModels";

export const reversalPreset = { initialVelocity: 2, acceleration: -1, duration: 5 } as const;

// Use one velocity scale for the whole run. With constant acceleration the
// maximum speed is attained at an endpoint, even when the cart reverses.
export function velocityFraction(p: Record<string, number>, velocity: number) {
  const maximum = Math.max(Math.abs(p.initialVelocity), Math.abs(p.initialVelocity + p.acceleration * p.duration));
  return maximum > 0 && Math.abs(velocity) > 1e-10 ? velocity / maximum : 0;
}

// A legible representation of winding density, not a literal count of turns.
// Both the WebGL instrument and the projected one print the actual N separately.
export function windingBands(turns: number) {
  return 5 + Math.round((29 * turns) / 1000);
}

// Integrate only time when the fan was powered. Seeking over a relay event
// and playing through it must yield the same rotor angle, even after switch-off.
export function poweredSeconds(p: Record<string, number>, time: number) {
  if (p.controlMode !== 1) return 0;
  let previous = 0,
    active = calculateSensorControl(p, 0).relayOn,
    seconds = 0;
  for (const event of sensorRelayTransitions(p, time)) {
    seconds += active * (event.time - previous);
    previous = event.time;
    active = event.afterRelay;
  }
  return seconds + active * (time - previous);
}

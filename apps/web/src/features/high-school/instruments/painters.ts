import type { BenchId } from "./guide";
import type { Painter } from "./studio";
import { drop, pendulum, spring } from "./vertical";
import { linear, projectile, pulley } from "./track";
import { circular, forces, particle } from "./vectors";
import { loadCircuit, capacitor } from "./circuits";
import { multimeter, precision } from "./measuring";
import { induction, transformer, sensor } from "./magnetism";
import { gas, oilFilm } from "./thermal";
import { phototube, refraction } from "./rays";

export const painters: Record<BenchId, Painter> = {
  "uniform-acceleration": linear,
  "newton-second-law": pulley,
  "projectile-motion": projectile,
  pendulum,
  "spring-force": spring,
  "force-composition": forces,
  "mechanical-energy": drop,
  "free-fall": drop,
  "centripetal-force": circular,
  "momentum-conservation": linear,
  "charged-particle-field": particle,
  "emf-internal-resistance": loadCircuit,
  "capacitor-charge": capacitor,
  resistivity: loadCircuit,
  multimeter,
  "precision-length": precision,
  "induced-current": induction,
  "transformer-ratio": transformer,
  "sensor-control": sensor,
  "gas-pressure-volume": gas,
  "oil-film": oilFilm,
  "refractive-index": refraction,
  "photoelectric-effect": phototube,
};

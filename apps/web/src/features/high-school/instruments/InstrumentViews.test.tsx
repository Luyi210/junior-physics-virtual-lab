import { describe, expect, it } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import { isValidElement, type ReactNode, type ReactElement } from "react";
import {
  defaultHighSchoolParameters,
  simulateHighSchoolExperiment,
  type HighSchoolExperimentId,
} from "@physics-lab/physics/high-school";
import { calculatePrecisionLength, sensorRelayTransitions } from "@physics-lab/physics/high-school/expandedModels";
import { poweredSeconds, windingBands, reversalPreset, velocityFraction } from "../experiments/apparatusMotion";
import { TrackApparatus3D } from "../components/TrackApparatus3D";
import { MechanicsApparatus3D } from "../components/expanded/MechanicsApparatus3D";
import { positionExtent } from "../experiments/workbench";
import { guides } from "./guide";
import { lengthScale } from "../experiments/lengthScale";
import { sceneCameraPosition, sceneCameraTarget, sceneCameraZoom } from "../components/sceneCamera";
import { MagnetismApparatus3D } from "../components/expanded/MagnetismApparatus3D";
import { Arrow3D, Gauge3D, SceneAction } from "../components/expanded/ApparatusPrimitives3D";
import { SourceCircuit3D } from "../components/SourceCircuit3D";
import { ElectricApparatus3D } from "../components/expanded/ElectricApparatus3D";
import type { ExpandedExperimentId } from "../components/expanded/expandedGeometry";

type Node = ReactElement<Record<string, unknown>>;
function nodes(tree: ReactNode): Node[] {
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  return isValidElement<Record<string, unknown>>(tree) ? [tree, ...nodes(tree.props.children as ReactNode)] : [];
}
function model(experimentId: ExpandedExperimentId, patch: Record<string, number> = {}, time = 0) {
  const parameters = { ...defaultHighSchoolParameters(experimentId), ...patch };
  return { experimentId, parameters, simulation: simulateHighSchoolExperiment(experimentId, parameters, time) };
}
function run(tree: ReactNode, label: string) {
  const action = nodes(tree).find(n => n.type === SceneAction && n.props.label === label);
  expect(action).toBeDefined();
  (action!.props.onClick as () => void)();
}

describe("WebGL apparatus and projected instrument share the same reference points", () => {
  it("keeps +x fixed while the velocity shrinks, vanishes and reverses on the same rail", () => {
    const id = "uniform-acceleration";
    const p = { ...defaultHighSchoolParameters(id), ...reversalPreset };
    const stop = guides[id].actions(p, {}, p.duration).find(a => a.label === "转向点附近");
    expect(stop && "time" in stop && stop.time).toBe(2);
    for (const time of [0, 1, 2, 3, 5]) {
      const simulation = simulateHighSchoolExperiment(id, p, time);
      const track = TrackApparatus3D({ experimentId: id, parameters: p, simulation, trajectory: [] });
      const arrow = nodes(track).find(n => n.type === Arrow3D);
      expect(velocityFraction(p, simulation.state.velocity)).toBeCloseTo((2 - time) / 3, 10);
      expect(!!arrow).toBe(time !== 2);
      if (arrow) {
        const dx = (arrow.props.end as number[])[0] - (arrow.props.start as number[])[0];
        expect(Math.sign(dx)).toBe(Math.sign(2 - time));
      }
    }
    expect(velocityFraction({ initialVelocity: 0, acceleration: 0, duration: 4 }, 0)).toBe(0);
  });

  it("includes the exact turning point between plot samples in the initial extent", () => {
    const id = "uniform-acceleration";
    const p = { initialVelocity: 2, acceleration: -1.3, duration: 5 };
    const start = positionExtent(simulateHighSchoolExperiment(id, p, 0));
    const stop = positionExtent(simulateHighSchoolExperiment(id, p, 2 / 1.3));
    expect(start.high).toBeCloseTo(2 / 1.3, 12);
    expect(stop.high).toBeCloseTo(start.high, 12);
  });

  it("holds launch height and mass fixed while changing the gravity switch on the tower", () => {
    const p = { dropHeight: 5, mass: 0.25, gravity: 9.8 };
    let change = {};
    const tower = MechanicsApparatus3D({
      ...model("free-fall", p),
      onChange: patch => {
        change = patch;
      },
    });
    run(tower, "月球 1.6 m/s²");
    expect(change).toEqual({ gravity: 1.6 });
    const moon = model("free-fall", { ...p, ...change }).simulation;
    expect(moon.durationSeconds).toBeCloseTo(2.5, 10);
    run(tower, "地球 9.8 m/s²");
    const earth = model("free-fall", { ...p, ...change }).simulation;
    expect(earth.durationSeconds).toBeCloseTo(Math.sqrt(10 / 9.8), 10);
  });

  it("requires fresh contact after switching the physical caliper or micrometer", () => {
    for (const instrument of [0, 1]) {
      let patch = {};
      const input = model("precision-length", { instrument, contactMode: 2 });
      const jaws = ElectricApparatus3D({
        ...input,
        onChange: change => {
          patch = change;
        },
      });
      expect(input.simulation.state.readingValid).toBe(1);
      run(jaws, instrument ? "换游标卡尺" : "换测微器");
      expect(patch).toEqual({ instrument: 1 - instrument, contactMode: 0 });
      expect(model("precision-length", { ...input.parameters, ...patch }).simulation.state.readingValid).toBe(0);
    }
  });

  it("does not power the virtual fan during calibration, reset it at cut-off or add the off intervals", () => {
    const p = {
      controlMode: 1,
      temperatureStart: 20,
      temperatureEnd: 60,
      threshold: 40,
      hysteresis: 4,
      responseTime: 0.6,
      initialRelayOn: 0,
    };
    const [start, stop, restart] = sensorRelayTransitions(p, 12);
    const first = stop.time - start.time;
    expect(poweredSeconds({ ...p, controlMode: 0 }, 12)).toBe(0);
    expect(poweredSeconds(p, start.time * 0.5)).toBe(0);
    expect(poweredSeconds(p, stop.time)).toBeCloseTo(first, 9);
    expect(poweredSeconds(p, (stop.time + restart.time) / 2)).toBeCloseTo(first, 9);
    expect(poweredSeconds(p, restart.time + 0.005)).toBeCloseTo(first + 0.005, 8);
  });
  it("places both faces at physical length even with a negative zero error and renders no-width jaws correctly", () => {
    for (const instrument of [0, 1])
      for (const contactMode of [0, 1, 2])
        for (const objectLengthMm of [0, 12.34, 25])
          for (const zeroErrorMm of [-0.1, 0.04, 0.1]) {
            const p = { instrument, contactMode, objectLengthMm, zeroErrorMm };
            const s = calculatePrecisionLength(p);
            const shape = lengthScale(p, s);
            expect(shape.part).toBe(contactMode === 1 ? 0 : objectLengthMm);
            expect(shape.gap - shape.part).toBeCloseTo(contactMode === 0 ? 3 : 0, 12);
            if (!shape.loose) expect(shape.gap + shape.zero).toBeCloseTo(s.indicatedLengthMm, 10);
          }
  });
  it("changes the winding density, and leaves the invalid DC output without an AC reading", () => {
    let patch = {};
    const start = model("transformer-ratio");
    expect(windingBands(200)).toBeLessThan(windingBands(400));
    const apparatus = MagnetismApparatus3D({
      ...start,
      onChange: p => {
        patch = p;
      },
    });
    run(apparatus, "交换匝数");
    const swapped = model("transformer-ratio", patch);
    expect(swapped.simulation.state.secondaryRmsVoltage).toBeCloseTo(3);
    run(apparatus, "改接直流");
    const invalid = MagnetismApparatus3D(model("transformer-ratio", patch));
    expect(nodes(invalid).filter(n => n.type === Gauge3D)).toHaveLength(0);
  });
  it("only shows magnetic force when it is nonzero and perpendicular to velocity", () => {
    for (const field of [-10, 0, 10])
      for (const ratio of [-1, 0, 1]) {
        const input = model("charged-particle-field", { magneticFieldMicrotesla: field, chargeToMassMillions: ratio }, 0.125);
        const arrows = nodes(MagnetismApparatus3D(input)).filter(n => n.type === Arrow3D);
        expect(arrows).toHaveLength(1 + Number(field !== 0) + Number(field * ratio !== 0));
        if (!field || !ratio) continue;
        const [v, f] = arrows.map(n =>
          new Vector3(...(n.props.end as [number, number, number])).sub(new Vector3(...(n.props.start as [number, number, number])))
        );
        expect(v.dot(f)).toBeCloseTo(0, 9);
        expect(Math.sign(v.x * f.z - v.z * f.x)).toBe(Math.sign(field * ratio));
      }
  });
  it("the length clamp and the variable load affect the live measurement instead of changing a display value alone", () => {
    let patch = {};
    const initial = model("resistivity");
    run(
      ElectricApparatus3D({
        ...initial,
        onChange: p => {
          patch = p;
        },
      }),
      "夹至 0.5 m"
    );
    const half = model("resistivity", patch);
    expect(half.simulation.state.current).toBeCloseTo(2 * initial.simulation.state.current, 10);
    const id = "emf-internal-resistance",
      parameters = defaultHighSchoolParameters(id);
    run(
      SourceCircuit3D({
        experimentId: id,
        parameters,
        simulation: simulateHighSchoolExperiment(id, parameters),
        trajectory: [],
        onParametersChange: p => {
          patch = p;
        },
      }),
      "增大负载电阻"
    );
    const next = simulateHighSchoolExperiment(id, { ...parameters, ...patch }).state;
    expect(next.current).toBeCloseTo(3 / 7);
    expect(next.terminalVoltage).toBeCloseTo(18 / 7);
  });
});

describe("camera framing at three aspect ratios", () => {
  it.each([
    [294, 232],
    [710, 469],
    [960, 556],
  ])("shows both ends of the rail, jaws and suspension points at %d x %d", (w, h) => {
    const camera = new PerspectiveCamera(42, w / h, 0.1, 80);
    camera.zoom = sceneCameraZoom(w, h);
    camera.updateProjectionMatrix();
    const points: Partial<Record<HighSchoolExperimentId, number[][]>> = {
      "uniform-acceleration": [
        [-4.1, 0, 0],
        [4.1, 0, 0],
      ],
      "momentum-conservation": [
        [-4, -0.75, 0],
        [4, -0.75, 0],
        [4.42, 0.7, 0],
      ],
      "projectile-motion": [
        [-3.5, 2.865, 0],
        [3.5, -0.535, 0],
      ],
      "newton-second-law": [
        [3.01, -1.42, 0],
        [-2.64, 0.1, 0],
      ],
      pendulum: [
        [-3.4, 3.12, -0.45],
        [3.4, 3.12, -0.45],
        [3.4, -1.21, 0],
      ],
      "precision-length": [
        [-3.23, -0.55, -0.32],
        [3.72, -0.55, -0.32],
      ],
      "gas-pressure-volume": [
        [-2.6, -0.7, 1.5],
        [3.74, -0.42, 0],
      ],
      "transformer-ratio": [
        [-3.5, 0, 0],
        [3.5, 0, 0],
        [3.3, -0.4, 1.98],
      ],
    };
    for (const [name, positions] of Object.entries(points)) {
      const id = name as HighSchoolExperimentId;
      camera.position.set(...sceneCameraPosition(id, "perspective"));
      camera.lookAt(...sceneCameraTarget(id, "perspective"));
      camera.updateMatrixWorld();
      for (const [x, y, z] of positions) {
        const p = new Vector3(x, y, z).project(camera);
        expect(Math.max(Math.abs(p.x), Math.abs(p.y)), name + " " + [x, y, z]).toBeLessThan(1);
      }
    }
  });
});

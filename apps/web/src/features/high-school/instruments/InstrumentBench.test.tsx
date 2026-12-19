import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  HIGH_SCHOOL_EXPERIMENTS,
  createCapacitorHistory,
  defaultHighSchoolParameters,
  simulateHighSchoolExperiment,
  validatedHighSchoolParameters,
} from "@physics-lab/physics/high-school";
import { collisionScene, collisionVelocityScale } from "../components/flagship/CollisionModelView";
import { createTrajectory } from "../experiments/workbench";
import { pinReading, referenceConditions } from "./comparison";
import { InstrumentBench } from "./InstrumentBench";
import {
  applyGrip,
  dialText,
  dialValue,
  guides,
  handleParameters,
  secondParameters,
  readouts,
  snapValue,
  type BenchId,
  type Lab,
} from "./guide";
import { frameFor, frameGrip, homeFor, limit } from "./framing";
import { painters } from "./painters";
import { Studio, type Camera } from "./studio";
import type { Point } from "./projection";

function setup(id: BenchId, patch: Record<string, number> = {}, time = 0): Lab {
  const parameters = { ...defaultHighSchoolParameters(id), ...patch };
  const history = id === "capacitor-charge" ? createCapacitorHistory("bench") : undefined;
  const t = time === Infinity ? simulateHighSchoolExperiment(id, parameters, 0, history).durationSeconds : time;
  const simulation = simulateHighSchoolExperiment(id, parameters, t, history);
  return {
    experimentId: id,
    parameters,
    simulation,
    capacitorMode: simulation.capacitor?.mode,
    trajectory: createTrajectory(id, parameters, simulation.durationSeconds),
  };
}

// Exercise the actual drawing commands in Node. Browsers silently ignore
// nonfinite coordinates and unmatched restores, masking bad model bindings.
function drawing(width: number, height: number) {
  let saves = 0,
    strokes = 0;
  function numeric(...args: unknown[]) {
    if (args.some(arg => typeof arg === "number" && !Number.isFinite(arg))) throw Error("Nonfinite canvas argument " + args);
  }
  function gradient(...args: number[]) {
    numeric(...args);
    return {
      addColorStop: (n: number, color: string) => {
        if (!Number.isFinite(n) || n < 0 || n > 1 || !color) throw Error("Invalid gradient stop");
      },
    };
  }
  const ctx = new Proxy(
    {
      canvas: { width, height },
      globalAlpha: 1,
      createLinearGradient: gradient,
      createRadialGradient: gradient,
      save() {
        saves++;
      },
      restore() {
        if (--saves < 0) throw Error("restore without save");
      },
      stroke() {
        strokes++;
      },
      fillText(label: string, ...args: number[]) {
        if (/NaN|undefined|Infinity/.test(label)) throw Error("Invalid label " + label);
        numeric(...args);
      },
    },
    {
      get: (target, key) => (Reflect.has(target, key) ? Reflect.get(target, key) : numeric),
      set: (target, key, value) => {
        numeric(value);
        return Reflect.set(target, key, value);
      },
    }
  ) as unknown as CanvasRenderingContext2D;
  return {
    ctx,
    check: () => {
      expect(saves).toBe(0);
      expect(strokes).toBeGreaterThan(0);
    },
  };
}
function paint(lab: Lab, camera = homeFor(lab.experimentId), width = 740, height = 344, aids = true) {
  const { ctx, check } = drawing(width, height);
  const studio = new Studio(ctx, camera, frameFor(lab.experimentId));
  const grip = painters[lab.experimentId](studio, { ...lab, aids, phase: aids ? 0.71 : null });
  check();
  return { studio, grip };
}
const ids = HIGH_SCHOOL_EXPERIMENTS.map(item => item.id).filter((id): id is BenchId => id !== "double-slit");
const noop = () => {};
it("covers all catalogued instruments outside the dedicated optical bench", () => {
  expect(ids).toHaveLength(23);
  for (const table of [guides, handleParameters, painters]) expect(Object.keys(table).sort()).toEqual([...ids].sort());
});
describe.each(ids)("%s", id => {
  it("binds an accessible handle, readings, comparison actions and the experiment clock", () => {
    const lab = setup(id),
      p = handleParameters[id],
      { state, durationSeconds } = lab.simulation;
    expect(p).toBeDefined();
    expect(dialValue(lab)).toBeGreaterThanOrEqual(p.min);
    expect(dialValue(lab)).toBeLessThanOrEqual(p.max);
    expect(dialText(lab)).not.toMatch(/NaN|undefined|—/);
    const html = renderToStaticMarkup(
      <InstrumentBench
        lab={lab}
        running={false}
        reference={null}
        setReference={noop}
        seek={noop}
        toggle={noop}
        onFailure={noop}
        views={null}
      />
    );
    expect(html).toContain('aria-label="装置上调节' + p.label + '"');
    expect(html.includes("启动装置演示")).toBe(durationSeconds > 0);
    expect(html).toContain(guides[id].hint);
    if (guides[id].second) {
      const other = secondParameters[id]!;
      expect(other.key).toBe(guides[id].second?.key);
      expect(html).toContain('aria-label="装置上调节' + other.label + '"');
      const change = vi.fn();
      applyGrip({ ...lab, onParametersChange: change }, other.max, other);
      expect(change).toHaveBeenCalledWith({ [other.key]: other.max });
    }
    for (const action of guides[id].actions(lab.parameters, state, durationSeconds)) {
      expect(html).toContain(action.label);
      if ("patch" in action) {
        const next = { ...lab.parameters, ...action.patch };
        expect(validatedHighSchoolParameters(id, next)).toEqual(next);
      } else if ("time" in action && !action.disabled) {
        expect(action.time).toBeGreaterThanOrEqual(0);
        expect(action.time).toBeLessThanOrEqual(durationSeconds + 1e-9);
      }
    }
    const change = vi.fn(),
      switchMode = vi.fn();
    const callbacks = { ...lab, onParametersChange: change, onCapacitorModeChange: switchMode };
    applyGrip(callbacks, NaN);
    applyGrip(callbacks, dialValue(lab));
    expect(change).not.toHaveBeenCalled();
    expect(switchMode).not.toHaveBeenCalled();
    const target = dialValue(lab) === p.max ? p.min : p.max;
    applyGrip(callbacks, target + (target === p.max ? 1 : -1));
    if (id === "capacitor-charge") {
      expect(switchMode).toHaveBeenCalledWith("discharge");
      applyGrip({ ...callbacks, capacitorSwitchDisabled: true }, 1);
      expect(switchMode).toHaveBeenCalledTimes(1);
      expect(change).not.toHaveBeenCalled();
    } else expect(change).toHaveBeenCalledWith({ [p.key]: target });
  });

  it("keeps the real control and measurements in frame at both parameter limits", () => {
    const def = HIGH_SCHOOL_EXPERIMENTS.find(item => item.id === id)!;
    const base = setup(id);
    const extremes = (key: "min" | "max") => Object.fromEntries(def.parameters.map(p => [p.key, p[key]]));
    const cases = [
      base,
      setup(id, {}, base.simulation.durationSeconds * 0.41),
      setup(id, extremes("min"), Infinity),
      setup(id, extremes("max"), Infinity),
    ];
    for (const lab of cases) {
      const readings = readouts(lab);
      expect(readings).toHaveLength(3);
      for (const r of readings) expect(r.value).not.toMatch(/undefined|NaN|—|Infinity/);
      const near = { angle: 2, tilt: 2 };
      for (const camera of [homeFor(id), near, limit({ angle: 90, tilt: 90 })]) {
        const [w, h] = camera === near ? [740, 324] : [294, 185];
        const { studio, grip } = paint(lab, camera, w, h, camera !== near);
        expect(!!grip.second).toBe(!!guides[id].second);
        if (grip.second) {
          const [a, b] = studio.project(grip.second.point);
          expect(a).toBeGreaterThan(0);
          expect(a).toBeLessThan(w);
          expect(b).toBeGreaterThan(0);
          expect(b).toBeLessThan(h);
        }
        const [x, y] = studio.project(grip.point);
        expect(x).toBeGreaterThan(0);
        expect(x).toBeLessThan(w);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(h);
        const z = 1.26,
          layout = frameGrip([x, y], w, h, z);
        expect(layout.left).toBeGreaterThanOrEqual(20);
        expect(layout.left).toBeLessThanOrEqual(w - 20);
        expect(layout.top).toBeGreaterThanOrEqual(20);
        expect(layout.top).toBeLessThanOrEqual(h - 20);
        expect(layout.left).toBeCloseTo((x - w / 2) * z + w / 2 + layout.tx, 6);
        expect(layout.top).toBeCloseTo((y - h / 2) * z + h / 2 + layout.ty, 6);
        if (grip.valueAt) {
          const actual = snapValue(handleParameters[id], grip.valueAt(0, 0));
          const expected = dialValue(lab);
          if (id === "force-composition" && Math.abs(expected) === 180) expect(Math.abs(actual!)).toBe(180);
          else expect(actual).toBeCloseTo(expected, 5);
        }
      }
    }
  });
});

const poses: Camera[] = [
  { angle: 2, tilt: 2 },
  { angle: 40, tilt: 21 },
  { angle: 51, tilt: 62 },
];
describe.each(poses)("camera $angle / $tilt", camera => {
  it("inverts real projected drags, including angular, quadratic and linear controls", () => {
    const targets: [BenchId, number][] = [
      ["pendulum", 52],
      ["refractive-index", 67],
      ["force-composition", -35],
      ["gas-pressure-volume", 61],
      ["spring-force", 220],
      ["oil-film", 170],
      ["free-fall", 18],
      ["resistivity", 0.4],
      ["emf-internal-resistance", 12],
      ["sensor-control", 60],
      ["centripetal-force", 0.85],
    ];
    for (const [id, n] of targets) {
      const { studio, grip } = paint(setup(id), camera),
        param = handleParameters[id];
      const next = paint(setup(id, { [param.key]: n }), camera).grip;
      const [x, y] = studio.project(grip.point),
        [a, b] = studio.project(next.point);
      expect(snapValue(param, grip.valueAt!(a - x, b - y)), id).toBeCloseTo(n, 5);
    }
  });
});

it.each([0, 0.53, 1])("keeps unequal carts tangent at impact with one speed scale for restitution %s", restitution => {
  const p = { mass1: 2, mass2: 0.1, velocity1: 3, velocity2: -3, separation: 1, restitution };
  const start = setup("momentum-conservation", p),
    t = start.simulation.state.collisionTime;
  const touch = setup("momentum-conservation", p, t),
    end = setup("momentum-conservation", p, 6);
  const contact = collisionScene(touch.parameters, touch.simulation);
  expect(contact.worldCart1 + 0.35).toBeCloseTo(contact.worldCart2 - 0.35, 10);
  const scale = collisionVelocityScale(p, 6);
  for (const lab of [start, touch, end]) {
    const s = lab.simulation.state;
    expect(s.totalMomentum).toBeCloseTo(start.simulation.state.totalMomentum, 10);
    expect(s.x2 - s.x1).toBeGreaterThanOrEqual(-1e-9);
    const { ctx } = drawing(740, 324);
    const studio = new Studio(ctx, homeFor(lab.experimentId), frameFor(lab.experimentId));
    const arrows = vi.spyOn(studio, "arrow");
    painters[lab.experimentId](studio, { ...lab, aids: true, phase: null });
    const [a, b] = arrows.mock.calls;
    expect(a[1][0] - a[0][0]).toBeCloseTo(s.velocity1 * 99 * scale, 8);
    expect(b[1][0] - b[0][0]).toBeCloseTo(s.velocity2 * 99 * scale, 8);
    expect(Math.max(Math.abs(a[1][0]), Math.abs(b[1][0]))).toBeLessThan(430);
  }
});
it("keeps both tension lengths identical, including static balance", () => {
  for (const resistance of [0, 0.05, 2])
    for (const time of [0, 1, 5]) {
      const lab = setup("newton-second-law", { resistance }, time);
      const studio = new Studio(drawing(740, 324).ctx, homeFor(lab.experimentId), frameFor(lab.experimentId));
      const arrows = vi.spyOn(studio, "arrow");
      painters[lab.experimentId](studio, { ...lab, aids: true, phase: null });
      const [pull, friction, tension, weight] = arrows.mock.calls;
      expect(pull[1][0] - pull[0][0]).toBeCloseTo(tension[1][1] - tension[0][1], 8);
      if (lab.simulation.state.acceleration === 0) {
        expect(friction[0][0] - friction[1][0]).toBeCloseTo(weight[0][1] - weight[1][1], 8);
      }
    }
});
it("maps the two length controls to their rulers without changing the primary parameter", () => {
  for (const id of ["pendulum", "spring-force"] as const) {
    const param = secondParameters[id]!,
      lab = setup(id);
    const { studio, grip } = paint(lab),
      next = paint(setup(id, { [param.key]: param.max })).grip;
    const [x, y] = studio.project(grip.second!.point),
      [tx, ty] = studio.project(next.second!.point);
    const update = vi.fn();
    applyGrip({ ...lab, onParametersChange: update }, grip.second!.valueAt!(tx - x, ty - y), param);
    expect(update).toHaveBeenCalledWith({ [param.key]: param.max });
    expect(update).toHaveBeenCalledTimes(1);
  }
});

it("shows the measured pressure ratio with no physical change on view rotation", () => {
  const a = setup("gas-pressure-volume"),
    b = setup("gas-pressure-volume", { volumeMl: 61 });
  expect(a.simulation.state.pressureKPa * 25).toBeCloseTo(b.simulation.state.pressureKPa * 61, 8);
  const before = readouts(a);
  for (const cam of poses) paint(a, cam);
  expect(readouts(a)).toEqual(before);
});

function light(lab: Lab) {
  const { ctx } = drawing(700, 350);
  const studio = new Studio(ctx, homeFor(lab.experimentId), frameFor(lab.experimentId));
  const rays: Point[][] = [],
    electrons: Point[] = [];
  vi.spyOn(studio, "beam").mockImplementation(points => {
    rays.push(points);
  });
  vi.spyOn(studio, "glow").mockImplementation((point, r) => {
    if (r === 17) electrons.push(point);
  });
  painters[lab.experimentId](studio, { ...lab, aids: true, phase: 0.51 });
  return { rays, electrons };
}
it("draws a tangent transmitted ray at the critical angle, then none beyond it", () => {
  const indices = { incidentIndex: 2, transmittedIndex: 1 };
  const critical = setup("refractive-index", { ...indices, incidentAngleDegrees: 30 });
  const rays = light(critical).rays;
  expect(rays).toHaveLength(3);
  expect(rays[2][1][1]).toBeCloseTo(rays[2][0][1], 5);
  const tir = setup("refractive-index", { ...indices, incidentAngleDegrees: 31 });
  expect(readouts(tir)[1].value).toBe("无折射光");
  expect(light(tir).rays).toHaveLength(2);
  expect(light(setup("refractive-index", { transmittedIndex: 1 })).rays).toHaveLength(2);
});
it("removes emission under threshold or without light and shows returning electrons at reverse bias", () => {
  const low = setup("photoelectric-effect", { frequencyTHz: 300, opticalPowerMilliwatts: 5 });
  const off = setup("photoelectric-effect", { opticalPowerMilliwatts: 0 });
  expect(light(low).electrons).toHaveLength(0);
  expect(readouts(low)[2].value).toBe("0");
  expect(light(off)).toEqual({ electrons: [], rays: [] });
  expect(readouts(off)[1].value).toBe("光源关闭");
  const stopped = setup("photoelectric-effect", { collectorVoltage: -5 });
  expect(readouts(stopped)[2].value).toBe("0");
  const paths = light(stopped).electrons;
  expect(paths.length).toBeGreaterThan(0);
  expect(paths.every(([x]) => x < 0)).toBe(true);
});

it("pins only the displayed values and settings, without mutating readings or storing live callbacks", () => {
  const source = setup("pendulum", {}, 0.5),
    pinned = pinReading(source);
  const second = setup("pendulum", { amplitudeDegrees: 45 }, 0.5);
  const conditions = referenceConditions(pinned, second);
  expect(conditions.brief).toContain("0.50 s");
  expect(conditions.brief).toContain("10 °");
  expect(conditions.full).toContain("1 m");
  expect(pinned.readings[1].value).toBe("2.011");
  expect(readouts(second)[1].value).toBe("2.087");
  expect(pinned).not.toHaveProperty("simulation");
  const page = renderToStaticMarkup(
    <InstrumentBench
      lab={second}
      running={false}
      reference={pinned}
      setReference={noop}
      views={null}
      seek={noop}
      toggle={noop}
      onFailure={noop}
    />
  );
  expect(page).toContain("原值 2.011");
  expect(page).toContain("2.087");
  expect(page).toContain("清除对照");
  expect(pinReading(setup("capacitor-charge")).mode).toBe("充电");
});

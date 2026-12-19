import { useEffect, useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Line, OrbitControls } from "@react-three/drei";
import { DataTexture, DoubleSide, LinearFilter, RGBAFormat } from "three";
import { sceneCameraPosition, sceneCameraTarget, sceneCameraZoom, type SceneCameraView } from "./sceneCamera";
import type { ExperimentSceneProps } from "./ExperimentDiagram2D";
import { TrackApparatus3D } from "./TrackApparatus3D";
import { formatMeasurement } from "../experiments/workbench";
import { PROJECTILE_SCENE, projectileSceneGeometry } from "./sceneGeometry";
import { observedMotionTrail, observedTimeMarkers } from "./motionTrail";

import { SceneActionDock } from "./SceneActionLabel";
import { InstrumentReflections, SceneEnvironment3D } from "./SceneEnvironment3D";
import { SceneLabelLayer } from "./SceneLabels";
import { SourceCircuit3D } from "./SourceCircuit3D";
import { Block, Rod, Label, StandFeet } from "./ScenePrimitives3D";
import { CapacitorApparatus3D } from "./CapacitorApparatus3D";
import { MechanicalEnergyApparatus3D } from "./MechanicalEnergyApparatus3D";
import { SpringApparatus3D } from "./SpringApparatus3D";
import { ForceCompositionApparatus3D } from "./ForceCompositionApparatus3D";
import { PendulumApparatus3D } from "./flagship/PendulumApparatus3D";
import { ExpandedApparatus3D } from "./expanded/ExpandedApparatus3D";
import { isExpandedExperiment } from "./expanded/expandedGeometry";

function ContextLossListener({ onContextLost }: { onContextLost: () => void }) {
  const gl = useThree(state => state.gl);
  const callback = useRef(onContextLost);
  callback.current = onContextLost;
  useEffect(() => {
    const canvas = gl.domElement;
    const handleLoss = () => callback.current();
    canvas.addEventListener("webglcontextlost", handleLoss);
    // R3F deliberately loses the context after unmounting a canvas. Removing
    // this listener first keeps normal view changes from triggering a fallback.
    return () => canvas.removeEventListener("webglcontextlost", handleLoss);
  }, [gl]);
  return null;
}

function InterferenceScreen({ points }: { points: Array<{ x: number; y: number }> }) {
  const texture = useMemo(() => {
    const data = new Uint8Array(points.length * 4);
    points.forEach((point, index) => {
      const light = Math.max(0, Math.min(1, point.y));
      data[index * 4] = 12 + Math.round(light * 243);
      data[index * 4 + 1] = 15 + Math.round(light * 174);
      data[index * 4 + 2] = 10 + Math.round(light * 107);
      data[index * 4 + 3] = 255;
    });
    const result = new DataTexture(data, points.length, 1, RGBAFormat);
    result.minFilter = LinearFilter;
    result.magFilter = LinearFilter;
    result.needsUpdate = true;
    return result;
  }, [points]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <mesh position={[3, 0.35, 0]} rotation={[0, -Math.PI / 2, 0]}>
      <planeGeometry args={[3.6, 2.7]} />
      <meshBasicMaterial map={texture} side={DoubleSide} />
    </mesh>
  );
}

function Apparatus({
  experimentId: id,
  parameters: p,
  simulation,
  trajectory,
  capacitorMode,
  onCapacitorModeChange,
  capacitorSwitchDisabled,
  onParametersChange,
}: ExperimentSceneProps) {
  const s = simulation.state;
  if (isExpandedExperiment(id))
    return <ExpandedApparatus3D experimentId={id} parameters={p} simulation={simulation} onChange={onParametersChange} />;
  if (id === "capacitor-charge")
    return (
      <CapacitorApparatus3D
        parameters={p}
        simulation={simulation}
        mode={capacitorMode ?? simulation.capacitor?.mode ?? "open"}
        onModeChange={onCapacitorModeChange}
        switchDisabled={capacitorSwitchDisabled}
      />
    );
  if (id === "mechanical-energy") return <MechanicalEnergyApparatus3D parameters={p} simulation={simulation} />;
  if (id === "force-composition") return <ForceCompositionApparatus3D simulation={simulation} />;
  if (id === "spring-force")
    return <SpringApparatus3D naturalLength={s.naturalLength} length={s.length} loadMassGrams={p.loadMassGrams} />;
  if (id === "uniform-acceleration" || id === "newton-second-law") {
    return (
      <TrackApparatus3D
        experimentId={id}
        parameters={p}
        simulation={simulation}
        trajectory={trajectory}
        onParametersChange={onParametersChange}
      />
    );
  }
  if (id === "projectile-motion") {
    const scene = projectileSceneGeometry(trajectory, { x: s.x, y: s.y }, p.initialHeight);
    const traveled = observedMotionTrail(scene.trajectoryCenters, scene.ballCenter, s.time, simulation.durationSeconds);
    const markers = observedTimeMarkers(scene.trajectoryCenters, s.time, simulation.durationSeconds);
    const height = scene.heightPostEnd[1] + PROJECTILE_SCENE.ballRadius;
    return (
      <group>
        <StandFeet x={3.75} z={0.71} top={PROJECTILE_SCENE.groundY - PROJECTILE_SCENE.platformThickness} />
        <Block position={scene.platformCenter} size={scene.platformSize} color="#284668" surface="metal" />
        <Block position={[0, -0.75, 0.952]} size={[8.29, 0.06, 0.008]} surface="metal" color="#b6cbe4" />
        {Array.from({ length: 41 }, (_, i) => (
          <Line
            key={i}
            points={[
              [0.2 * (i - 20), -0.672, 0.89],
              [0.2 * (i - 20), -0.672, i % 5 ? 0.81 : 0.69],
            ]}
            lineWidth={1}
            color="#bccde1"
          />
        ))}
        <Rod start={[-3.5, PROJECTILE_SCENE.groundY, -0.36]} end={[-3.5, height, -0.36]} radius={0.062} color="#9cb5d0" />
        <Rod start={[-3.5, height, -0.36]} end={[-3.5, height, -0.18]} radius={0.084} color="#efb675" />
        <group position={[-3.5, height, -0.36]} rotation={[0, 0, (p.angleDegrees * Math.PI) / 180]}>
          <Rod start={[0, 0, 0]} end={[0.61, 0, 0]} radius={0.074} color="#d09748" />
          <Rod start={[0.47, 0, 0]} end={[0.54, 0, 0]} radius={0.08} color="#142f4d" />
        </group>
        <Label position={[-3.45, height + 0.77, 0]} anchor={[-3.5, height, -0.35]}>
          {p.angleDegrees}° · {p.initialSpeed} m/s
        </Label>
        <Line points={scene.trajectoryCenters} color="#9ebfd8" lineWidth={1.5} dashed dashSize={0.08} gapSize={0.08} />
        {traveled.length > 1 && <Line points={traveled} color="#56cad7" lineWidth={2.5} />}
        {markers.map((marker, index) => (
          <mesh key={index} position={marker.point} userData={{ equalTimeSeconds: marker.timeSeconds }}>
            <sphereGeometry args={[0.052, 8, 6]} />
            <meshBasicMaterial color="#a6edf3" transparent opacity={0.4 + (0.5 * index) / Math.max(1, markers.length - 1)} />
          </mesh>
        ))}
        <mesh position={scene.ballCenter} castShadow>
          <sphereGeometry args={[PROJECTILE_SCENE.ballRadius, 24, 24]} />
          <meshStandardMaterial color="#e69542" metalness={0.6} roughness={0.3} />
        </mesh>
        <Label position={[0, 3.1, 0]} anchor={scene.ballCenter}>
          x = {formatMeasurement(s.x)} m · y = {formatMeasurement(s.y)} m
        </Label>
      </group>
    );
  }
  if (id === "pendulum") return <PendulumApparatus3D parameters={p} simulation={simulation} onChange={onParametersChange} compact />;
  if (id === "emf-internal-resistance") {
    return (
      <SourceCircuit3D
        experimentId={id}
        parameters={p}
        simulation={simulation}
        trajectory={trajectory}
        onParametersChange={onParametersChange}
      />
    );
  }
  const points = simulation.series.find(series => series.key === "intensity")?.points ?? [];
  const screenZ = (p.screenPositionMm / 20) * 1.8;
  return (
    <group>
      <Block position={[0, -1.2, 0]} size={[8, 0.15, 4.2]} color="#c0c7ae" />
      <Block position={[-3.3, -0.05, 0]} size={[1, 0.55, 0.5]} color="#3b5d42" />
      <Block position={[0, 0.35, -0.95]} size={[0.12, 2.65, 1.55]} color="#859475" />
      <Block position={[0, 0.35, 0.95]} size={[0.12, 2.65, 1.55]} color="#859475" />
      <Block position={[0, 0.35, 0]} size={[0.12, 2.65, 0.24]} color="#859475" />
      <Line
        points={[
          [-2.8, 0.2, 0],
          [0, 0.2, -0.16],
          [3, 0.2, screenZ],
        ]}
        color="#c08842"
        lineWidth={1.5}
      />
      <Line
        points={[
          [-2.8, 0.2, 0],
          [0, 0.2, 0.16],
          [3, 0.2, screenZ],
        ]}
        color="#c08842"
        lineWidth={1.5}
      />
      <Block position={[3.05, 0.35, 0]} size={[0.08, 2.8, 3.75]} color="#1d2e20" />
      <InterferenceScreen points={points} />
      <Line
        points={[
          [2.98, -1, screenZ],
          [2.98, 1.7, screenZ],
        ]}
        color="#dde6bf"
        lineWidth={1}
      />
      <Label position={[-3.3, 0.8, 0]}>相干光源</Label>
      <Label position={[0, 2, 0]}>双缝 · 示意放大</Label>
      <Label position={[3.1, 2.1, 0]}>屏上条纹 · ±20 mm</Label>
    </group>
  );
}

// Preserve the user's orientation and dolly distance during a resize. A narrow
// viewport should reveal more vertical space rather than clipping both ends.
function ResponsiveCamera() {
  const camera = useThree(state => state.camera);
  const size = useThree(state => state.size);
  const invalidate = useThree(state => state.invalidate);
  useLayoutEffect(() => {
    camera.zoom = sceneCameraZoom(size.width, size.height);
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size.width, size.height, invalidate]);
  return null;
}

export default function ExperimentScene3D(
  props: ExperimentSceneProps & {
    onContextLost: () => void;
    actionDock?: RefObject<HTMLDivElement | null>;
    cameraView?: SceneCameraView;
    cameraInteractive?: boolean;
    mobileScene?: boolean;
    showLabels?: boolean;
    labelDock?: RefObject<HTMLDivElement | null>;
  }
) {
  const view = props.cameraView ?? "perspective";
  const cameraPosition = sceneCameraPosition(props.experimentId, view);
  const target = sceneCameraTarget(props.experimentId, view);
  return (
    <Canvas
      className="hs-three-canvas"
      shadows={props.mobileScene ? false : "percentage"}
      frameloop="demand"
      dpr={props.mobileScene ? [1, 1.25] : [1, 1.5]}
      camera={{ position: cameraPosition, fov: 42, near: 0.1, far: 80 }}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
    >
      <ContextLossListener onContextLost={props.onContextLost} />
      {props.experimentId !== "double-slit" && <ResponsiveCamera />}
      <SceneEnvironment3D />
      {!props.mobileScene && props.experimentId !== "double-slit" && <InstrumentReflections />}
      <SceneLabelLayer visible={props.showLabels ?? true} dock={props.labelDock}>
        <SceneActionDock.Provider value={props.actionDock}>
          <Apparatus {...props} />
        </SceneActionDock.Provider>
      </SceneLabelLayer>
      <OrbitControls
        makeDefault
        enabled={props.cameraInteractive ?? true}
        target={target}
        enableDamping
        minDistance={5}
        maxDistance={22}
        maxPolarAngle={Math.PI / 2}
      />
    </Canvas>
  );
}

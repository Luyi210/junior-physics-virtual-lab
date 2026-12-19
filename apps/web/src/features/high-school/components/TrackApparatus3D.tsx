import { Line } from "@react-three/drei";
import { Block, Label, Rod } from "./ScenePrimitives3D";
import { TrackCart } from "./TrackCart3D";
import { memo } from "react";
import { Display3D } from "./Display3D";
import { Arrow3D, SceneAction } from "./expanded/ApparatusPrimitives3D";
import { observedTimeMarkers } from "./motionTrail";
import { reversalPreset, velocityFraction } from "../experiments/apparatusMotion";
import { formatMeasurement, positionExtent } from "../experiments/workbench";
import type { ExperimentSceneProps } from "./ExperimentDiagram2D";
import { NEWTON_SCENE as N, newtonSceneGeometry, uniformDirectionArrowGeometry } from "./sceneGeometry";

const Rail = memo(function Rail({ suspended }: { suspended: boolean }) {
  const half = suspended ? 2.64 : 4.1;
  return (
    <group>
      <Block position={[0, -0.06, 0]} size={[2 * half, 0.26, 0.91]} color="#132a45" />
      <Block position={[0, 0.057, 0]} size={[2 * half, 0.025, 0.945]} surface="metal" color="#96b0c3" />
      <Block position={[0, -0.07, 0.458]} size={[2 * half - 0.15, 0.126, 0.018]} color="#cfdeeb" />
      {[-1, 1].map(side => (
        <group key={side}>
          <Rod start={[-half, 0.1, side * 0.29]} end={[half, 0.1, side * 0.29]} radius={0.025} color="#c4d7e3" />
          <group position={[side * half * 0.747, 0, 0]}>
            <Block position={[0, -1.4, 0]} size={[0.84, 0.2, 1.24]} color="#112338" />
            {[-0.305, 0.305].map(z => (
              <group key={z}>
                <Rod start={[0, -1.35, z]} end={[0, -0.16, z]} radius={0.094} color="#96afc9" />
                <Rod start={[0, -1.3, z]} end={[0, -1.194, z]} radius={0.15} color="#df9c55" />
              </group>
            ))}
          </group>
        </group>
      ))}
      {Array.from({ length: 41 }, (_, i) => (
        <Line
          key={i}
          points={[
            [((i - 20) * (half - 0.1)) / 20, -0.011, 0.469],
            [((i - 20) * (half - 0.1)) / 20, i % 5 ? -0.065 : -0.125, 0.469],
          ]}
          lineWidth={1}
          color="#1c344c"
        />
      ))}
    </group>
  );
});

function RailController({
  value,
  caption,
  left,
  right,
  change,
}: {
  value: string;
  caption: string;
  left: [string, Record<string, number>];
  right: [string, Record<string, number>];
  change?: ExperimentSceneProps["onParametersChange"];
}) {
  return (
    <group position={[0, -1.5, 1.02]}>
      <Block position={[0, 0.24, 0]} size={[3.34, 0.48, 0.82]} color="#1b3854" />
      <Block position={[0, 0.104, 0]} size={[3.35, 0.038, 0.83]} surface="metal" color="#9db3c4" />
      <group position={[0, 0.46, 0]} rotation={[-0.42, 0, 0]}>
        <Block position={[0, 0, 0]} size={[1.763, 0.519, 0.617]} color="#53748b" surface="metal" />
        <Display3D position={[0, 0, 0.312]} width={1.589} height={0.404} text={value} color="#74ecff" />
      </group>
      <Display3D position={[0, 0.217, 0.416]} width={1.42} height={0.205} text={caption} color="#d0e1eb" />
      <SceneAction position={[-1.255, 0.55, 0]} label={left[0]} onClick={change && (() => change(left[1]))} />
      <SceneAction position={[1.255, 0.55, 0]} label={right[0]} onClick={change && (() => change(right[1]))} />
    </group>
  );
}

function Pulley({ distance }: { distance: number }) {
  return (
    <group position={N.pulleyCenter}>
      <Rod start={[-0.56, -0.4, -0.21]} end={[0, 0, -0.21]} radius={0.066} color="#83a4bf" />
      <Rod start={[0, 0, -0.23]} end={[0, 0, 0.095]} radius={0.042} color="#c4d2e5" />
      <group rotation={[0, 0, -distance / (N.pulleyRadius + N.pulleyTubeRadius)]}>
        <mesh rotation={N.pulleyRotation} castShadow>
          <torusGeometry args={[N.pulleyRadius, N.pulleyTubeRadius, 16, 48]} />
          <meshStandardMaterial color="#eead64" metalness={0.69} roughness={0.26} />
        </mesh>
        {Array.from({ length: 3 }, (_, i) => (
          <group key={i} rotation={[0, 0, (i * Math.PI) / 3]}>
            <Rod start={[-0.165, 0, 0]} end={[0.165, 0, 0]} radius={0.014} color="#f4bf79" />
          </group>
        ))}
      </group>
    </group>
  );
}

export function TrackApparatus3D({ experimentId, parameters: p, simulation, onParametersChange: change }: ExperimentSceneProps) {
  const s = simulation.state;
  if (experimentId === "newton-second-law") {
    const scene = newtonSceneGeometry(s.position, p.travelDistance);
    const travel = scene.cartX - N.cartStartX;
    return (
      <group>
        <Rail suspended />
        <RailController
          value={"a " + formatMeasurement(s.acceleration) + " m/s²"}
          caption={"T = " + formatMeasurement(s.tension) + " N"}
          change={change}
          left={["去掉阻力", { resistance: 0 }]}
          right={["挂码 100 g", { hangingMass: 0.1 }]}
        />
        <group position={[0, 0.875, 0]}>
          <TrackCart x={scene.cartX} distance={travel} mass={p.cartMass} color="#197a98" />
        </group>
        <Rod start={[scene.cartX + 0.308, 0.448, 0]} end={scene.cartAnchor} color="#d9ba83" radius={0.028} />
        <Pulley distance={travel} />
        <Line points={scene.ropePoints} color="#ffda90" lineWidth={2} />
        <group position={scene.weightCenter}>
          <mesh castShadow>
            <cylinderGeometry args={[N.weightSize / 2, N.weightSize / 2, N.weightSize, 40]} />
            <meshStandardMaterial color="#ca7a41" metalness={0.68} roughness={0.29} />
          </mesh>
          {[-0.104, 0.104].map(y => (
            <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[N.weightSize / 2, 0.011, 8, 32]} />
              <meshStandardMaterial color="#f6c886" metalness={0.48} />
            </mesh>
          ))}
        </group>
        <Label position={[0, 1.5, 0]}>a = {formatMeasurement(s.acceleration)} m/s²</Label>
        <Label position={[scene.cartX, 1.1, 0]} anchor={[scene.cartX, 0.48, 0]}>
          小车 {formatMeasurement(p.cartMass)} kg
        </Label>
        <Label position={[scene.weightCenter[0] + 0.63, scene.weightCenter[1], 0]} anchor={scene.weightCenter}>
          挂码 {formatMeasurement(p.hangingMass)} kg
        </Label>
      </group>
    );
  }
  const extent = positionExtent(simulation),
    scale = 7 / (extent.high - extent.low);
  const x = -3.5 + (s.position - extent.low) * scale;
  const arrow = uniformDirectionArrowGeometry();
  const v = velocityFraction(p, s.velocity);
  const startX = -3.5 - extent.low * scale;
  const marks = observedTimeMarkers(
    simulation.series.find(line => line.key === "position")?.points ?? [],
    s.time,
    simulation.durationSeconds,
    10
  );
  return (
    <group>
      <Rail suspended={false} />
      <RailController
        value={"v " + formatMeasurement(s.velocity) + " m/s"}
        caption={"x = " + formatMeasurement(s.position) + " m"}
        change={change}
        left={["匀速 1 m/s", { initialVelocity: 1, acceleration: 0 }]}
        right={["先减速再反向", reversalPreset]}
      />
      {v ? (
        <Arrow3D start={[x - 0.719 * v, 0.972, 0]} end={[x + 0.719 * v, 0.972, 0]} color="#5bd7fd" />
      ) : (
        <mesh position={[x, 0.972, 0]}>
          <sphereGeometry args={[0.052, 16, 12]} />
          <meshBasicMaterial color="#73e8ff" />
        </mesh>
      )}
      <Display3D position={[startX, -0.364, 0.475]} text="0 m" color="#def6ff" width={0.525} height={0.199} />
      {marks.map((mark, i) => (
        <mesh key={i} position={[startX + mark.point.y * scale, -0.141, 0.476]}>
          <sphereGeometry args={[0.039, 10, 8]} />
          <meshBasicMaterial color="#42eed6" />
        </mesh>
      ))}
      <Display3D position={[1.65, -0.2, 0.85]} text="+x" color="#ffce83" width={0.51} height={0.227} />
      <group position={[0, 0.875, 0]}>
        <TrackCart x={x} distance={s.position * scale} mass={0.5} color="#196b9a" />
      </group>
      <Label position={[0, 1.6, 0]} anchor={[x, 0.44, 0]}>
        x = {formatMeasurement(s.position)} m · v = {formatMeasurement(s.velocity)} m/s
      </Label>
      <Rod start={arrow.start} end={arrow.shaftEnd} radius={0.028} color="#d59848" />
      <mesh position={arrow.headCenter} rotation={arrow.headRotation}>
        <coneGeometry args={[arrow.headRadius, arrow.headLength, 16]} />
        <meshStandardMaterial color="#dc964b" roughness={0.42} />
      </mesh>
      <Label position={arrow.labelPosition} anchor={arrow.tip}>
        +x 正方向
      </Label>
    </group>
  );
}

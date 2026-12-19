import { CatmullRomCurve3, Vector3 } from 'three';
import { useMemo } from 'react';
import { Line } from '@react-three/drei';
import { formatMeasurement } from '../experiments/workbench';
import { Block, Rod, Label, StandFeet } from './ScenePrimitives3D';
import { SPRING_SCENE, springSceneGeometry } from './springSceneGeometry';

export function SpringApparatus3D({
  naturalLength,
  length,
  loadMassGrams,
}: {
  naturalLength: number;
  length: number;
  loadMassGrams: number;
}) {
  const scene = useMemo(() => springSceneGeometry(naturalLength, length), [naturalLength, length]);
  const coil = useMemo(() => new CatmullRomCurve3(scene.coilPoints.map(xyz => new Vector3(...xyz))), [scene]);
  return (
    <group>
      <StandFeet x={1.48} z={0.91} top={-1.4} />
      <Block position={[0, -1.3, 0]} size={[3.6, 0.2, 2.5]} color="#23445e" surface="metal" />
      <Block position={[0, -1.3, 1.251]} size={[3.48, 0.035, 0.004]} color="#9fb9ce" surface="metal" />
      <Block position={[0.75, -1.04, -0.08]} size={[0.32, 0.33, 0.08]} color="#869fb8" surface="metal" />
      <Rod start={[-1, -1.2, -0.3]} end={[-1, -0.98, -0.3]} radius={0.17} color="#334867" />
      <Rod start={[-1, 2.7, -0.3]} end={[-1, 2.9, -0.3]} radius={0.117} color="#c59353" />
      <Rod start={[-1, -1.2, -0.3]} end={[-1, 2.95, -0.3]} radius={0.06} color="#b3ccde" />
      <Rod start={[-1, 2.8, -0.3]} end={[0, 2.8, 0]} radius={0.045} color="#b3ccde" />
      <mesh castShadow>
        <tubeGeometry args={[coil, 240, 0.019, 8, false]} />
        <meshStandardMaterial color="#9cd9f1" metalness={0.64} roughness={0.28} />
      </mesh>
      <Block position={[0.75, 1, -0.08]} size={[0.32, 3.78, 0.08]} color="#e3d7b8" />
      {scene.ticks.map(tick => (
        <group key={tick.centimetres}>
          <Line
            points={[
              [0.6, tick.worldY, -0.02],
              [tick.major ? 0.79 : 0.7, tick.worldY, -0.02],
            ]}
            color="#667555"
            lineWidth={1}
          />
          {tick.centimetres % 10 === 0 && <Label position={[1, tick.worldY, 0]}>{tick.centimetres}</Label>}
        </group>
      ))}
      <Label position={[1, -0.98, 0]}>cm</Label>
      <Line
        points={[
          [-0.6, scene.worldNaturalEnd, 0],
          [0.6, scene.worldNaturalEnd, 0],
        ]}
        color="#8ccde0"
        dashed
        dashSize={0.08}
        gapSize={0.05}
      />
      <Line
        points={[
          [0, scene.worldEnd, 0],
          [0.6, scene.worldEnd, 0],
        ]}
        color="#f3ae54"
        lineWidth={2}
      />
      <Line
        points={[
          [-0.5, scene.worldTop, 0],
          [-0.6, scene.worldTop, 0],
          [-0.6, scene.worldNaturalEnd, 0],
          [-0.5, scene.worldNaturalEnd, 0],
        ]}
        color="#89caec"
        lineWidth={1}
      />
      <Label position={[-1.5, (scene.worldTop + scene.worldNaturalEnd) / 2, 0]}>L₀ {formatMeasurement(naturalLength * 100)} cm</Label>
      {length > naturalLength && (
        <>
          <Line
            points={[
              [1.3, scene.worldNaturalEnd, 0],
              [1.4, scene.worldNaturalEnd, 0],
              [1.4, scene.worldEnd, 0],
              [1.3, scene.worldEnd, 0],
            ]}
            color="#f3ae54"
            lineWidth={2}
          />
          <Label position={[2.3, (scene.worldNaturalEnd + scene.worldEnd) / 2, 0]}>
            x {formatMeasurement((length - naturalLength) * 100)} cm
          </Label>
        </>
      )}
      {loadMassGrams > 0 && (
        <>
          <Rod start={[0, scene.worldEnd, 0]} end={[0, scene.worldEnd - 0.08, 0]} radius={0.018} color="#cad9e8" />
          <mesh position={scene.weightCenter} castShadow>
            <cylinderGeometry args={[0.24, 0.24, SPRING_SCENE.weightHeight, 24]} />
            <meshStandardMaterial color="#b96b3b" metalness={0.6} roughness={0.35} />
          </mesh>
          <Label position={[-1, scene.weightCenter[1] - 0.15, 0.15]} anchor={scene.weightCenter}>
            {formatMeasurement(loadMassGrams)} g
          </Label>
        </>
      )}
      <Label position={[0, 3.35, 0]}>静态弹簧 · 固定刻度比例</Label>
    </group>
  );
}

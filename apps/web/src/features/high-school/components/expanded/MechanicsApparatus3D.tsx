import { CollisionApparatus3D } from '../flagship/CollisionApparatus3D';
import { Line } from '@react-three/drei';
import { DoubleSide } from 'three';
import { memo } from 'react';
import { Display3D } from '../Display3D';
import { Arrow3D, Bead, Bench, Block, Disc, Gauge3D, Label, Rod, SceneAction } from './ApparatusPrimitives3D';
import { radialScene, verticalDropPoint, type Point3 } from './expandedGeometry';
import type { ExpandedSceneProps } from './expandedSceneTypes';
import { formatMeasurement } from '../../experiments/workbench';
import { calculateFreeFall } from '@physics-lab/physics/high-school';
import { observedTimeMarkers } from '../motionTrail';

// The scale follows downward displacement, measured from the initial ball
// centre. The last major tick sits one radius above the landing surface.
const DropTower = memo(function DropTower({ height }: { height: number }) {
  return (
    <>
      <Disc position={[-1.2, -0.988, 0]} radius={0.365} thickness={0.144} color="#132a46" />
      <Rod start={[-1.2, -0.926, 0]} end={[-1.2, 2.76, 0]} radius={0.082} color="#b8cedd" />
      <Rod start={[-1.2, -0.925, 0]} end={[-1.2, -0.69, 0]} radius={0.143} color="#df9e56" />
      <Rod start={[-1.2, 2.65, 0]} end={[0, 2.65, 0]} radius={0.067} color="#b8cedd" />
      <Block position={[-1.2, 2.65, 0]} size={[0.328, 0.352, 0.348]} color="#25476a" />
      <Rod start={[-1.2, 2.65, 0.168]} end={[-1.2, 2.65, 0.245]} radius={0.086} color="#f3bc72" />
      <Disc position={[0, 2.58, 0]} radius={0.39} thickness={0.29} color="#205071" />
      <Disc position={[0, 2.42, 0]} radius={0.34} thickness={0.108} color="#c2884b" />
      <mesh position={[0, 0.65, 0]}>
        <cylinderGeometry args={[0.347, 0.347, 3.418, 48, 1, true]} />
        <meshStandardMaterial
          color="#9ae6ff"
          metalness={0.06}
          roughness={0.13}
          transparent
          opacity={0.105}
          side={DoubleSide}
          depthWrite={false}
        />
      </mesh>
      {[-1.006, 2.32].map(y => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.35, 0.049, 10, 48]} />
          <meshStandardMaterial color="#afc7d8" roughness={0.22} metalness={0.54} />
        </mesh>
      ))}
      <Block position={[1.21, 0.65, -0.083]} size={[0.82, 3.42, 0.152]} color="#294360" />
      <Block position={[0.969, 0.65, 0.006]} size={[0.272, 3.334, 0.024]} color="#d7e7ef" surface="metal" />
      <Block position={[1.21, -1.038, -0.09]} size={[0.99, 0.044, 0.52]} color="#112940" />
      {Array.from({ length: 51 }, (_, i) => {
        const major = i % 10 === 0,
          y = verticalDropPoint(i, 50).world[1];
        const length = major ? 0.251 : i % 5 === 0 ? 0.187 : 0.111;
        const mark = major ? formatMeasurement((height * i) / 50, 2) + ' m' : '';
        return (
          <group key={i}>
            <Block position={[0.838 + length / 2, y, 0.022]} size={[length, major ? 0.026 : 0.012, 0.012]} color="#0d2a3f" />
            {major && (
              <>
                <Display3D position={[1.365, y, 0]} text={mark} width={0.466} height={0.193} color="#e1f3ff" />
                <Label position={[2.04, y, 0.025]} anchor={[0.86, y, 0.026]}>
                  ↓ {mark}
                </Label>
              </>
            )}
          </group>
        );
      })}
      <Display3D position={[1.21, 2.51, 0]} text="↓ x / m" width={0.82} height={0.23} color="#ffc779" />
      <Block position={[1.21, 2.47, -0.094]} size={[0.85, 0.282, 0.18]} color="#162b41" />
    </>
  );
});

export function MechanicsApparatus3D({ experimentId: id, parameters: p, simulation, onChange }: ExpandedSceneProps) {
  const s = simulation.state;
  if (id === 'centripetal-force') {
    const point = radialScene(s).world;
    const center: Point3 = [0, -0.5, 0],
      vectorStart: Point3 = [point[0], -0.27, point[2]];
    const inward: Point3 = [0, -0.27, 0];
    const tangent: Point3 = [point[0] + (1.5 * s.vx) / (s.speed || 1), -0.27, point[2] - (1.5 * s.vy) / (s.speed || 1)];
    return (
      <Bench>
        <Disc position={[0, -0.95, 0]} radius={2.04} thickness={0.22} color="#141f36" />
        <Disc position={[0, -0.84, 0]} radius={3.19} color="#9bb8c9" />
        <Disc position={[0, -0.76, 0]} thickness={0.045} radius={3.16} color="#12334c" />
        <Disc position={[0, -0.63, 0]} radius={0.18} thickness={0.21} color="#efb16b" />
        {[1, 2, 3].map(r => (
          <mesh key={r} position={[0, -0.73, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[r - 0.008, r + 0.008, 96]} />
            <meshBasicMaterial color="#658399" />
          </mesh>
        ))}
        <mesh position={[0, -0.73, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[3.05, 3.11, 96]} />
          <meshStandardMaterial color="#f0bb72" roughness={0.32} metalness={0.6} />
        </mesh>
        <Line
          points={Array.from(
            { length: 97 },
            (_, i): Point3 => [p.radius * 3 * Math.cos((i * Math.PI) / 48), -0.71, p.radius * 3 * Math.sin((i * Math.PI) / 48)]
          )}
          color="#64dbfb"
          dashed
          dashSize={0.12}
          gapSize={0.1}
        />
        <Rod start={center} end={point} color="#c2d4e0" radius={0.035} />
        <Bead position={point} radius={0.17} color="#edaa4b" />
        {s.speed > 0 && (
          <>
            <Arrow3D start={vectorStart} end={tangent} color="#66e1fa" />
            <Arrow3D start={vectorStart} end={inward} color="#ffc573" />
          </>
        )}
        <Label position={[0, 1.1, 0]}>向心力 {formatMeasurement(s.force)} N · 箭头仅示方向</Label>
        <SceneAction
          position={[-3.56, -0.99, 1.45]}
          label="减小半径"
          onClick={onChange && (() => onChange({ radius: Math.max(0.1, p.radius - 0.1) }))}
        />
        <SceneAction
          position={[3.56, -0.99, 1.45]}
          label="增大半径"
          onClick={onChange && (() => onChange({ radius: Math.min(1, p.radius + 0.1) }))}
        />
      </Bench>
    );
  }
  if (id === 'free-fall') {
    const point = verticalDropPoint(s.position, p.dropHeight);
    const samples = Array.from(
      { length: 17 },
      (_, index) => verticalDropPoint(calculateFreeFall(p, (simulation.durationSeconds * index) / 16).position, p.dropHeight).world
    );
    const marks = observedTimeMarkers(samples, s.time, simulation.durationSeconds);
    return (
      <Bench>
        <DropTower height={p.dropHeight} />
        {s.time > 0 && <Line points={[[0, 2.2, 0] as Point3, point.world]} color="#57c7d1" lineWidth={2.5} />}
        {marks.map((mark, index) => (
          <mesh key={index} position={mark.point} userData={{ fallSampleTimeSeconds: mark.timeSeconds }}>
            <sphereGeometry args={[0.047, 10, 8]} />
            <meshBasicMaterial color="#b8f4f5" transparent opacity={0.4 + (0.5 * index) / Math.max(1, marks.length - 1)} />
          </mesh>
        ))}
        <Line
          points={[
            [0.17, point.world[1], 0],
            [0.838, point.world[1], 0.03],
          ]}
          color="#ffc46a"
          lineWidth={1.7}
          dashed
          dashSize={0.094}
          gapSize={0.055}
        />
        <Bead position={point.world} radius={0.16} color="#e6a145" />
        <Gauge3D position={[-2.46, -0.735, 1.2]} label="下落时间" value={s.time} unit="s" />
        <Gauge3D position={[3.14, -0.735, -0.92]} label="g" value={p.gravity} unit="m/s²" />
        <SceneAction position={[2.38, -0.99, 1.23]} label="地球 9.8 m/s²" onClick={onChange && (() => onChange({ gravity: 9.8 }))} />
        <SceneAction position={[3.44, -0.99, 1.23]} label="月球 1.6 m/s²" onClick={onChange && (() => onChange({ gravity: 1.6 }))} />
        <Label position={[0, 3.14, 0]} anchor={[0, 2.2, 0]}>
          从静止释放 · 标尺向下量位移
        </Label>
      </Bench>
    );
  }
  return <CollisionApparatus3D experimentId={id} parameters={p} simulation={simulation} onChange={onChange} />;
}

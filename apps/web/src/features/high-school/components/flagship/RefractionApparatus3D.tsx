import { Line } from '@react-three/drei';
import { Arrow3D, Bench, Block, Label, Rod, SceneAction, TransparentBox } from '../expanded/ApparatusPrimitives3D';
import type { ExpandedSceneProps } from '../expanded/expandedSceneTypes';
import { formatRefractionAngle, refractionAnglePoint, refractionBoardPoint, refractionRays } from './RefractionGeometry';

export function RefractionApparatus3D({ parameters: p, simulation, onChange }: ExpandedSceneProps) {
  const s = simulation.state,
    rays = refractionRays(s),
    o = refractionBoardPoint(rays.origin);
  const source = refractionBoardPoint(rays.incident);
  return (
    <Bench>
      <Block position={[0, -0.796, 0]} size={[5.22, 0.526, 4.46]} color="#142c46" surface="metal" />
      {[-1, 1].map(d => (
        <TransparentBox key={d} position={[0, -0.504, d * 1.11]} size={[5.22, 0.056, 2.22]} color={d < 0 ? '#3a6793' : '#53dce9'} />
      ))}
      <Rod start={[-2.6, -0.464, 0]} end={[2.6, -0.464, 0]} radius={0.015} color="#d3dfeb" />
      <Line
        points={[
          [0, -0.455, -2.44],
          [0, -0.455, 2.44],
        ]}
        color="#b0cfe5"
        lineWidth={1.5}
        dashed
        dashSize={0.09}
        gapSize={0.059}
      />
      <mesh position={[0, -0.464, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.105, 2.134, 96]} />
        <meshBasicMaterial color="#94b9d2" />
      </mesh>
      {Array.from({ length: 72 }, (_, i) => {
        const a = (i * Math.PI) / 36;
        const r = i % 6 ? 2.054 : 1.89;
        return (
          <Rod
            key={i}
            start={[r * Math.sin(a), -0.461, r * Math.cos(a)]}
            end={[2.107 * Math.sin(a), -0.461, 2.107 * Math.cos(a)]}
            radius={i % 6 ? 0.008 : 0.015}
            color="#a3bdce"
          />
        );
      })}
      <Rod start={[source[0] * 1.117, -0.39, source[2] * 1.117]} end={[source[0], -0.39, source[2]]} radius={0.09} color="#dfa654" />
      <Arrow3D start={source} end={o} color="#ffaf5c" />
      {p.incidentIndex !== p.transmittedIndex && <Arrow3D start={o} end={refractionBoardPoint(rays.reflected)} color="#f98976" />}
      {Boolean(s.transmissionValid) && <Arrow3D start={o} end={refractionBoardPoint(rays.transmitted)} color="#56e7fd" />}
      {s.incidentAngleDegrees > 0 && (
        <Line
          points={Array.from({ length: 25 }, (_, i) =>
            refractionBoardPoint(refractionAnglePoint((s.incidentAngleDegrees * i) / 24, 49, 'incident'))
          )}
          color="#ffc48a"
          lineWidth={2}
        />
      )}
      {Boolean(s.transmissionValid) && s.refractedAngleDegrees > 0 && (
        <Line
          points={Array.from({ length: 25 }, (_, i) =>
            refractionBoardPoint(refractionAnglePoint((s.refractedAngleDegrees * i) / 24, 60, 'transmitted'))
          )}
          color="#56e7fd"
          lineWidth={2}
        />
      )}
      <Label position={[-2.5, 0.2, -1.3]}>n₁ {p.incidentIndex}</Label>
      <Label position={[-2.5, 0.2, 1.3]}>n₂ {p.transmittedIndex}</Label>
      <Label position={[0, 0.15, -2.7]}>法线 · 0°</Label>
      <Label position={[0, 1.4, 0]}>
        i {formatRefractionAngle(s.incidentAngleDegrees)}　r{' '}
        {s.transmissionValid ? formatRefractionAngle(s.refractedAngleDegrees) : '无折射光'}
      </Label>
      <Label position={[0, 1.95, 0]}>
        {s.totalInternalReflection
          ? '超过临界 · 全反射'
          : Math.abs(s.refractedAngleDegrees - 90) < 1e-7
            ? '临界掠射 · 沿界面'
            : '光路在台面展开 · 角度从法线量起'}
      </Label>
      <SceneAction
        position={[-3.36, -0.99, 1.55]}
        label="全反射示例"
        onClick={onChange && (() => onChange({ incidentIndex: 1.5, transmittedIndex: 1, incidentAngleDegrees: 55 }))}
      />
      <SceneAction
        position={[3.36, -0.99, 1.55]}
        label="交换两侧介质"
        onClick={onChange && (() => onChange({ incidentIndex: p.transmittedIndex, transmittedIndex: p.incidentIndex }))}
      />
    </Bench>
  );
}

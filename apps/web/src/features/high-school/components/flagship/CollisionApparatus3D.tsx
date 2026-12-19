import { TrackCart } from '../TrackCart3D';
import { Arrow3D, Bench, Block, Label, Rod } from '../expanded/ApparatusPrimitives3D';
import type { ExpandedSceneProps } from '../expanded/expandedSceneTypes';
import { collisionScene, collisionVelocityScale } from './CollisionModelView';
import { formatMeasurement } from '../../experiments/workbench';

export function CollisionApparatus3D({ parameters: p, simulation }: ExpandedSceneProps) {
  const s = simulation.state,
    scene = collisionScene(p, simulation);
  const k = collisionVelocityScale(p, simulation.durationSeconds) * 0.96;
  return (
    <Bench>
      <Block position={[0, -0.925, 0]} size={[8, 0.27, 1]} color="#152b41" />
      <Block position={[0, -0.801, 0]} size={[7.98, 0.02, 1.015]} color="#adc5d2" surface="metal" />
      {[-0.29, 0.29].map(z => (
        <Rod key={z} start={[-4, -0.77, z]} end={[4, -0.77, z]} radius={0.02} color="#c5d9f2" />
      ))}
      <TrackCart x={scene.worldCart1} distance={scene.worldPosition(s.x1 - scene.initialX1)} color="#1377a7" mass={p.mass1} />
      <TrackCart x={scene.worldCart2} distance={scene.worldPosition(s.x2 - scene.initialX2)} color="#cd6031" mass={p.mass2} />
      <Label position={[-2.13, 1.12, 0]} anchor={[scene.worldCart1, -0.42, 0]}>
        蓝车 · {formatMeasurement(p.mass1)} kg
      </Label>
      <Label position={[2.13, 1.12, 0]} anchor={[scene.worldCart2, -0.42, 0]}>
        橙车 · {formatMeasurement(p.mass2)} kg
      </Label>
      {Math.abs(s.velocity1) > 1e-10 && (
        <Arrow3D start={[scene.worldCart1, 0.35, 0]} end={[scene.worldCart1 + s.velocity1 * k, 0.35, 0]} color="#69e0fc" />
      )}
      {Math.abs(s.velocity2) > 1e-10 && (
        <Arrow3D start={[scene.worldCart2, 0.7, 0]} end={[scene.worldCart2 + s.velocity2 * k, 0.7, 0]} color="#ffae66" />
      )}
      {[-1, -0.5, 0, 0.5, 1].map(f => (
        <group key={f}>
          <Rod start={[f * 3.1, -0.77, 0.55]} end={[f * 3.1, -0.77, 0.7]} radius={0.01} color="#bdd8eb" />
          <Label position={[f * 3.1, -0.74, 1.05]} anchor={[f * 3.1, -0.77, 0.62]}>
            {formatMeasurement(f * scene.extent, 2)} m
          </Label>
        </group>
      ))}
      <Label position={[0, 1.82, 0]} anchor={[(scene.worldCart1 + scene.worldCart2) / 2, -0.4, 0]}>
        {s.collided ? '碰后对照' : s.collisionWithinWindow ? '碰前 · 先预测' : '本观察窗内不相碰'} · e=
        {formatMeasurement(p.restitution)}
      </Label>
      <Label position={[0, -1, 2.04]} anchor={[scene.worldCart1 + 0.35, -0.4, 0]}>
        位置以接触端为准 · 向右为正
      </Label>
    </Bench>
  );
}

import { Line } from '@react-three/drei';
import type { HighSchoolSimulation } from '@physics-lab/physics/high-school';
import { Block, Rod, Label, StandFeet } from './ScenePrimitives3D';
import { formatMeasurement } from '../experiments/workbench';
import { mechanicalEnergyGeometry, MECHANICAL_ENERGY_GEOMETRY as G } from './mechanicalEnergyGeometry';

export function MechanicalEnergyApparatus3D({
  parameters,
  simulation,
}: {
  parameters: Record<string, number>;
  simulation: HighSchoolSimulation;
}) {
  const s = simulation.state;
  const scene = mechanicalEnergyGeometry(parameters.dropHeight, s.position);
  const initialEnergy = s.potentialEnergy + s.potentialEnergyLoss;
  const energies = [
    { key: 'potentialEnergy', label: '势能', color: '#369ec7' },
    { key: 'kineticEnergy', label: '动能', color: '#e79545' },
    { key: 'dissipatedEnergy', label: '耗散', color: '#a881d2' },
  ];
  return (
    <group>
      <group position={[1, 0, 0]}>
        <StandFeet x={2.55} z={0.73} top={G.worldFloorY - 0.2} />
        <Block position={[0, G.worldFloorY - 0.1, 0]} size={[5.8, 0.2, 2]} color="#19334d" surface="metal" />
      </group>
      <Rod start={[-1.2, -1.2, -0.2]} end={[-1.2, -0.97, -0.2]} radius={0.15} color="#dfae60" />
      <Block position={[0.65, -1.15, -0.05]} size={[0.34, 0.12, 0.13]} color="#84a7c9" surface="metal" />
      <Rod start={[-1.2, G.worldFloorY, -0.2]} end={[-1.2, 2.85, -0.2]} radius={0.055} color="#9ebad7" />
      <Rod
        start={[-1.2, scene.worldReleaseY + 0.3, -0.2]}
        end={[G.worldBallX, scene.worldReleaseY + 0.3, 0]}
        radius={0.045}
        color="#c1daeb"
      />
      <Block position={[G.worldBallX, scene.worldReleaseY + 0.25, 0]} size={[0.45, 0.14, 0.3]} color="#2e5874" />
      <Block
        position={[0.65, (scene.worldReleaseY + scene.worldEndY) / 2, -0.05]}
        size={[0.27, scene.worldReleaseY - scene.worldEndY + 0.15, 0.08]}
        color="#e5dbc0"
      />
      {scene.ticks.map(tick => (
        <group key={tick.distance}>
          <Line
            points={[
              [0.51, tick.worldY, 0.01],
              [tick.major ? 0.72 : 0.62, tick.worldY, 0.01],
            ]}
            color="#607553"
            lineWidth={1}
          />
          {tick.major && <Label position={[1, tick.worldY, 0.04]}>{formatMeasurement(tick.distance, 1)}</Label>}
        </group>
      ))}
      <Line
        points={[
          [G.worldBallX, scene.worldReleaseY, 0],
          [0.5, scene.worldReleaseY, 0],
        ]}
        color="#829174"
        dashed
        dashSize={0.05}
        gapSize={0.04}
      />
      {scene.worldReleaseY > scene.worldY && (
        <Block
          position={[G.worldBallX, (scene.worldReleaseY + scene.worldY) / 2, -0.03]}
          size={[0.07, scene.worldReleaseY - scene.worldY, 0.012]}
          color="#e8d5ad"
        />
      )}
      <mesh position={[G.worldBallX, scene.worldY, 0]} castShadow>
        <sphereGeometry args={[G.worldBallRadius, 24, 24]} />
        <meshStandardMaterial color="#b96a3b" metalness={0.55} roughness={0.32} />
      </mesh>
      <Line
        points={[
          [G.worldBallX, scene.worldY, 0],
          [0.5, scene.worldY, 0],
        ]}
        color="#b96a3b"
        dashed
        dashSize={0.04}
        gapSize={0.04}
      />
      <Label position={[-0.35, 3.15, 0]}>同步释放 · 装置尺寸示意</Label>
      <Label position={[1, scene.worldReleaseY + 0.25, 0.1]}>下降 / m</Label>
      {energies.map((energy, index) => {
        const value = s[energy.key];
        const height = initialEnergy > 0 ? Math.max(0, Math.min(1, value / initialEnergy)) * 1.7 : 0;
        const x = 2 + index * 0.65;
        return (
          <group key={energy.key}>
            <Block position={[x, -0.35, -0.1]} size={[0.33, 1.7, 0.07]} color="#1e3045" />
            {height > 1e-6 && <Block position={[x, -1.2 + height / 2, 0]} size={[0.33, height, 0.15]} color={energy.color} />}
            <Label position={[x, -1.1, 0.5]} anchor={[x, -0.35, 0]}>
              {energy.label}
            </Label>
            <Label position={[x, 0.8, 0]}>{formatMeasurement(value, 2)} J</Label>
          </group>
        );
      })}
      <Label position={[2.6, 1.5, 0]}>同一能量比例 · 耗散另计</Label>
    </group>
  );
}

import { Html, Line, RoundedBox } from '@react-three/drei';
import { Block, Label, Rod } from '../ScenePrimitives3D';
import { Arrow3D } from '../expanded/ApparatusPrimitives3D';
import { formatMeasurement } from '../../experiments/workbench';
import { PendulumControlBar, usePendulumControls, type PendulumInstrumentProps } from './PendulumControls';
import { PENDULUM_WORLD, pendulumGeometry, pendulumWorldPoint } from './PendulumGeometry';
import './PendulumInstrument.css';

export function PendulumApparatus3D(props: PendulumInstrumentProps & { compact?: boolean }) {
  const { parameters, simulation, onChange } = props;
  const geometry = pendulumGeometry(parameters, simulation.state),
    controls = usePendulumControls(props);
  const pivot = PENDULUM_WORLD.pivot,
    equilibrium = pendulumWorldPoint(0, -parameters.length);
  return (
    <group>
      <RoundedBox position={[0, -1.25, 0]} args={[7.5, 0.2, 2.5]} radius={0.06} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial color="#294359" metalness={0.42} roughness={0.35} />
      </RoundedBox>
      <Block position={[0, -1.37, 0]} size={[7.42, 0.04, 2.42]} color="#c2dbea" surface="metal" />
      {[-3.4, 3.4].flatMap(x =>
        [-0.94, 0.94].map(z => (
          <mesh key={x + '-' + z} position={[x, -1.445, z]}>
            <cylinderGeometry args={[0.16, 0.18, 0.11, 24]} />
            <meshStandardMaterial color="#182a3f" />
          </mesh>
        ))
      )}
      {[-3.4, 3.4].map(x => (
        <group key={'collar' + x}>
          <Block position={[x, 2.95, -0.45]} size={[0.36, 0.32, 0.39]} color="#1a364e" />
          {[-0.095, 0.095].map(dx => (
            <Rod key={dx} start={[x + dx, 2.95, -0.26]} end={[x + dx, 2.95, -0.22]} color="#f0bc74" radius={0.043} />
          ))}
          <Rod start={[x, -1, -0.45]} end={[x, -0.79, -0.45]} radius={0.135} color="#28445c" />
          <Rod start={[x, -0.85, -0.45]} end={[x, -0.81, -0.45]} radius={0.138} color="#eca95a" />
        </group>
      ))}
      {[-3.4, 3.4].map(x => (
        <group key={x}>
          <Block position={[x, -1.08, -0.45]} size={[0.5, 0.18, 1.7]} color="#315067" />
          <Rod start={[x, -1, -0.45]} end={[x, 2.95, -0.45]} radius={0.07} color="#b0c9df" />
        </group>
      ))}
      <Rod start={[-3.4, 2.95, -0.45]} end={[3.4, 2.95, -0.45]} radius={0.07} color="#b0c9df" />
      <Block position={[0, 2.95, -0.45]} size={[0.4, 0.2, 0.3]} color="#375773" />
      <Rod start={[0, 2.95, -0.45]} end={pivot} radius={0.04} color="#e7ba7f" />
      <mesh position={pivot}>
        <sphereGeometry args={[0.055, 16, 12]} />
        <meshStandardMaterial color="#ffbd60" metalness={0.35} />
      </mesh>
      <Rod start={pivot} end={geometry.worldBob} radius={0.012} color="#efeadb" />
      <Line points={[pivot, equilibrium]} color="#87e9ff" dashed dashSize={0.065} gapSize={0.06} lineWidth={1} />
      <Line points={geometry.arc.map(point => point.world)} color="#87e9ff" dashed dashSize={0.055} gapSize={0.065} lineWidth={1} />
      <Line points={[pivot, geometry.release.world]} color="#f8bb77" dashed dashSize={0.055} gapSize={0.065} lineWidth={1} />
      <mesh position={geometry.release.world}>
        <torusGeometry args={[0.23, 0.014, 8, 40]} />
        <meshStandardMaterial color="#ffc675" transparent opacity={0.75} />
      </mesh>
      <mesh position={geometry.worldBob} castShadow userData={{ pendulumBob: true }}>
        <sphereGeometry args={[PENDULUM_WORLD.bobRadius, 32, 24]} />
        <meshStandardMaterial color="#e59a44" metalness={0.62} roughness={0.3} />
      </mesh>
      {geometry.worldArrow && <Arrow3D {...geometry.worldArrow} color="#72ebcb" />}
      <Rod start={[-2.9, pivot[1], -0.4]} end={[-2.9, pendulumWorldPoint(0, -2)[1], -0.4]} radius={0.015} color="#a0bacb" />
      {[0, 0.5, 1, 1.5, 2].map(length => {
        const y = pendulumWorldPoint(0, -length)[1];
        return (
          <group key={length}>
            <Rod start={[-3, y, -0.4]} end={[-2.8, y, -0.4]} radius={0.012} color="#cce5f7" />
            {(!props.compact || Number.isInteger(length)) && <Label position={[-3.25, y, -0.4]}>{length} m</Label>}
          </group>
        );
      })}
      <Label position={[0, 3.45, 0]}>摆长 {formatMeasurement(parameters.length, 2)} m · 悬点至球心</Label>
      <Label position={[2.5, 2.15, 0]}>{geometry.directionLabel}</Label>
      <Label position={[0, -1, 0.7]}>平衡线 · 计时起止须同向经过</Label>
      {!props.compact && (
        <Html position={[0, -0.96, 1.7]} center>
          <div className="hs-pendulum-three-controls">
            <PendulumControlBar
              angle={parameters.amplitudeDegrees}
              setAngle={controls.setAngle}
              stepAngle={controls.stepAngle}
              disabled={!onChange}
            />
            <p>改角度回到释放点并暂停 · 周期数由你计数</p>
          </div>
        </Html>
      )}
      <Label position={[0, -1.48, 1.5]}>固定米比例 · 球体与支架尺寸示意</Label>
    </group>
  );
}

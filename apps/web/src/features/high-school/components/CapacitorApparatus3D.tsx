import { Line } from '@react-three/drei';
import type { ThreeEvent } from '@react-three/fiber';
import { Display3D } from './Display3D';
import { Block, Label, Rod, StandFeet } from './ScenePrimitives3D';
import { formatMeasurement } from '../experiments/workbench';
import { signedCapacitorReading, useCapacitorModeRequest, type CapacitorSceneProps } from './CapacitorSwitchControl';
import {
  CAPACITOR_BOARD as B,
  CAPACITOR_MODES,
  CAPACITOR_WIRES,
  capacitorCurrentArrow,
  capacitorPlateSigns,
  capacitorSwitchEnd,
  capacitorWorldPoint,
  isCapacitorSwitchClick,
  type CapacitorPoint3,
} from './capacitorGeometry';

function DirectionArrow({
  start,
  end,
  direction,
  color,
}: {
  start: CapacitorPoint3;
  end: CapacitorPoint3;
  direction: number;
  color: string;
}) {
  return (
    <group>
      <Rod start={start} end={end} radius={0.018} color={color} />
      <mesh position={end} rotation={[0, 0, direction > 0 ? -Math.PI / 2 : Math.PI / 2]}>
        <coneGeometry args={[0.065, 0.18, 16]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}
function PlateCharge({ z, sign }: { z: number; sign: '+' | '−' | null }) {
  if (!sign) return null;
  return (
    <group userData={{ capacitorChargeSign: sign }}>
      {[2.33, 2.625, 2.92].map(x => (
        <group key={x}>
          <Rod start={[x - 0.07, -0.15, z]} end={[x + 0.07, -0.15, z]} radius={0.012} color="#fff7e1" />
          {sign === '+' && <Rod start={[x, -0.22, z]} end={[x, -0.08, z]} radius={0.012} color="#fff7e1" />}
        </group>
      ))}
    </group>
  );
}
export function CapacitorApparatus3D(props: CapacitorSceneProps) {
  const requestMode = useCapacitorModeRequest(props);
  const s = props.simulation.state,
    arrow = capacitorCurrentArrow(s.current),
    signs = capacitorPlateSigns(s.charge);
  const disabled = props.switchDisabled || !props.onModeChange;
  return (
    <group>
      <StandFeet x={3.68} z={1.66} top={-0.87} />
      <Block position={[0, -0.74, 0]} size={[8.4, 0.26, 4.2]} color="#173954" surface="metal" />
      {CAPACITOR_WIRES.map(wire => (
        <Line
          key={wire.id}
          userData={{ capacitorWire: wire.id }}
          points={wire.points.map(point => capacitorWorldPoint(point))}
          color={wire.branch === 'voltmeter' ? '#86e4ff' : '#ffb476'}
          lineWidth={wire.branch === 'voltmeter' ? 2 : 3}
        />
      ))}
      <Block position={[-3.25, -0.2, 0.025]} size={[0.8, 0.7, 0.3]} color="#307da1" />
      <Label position={[-3.25, 0.52, 0.025]}>电源 {formatMeasurement(props.parameters.emf)} V</Label>
      <Label position={[-3.75, -0.1, -0.18]}>＋</Label>
      <Label position={[-3.75, -0.1, 0.25]}>−</Label>
      <Block position={[0, -0.36, -0.6875]} size={[0.625, 0.38, 0.42]} color="#ba966b" />
      <Label position={[0, 0.22, -0.6875]}>R {formatMeasurement(props.parameters.resistanceKOhm)} kΩ</Label>
      <Block position={[1.125, -0.3, -0.6875]} size={[0.625, 0.5, 0.58]} color="#98acbc" />
      <Display3D
        position={[1.125, -0.047, -0.6875]}
        width={0.57}
        height={0.33}
        text={signedCapacitorReading(s.current, 1000) + ' mA'}
        tilt={-Math.PI / 2}
      />
      <Label position={[1.125, 0.35, -0.6875]} anchor={[1.125, -0.047, -0.6875]}>
        A · {signedCapacitorReading(s.current, 1000)} mA
      </Label>
      <Block position={[3.75, -0.3, 0.2125]} size={[0.6, 0.5, 0.5]} color="#98acbc" />
      <Display3D
        position={[3.75, -0.047, 0.2125]}
        width={0.54}
        height={0.29}
        text={signedCapacitorReading(s.voltage) + ' V'}
        tilt={-Math.PI / 2}
      />
      <Label position={[3.75, 0.4, 0.2125]} anchor={[3.75, -0.047, 0.2125]}>
        V · {signedCapacitorReading(s.voltage)} V
      </Label>
      <group userData={{ capacitorPlate: 'P' }}>
        <Block position={[2.625, -0.225, 0]} size={[0.9, 0.65, 0.045]} color="#b77548" />
      </group>
      <group userData={{ capacitorPlate: 'N' }}>
        <Block position={[2.625, -0.225, 0.4375]} size={[0.9, 0.65, 0.045]} color="#5298bc" />
      </group>
      <PlateCharge z={-0.026} sign={signs.p} />
      <PlateCharge z={0.026} sign={signs.p} />
      <PlateCharge z={0.4115} sign={signs.n} />
      <PlateCharge z={0.4635} sign={signs.n} />
      <Label position={[2.04, 0.35, -0.05]}>P · Q</Label>
      <Label position={[2.04, 0.35, 0.49]}>N · −Q</Label>
      <Label position={[2.625, -0.1, 1.05]}>C {formatMeasurement(props.parameters.capacitanceMicrofarads)} μF</Label>
      <Label position={[2.625, -0.1, 1.55]}>极板间绝缘，无导线跨接</Label>
      <Rod
        start={capacitorWorldPoint(B.common, -0.43)}
        end={capacitorWorldPoint(capacitorSwitchEnd(props.mode), -0.43)}
        radius={0.045}
        color="#b46a3e"
      />
      <mesh position={capacitorWorldPoint(B.common, -0.44)}>
        <cylinderGeometry args={[0.09, 0.09, 0.18, 20]} />
        <meshStandardMaterial color="#b46a3e" />
      </mesh>
      {CAPACITOR_MODES.map(({ mode, label }) => {
        const point = B.contacts[mode];
        return (
          <group key={mode}>
            <mesh
              position={capacitorWorldPoint(point, -0.48)}
              userData={{ capacitorSwitch: mode }}
              onClick={(event: ThreeEvent<MouseEvent>) => {
                event.stopPropagation();
                if (!disabled && isCapacitorSwitchClick(event)) requestMode(mode);
              }}
            >
              <cylinderGeometry args={[0.2, 0.2, 0.16, 24]} />
              <meshStandardMaterial
                color={props.mode === mode ? '#b46a3e' : mode === 'open' ? '#b5c2d3' : '#4581a4'}
                roughness={0.5}
              />
            </mesh>
            <Label position={capacitorWorldPoint({ x: point.x - 8, y: point.y + (mode === 'charge' ? -28 : 29) }, -0.05)}>
              {label}
            </Label>
          </group>
        );
      })}
      <DirectionArrow start={[-0.5, -0.45, -1.7]} end={[0.5, -0.45, -1.7]} direction={1} color="#667f58" />
      <Label position={[0, -0.05, -1.9]}>I 正方向 · 流入 P</Label>
      {arrow && (
        <group userData={{ capacitorCurrentDirection: arrow.direction }}>
          <DirectionArrow
            start={capacitorWorldPoint(arrow.start, -0.43)}
            end={capacitorWorldPoint(arrow.end, -0.43)}
            direction={arrow.direction}
            color="#b46a3e"
          />
        </group>
      )}
      <Label position={[-0.45, -0.1, 1.9]}>点击触点切换 · 极板电荷符号仅作示意</Label>
    </group>
  );
}

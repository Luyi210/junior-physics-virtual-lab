import { observedMotionTrail } from '../motionTrail';
import { Display3D } from '../Display3D';
import { windingBands } from '../../experiments/apparatusMotion';
import { Line } from '@react-three/drei';
import { Arrow3D, Bead, Bench, Block, Gauge3D, Label, Rod, SceneAction, TransparentBox, Wire } from './ApparatusPrimitives3D';
import type { ExpandedSceneProps } from './expandedSceneTypes';
import { trajectoryGeometry } from './expandedGeometry';
import { formatMeasurement } from '../../experiments/workbench';

export function MagnetismApparatus3D({ experimentId: id, parameters: p, simulation, onChange }: ExpandedSceneProps) {
  const s = simulation.state;
  if (id === 'induced-current') {
    const radius = 0.089 * Math.sqrt(p.areaCm2);
    const bands = Math.max(1, Math.round(Math.sqrt(p.turns) / 2));
    return (
      <Bench>
        {[-1.8, 1.8].map(z => (
          <group key={z}>
            <TransparentBox position={[0, 0.4, z]} size={[4.2, 2.4, 0.2]} color={z < 0 ? '#408aa1' : '#6592b9'} />
            <Block position={[0, -0.924, z]} size={[4.41, 0.272, 0.29]} color="#16304a" />
            {[-2.12, 2.12].map(x => (
              <Rod key={x} start={[x, -0.82, z]} end={[x, 1.63, z]} radius={0.037} color="#56738c" />
            ))}
          </group>
        ))}
        <Rod start={[0, -1.06, 0]} end={[0, -0.88, 0]} radius={0.18} color="#e5a458" />
        <group rotation={[0, s.angleRadians, 0]}>
          <Rod start={[0, 2.02, 0]} end={[0.44, 2.02, 0]} radius={0.066} color="#daa152" />
          <Rod start={[0.44, 2.02, 0]} end={[0.44, 2.26, 0]} radius={0.078} color="#c77d40" />
        </group>
        <Rod start={[0, -1.06, 0]} end={[0, 2, 0]} radius={0.035} color="#a3c1d8" />
        <group position={[0, 0.5, 0]} rotation={[0, s.angleRadians, 0]}>
          {Array.from({ length: bands }, (_, i) => (
            <mesh key={i} position={[0, 0, (i - (bands - 1) / 2) * 0.053]}>
              <torusGeometry args={[radius, 0.029, 9, 64]} />
              <meshStandardMaterial color="#dd914b" metalness={0.66} roughness={0.29} />
            </mesh>
          ))}
          <Arrow3D start={[0, 0, 0]} end={[0, 0, 1.1]} color="#ffc66c" />
          <Label position={[0, 1.43, 0]} anchor={[0, radius, 0]}>
            旋转线圈 · 法线 +n · {p.turns} 匝
          </Label>
        </group>
        {p.fieldAmplitude > 0 && [-1.5, 1.5].map(x => <Arrow3D key={x} start={[x, 0.5, -1.7]} end={[x, 0.5, 1.3]} color="#63d8ff" />)}
        <Label position={[2.6, 2, 0]}>{p.fieldAmplitude > 0 ? 'B沿+z' : 'B=0'}</Label>
        <Wire
          points={[
            [0, 0.5 + radius, 0],
            [0, 1.847, 0],
            [3.92, 1.847, 0],
            [3.92, -0.72, 1.4],
            [3.63, -0.72, 1.4],
          ]}
        />
        <Wire
          points={[
            [0, 0.5 - radius, 0],
            [0, -0.8, 1.4],
            [0.9, -0.8, 1.4],
          ]}
        />
        <Wire
          points={[
            [1.4, -0.8, 1.4],
            [2.33, -0.72, 1.4],
          ]}
        />
        {[0.9, 1.4].map(x => (
          <Rod key={x} start={[x, -1.06, 1.4]} end={[x, -0.8, 1.4]} radius={0.067} color="#a2bddd" />
        ))}
        <Rod start={[0.9, -0.8, 1.4]} end={p.closed ? [1.4, -0.8, 1.4] : [1.3, -0.4, 1.4]} color="#b67543" radius={0.035} />
        <Gauge3D position={[3, -0.55, 1.4]} label="I" value={s.current} unit="A" />
        <SceneAction
          position={[-2.78, -0.99, 1.48]}
          label={p.closed ? '断开回路' : '闭合回路'}
          onClick={onChange && (() => onChange({ closed: p.closed ? 0 : 1 }))}
        />
        <Label position={[0, 2.6, 0]}>正电流：从+n端看逆时针 · ε {formatMeasurement(s.emf)} V</Label>
      </Bench>
    );
  }
  if (id === 'transformer-ratio')
    return (
      <Bench>
        <Block position={[0, 1.55, 0]} size={[3.15, 0.5, 0.65]} color="#38566d" surface="metal" />
        <Block position={[0, -0.875, 0]} size={[3.15, 0.37, 0.65]} color="#38566d" surface="metal" />
        {[1.55, -0.875].map(y => (
          <group key={y}>
            {[-0.11, 0, 0.11].map(dy => (
              <Block key={dy} position={[0, y + dy, 0.328]} size={[3.09, 0.018, 0.008]} color="#9eb8c6" />
            ))}
            {[-1.34, 1.34].map(x => (
              <Rod key={x} start={[x, y, 0.32]} end={[x, y, 0.359]} radius={0.074} color="#bccedf" />
            ))}
          </group>
        ))}
        {[-1, 1].map(d => {
          const primary = d < 0,
            x = d * 1.3,
            turns = primary ? p.primaryTurns : p.secondaryTurns;
          const bands = windingBands(turns);
          const volts = primary ? s.primaryRmsVoltage : s.secondaryRmsVoltage;
          const instant = primary ? s.primaryVoltage : s.secondaryVoltage;
          return (
            <group key={x}>
              <Block position={[x, 0.3, 0]} size={[0.55, 2.34, 0.65]} color="#2b4158" surface="metal" />
              {[-0.596, 1.196].map(y => (
                <mesh key={y} position={[x, y, 0]}>
                  <cylinderGeometry args={[0.57, 0.57, 0.083, 40]} />
                  <meshStandardMaterial color="#162a3b" metalness={0.48} roughness={0.39} />
                </mesh>
              ))}
              {Array.from({ length: bands }, (_, i) => (
                <mesh key={i} position={[x, -0.55 + ((i + 0.5) * 1.7) / bands, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[0.484, Math.min(0.071, 0.8 / bands), 10, 48]} />
                  <meshStandardMaterial color={primary ? '#cb753e' : '#e79c49'} metalness={0.58} roughness={0.3} />
                </mesh>
              ))}
              <Display3D
                position={[x, 0.27, 0.565]}
                width={0.83}
                height={0.27}
                text={(primary ? 'N₁ ' : 'N₂ ') + turns}
                color="#ffdfae"
              />
              <Label position={[x, 2.05, 0]} anchor={[x, 0.28, 0.51]}>
                {primary ? '原线圈' : '副线圈'} {turns} 匝
              </Label>
              <Block position={[d * 3.13, -0.304, 0]} size={[0.856, 1.505, 0.85]} color="#153451" surface="metal" />
              <Display3D
                position={[d * 3.13, 0.109, 0.43]}
                width={0.76}
                height={0.28}
                text={primary ? (p.inputMode ? 'DC' : p.frequency + ' Hz') : p.loadResistance + ' Ω'}
              />
              {[-1, 1].map(k => {
                const y = 0.29 + k * 0.774;
                const terminal = -0.54 + k * 0.28;
                const energized = s.readingValid && Math.abs(instant) > 1e-8;
                return (
                  <group key={k}>
                    <Wire
                      points={[
                        [d * 1.78, y, 0],
                        [d * 2.17, y, 0.49],
                        [d * 2.43, terminal, 0.56],
                        [d * 3.13, terminal, 0.49],
                      ]}
                      color={k > 0 ? '#f28054' : '#79b9ef'}
                    />
                    <mesh position={[d * 3.13, terminal, 0.49]}>
                      <sphereGeometry args={[0.093, 20, 16]} />
                      <meshStandardMaterial
                        color="#92a4c4"
                        emissive={instant * k > 0 ? '#ff6936' : '#55d5ff'}
                        emissiveIntensity={energized ? Math.abs(instant) / (Math.max(volts, 0.01) * 1.414) : 0}
                      />
                    </mesh>
                  </group>
                );
              })}
              <Label position={[d * 3.13, 1, 0]} anchor={[d * 3.13, 0, 0.5]}>
                {primary ? (p.inputMode ? '直流源' : '交流源') : '负载 ' + formatMeasurement(p.loadResistance) + ' Ω'}
              </Label>
              {s.readingValid ? (
                <Gauge3D position={[d * 2.57, -0.735, 1.55]} label={primary ? '原边有效值' : '副边有效值'} value={volts} unit="V" />
              ) : (
                <group>
                  <Block position={[d * 2.57, -0.735, 1.55]} size={[1.4, 0.65, 0.8]} color="#32485e" />
                  <Display3D
                    position={[d * 2.57, -0.735, 1.956]}
                    width={1.2}
                    height={0.4}
                    text={primary ? 'DC' : '不适用'}
                    color="#ffaf71"
                  />
                </group>
              )}
            </group>
          );
        })}
        <Label position={[0, 2.65, 0]}>{s.readingValid ? '绕线疏密示意 · 数值以标牌为准' : '直流不适用交流匝数比模型'}</Label>
        <SceneAction
          position={[-0.6, -0.99, 1.59]}
          label="交换匝数"
          onClick={onChange && (() => onChange({ primaryTurns: p.secondaryTurns, secondaryTurns: p.primaryTurns }))}
        />
        <SceneAction
          position={[0.6, -0.99, 1.59]}
          label={p.inputMode ? '改接交流' : '改接直流'}
          onClick={onChange && (() => onChange({ inputMode: p.inputMode ? 0 : 1 }))}
        />
      </Bench>
    );
  const points = simulation.series.find(line => line.key === 'y' && line.xKey === 'x')?.points ?? [];
  const scene = trajectoryGeometry(points, s);
  const fieldSign = Math.sign(p.magneticFieldMicrotesla);
  const trail = observedMotionTrail(scene.worldPath, scene.worldPoint, s.time, simulation.durationSeconds);
  const [x, y, z] = scene.worldPoint,
    a = Math.hypot(s.ax, s.ay);
  return (
    <Bench>
      {[-1, 1].map(sign => (
        <group key={sign}>
          <mesh position={[0, sign * 0.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[3.1, 0.065, 12, 96]} />
            <meshStandardMaterial color="#bc7540" metalness={0.48} roughness={0.36} />
          </mesh>
          {[-1, 1].map(side => (
            <Rod
              key={side}
              start={[sign * 2.6, -1.06, side * 1.69]}
              end={[sign * 2.6, 0.81, side * 1.69]}
              color="#6a96b5"
              radius={0.046}
            />
          ))}
        </group>
      ))}
      {scene.worldPath.length > 1 && (
        <Line points={scene.worldPath} color="#8599bc" lineWidth={1.5} dashed dashSize={0.07} gapSize={0.05} />
      )}
      {trail.length > 1 && <Line points={trail} color="#74f2eb" lineWidth={3} />}
      <Bead
        position={scene.worldPoint}
        radius={0.113}
        color={p.chargeToMassMillions < 0 ? '#54ccff' : p.chargeToMassMillions > 0 ? '#ff8c5f' : '#c9d5e1'}
      />
      <Arrow3D start={scene.worldPoint} end={[x + (s.vx / s.speed) * 0.85, y, z - (s.vy / s.speed) * 0.85]} color="#6fe2f9" />
      {a > 0 && <Arrow3D start={scene.worldPoint} end={[x + (s.ax / a) * 0.78, y, z - (s.ay / a) * 0.78]} color="#ffc15d" />}
      {fieldSign !== 0 && <Arrow3D start={[2.97, -fieldSign * 0.66, 1.1]} end={[2.97, fieldSign * 0.66, 1.1]} color="#96e9a2" />}
      <Label position={[0, 1.31, 0]} anchor={scene.worldPoint}>
        {a > 0 ? '蓝色速度 · 金色洛伦兹力 · 箭头仅表方向' : '匀速直线 · 洛伦兹力为零'}
      </Label>
      <Label position={[0, 1.8, 0]}>平面轨迹 · B{fieldSign > 0 ? '正向' : fieldSign < 0 ? '反向' : '=0'}</Label>
      <Label position={[0, 2.3, 0]}>
        速度 {formatMeasurement(s.speed)} m/s · 半幅 {formatMeasurement(scene.extent)} m
      </Label>
      <SceneAction
        position={[3.63, -0.99, 1.31]}
        label={fieldSign ? '反转磁场' : '加上磁场'}
        onClick={onChange && (() => onChange({ magneticFieldMicrotesla: fieldSign ? -p.magneticFieldMicrotesla : 10 }))}
      />
      <SceneAction
        position={[-3.63, -0.99, 1.31]}
        label={p.chargeToMassMillions ? '反转电荷' : '设为正电荷'}
        onClick={onChange && (() => onChange({ chargeToMassMillions: p.chargeToMassMillions === 0 ? 1 : -p.chargeToMassMillions }))}
      />
    </Bench>
  );
}

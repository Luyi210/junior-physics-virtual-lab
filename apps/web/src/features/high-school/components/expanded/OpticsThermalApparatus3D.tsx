import { RefractionApparatus3D } from '../flagship/RefractionApparatus3D';
import { Arrow3D, Bead, Bench, Block, Disc, Gauge3D, Label, Rod, SceneAction, Wire } from './ApparatusPrimitives3D';
import type { ExpandedSceneProps } from './expandedSceneTypes';
import { incidentLight } from '../../experiments/photoelectricLight';
import { formatMeasurement } from '../../experiments/workbench';

export function OpticsThermalApparatus3D({ experimentId: id, parameters: p, simulation, onChange }: ExpandedSceneProps) {
  const s = simulation.state;
  if (id === 'refractive-index')
    return <RefractionApparatus3D experimentId={id} parameters={p} simulation={simulation} onChange={onChange} />;
  if (id === 'oil-film') {
    // Radius and grid pitch must share the same centimetre conversion.
    const unit = 0.22,
      film = Math.sqrt(s.filmAreaCm2 / Math.PI) * unit;
    return (
      <Bench>
        <Disc position={[-0.8, -0.86, 0]} radius={2.15} color="#829bad" thickness={0.4} />
        <Disc position={[-0.8, -0.65, 0]} radius={2.04} color="#246485" thickness={0.025} />
        <Disc position={[-0.8, -0.62, 0]} radius={film} color="#dea451" thickness={0.015} />
        {Array.from({ length: 19 }, (_, i) => i - 9).map(i => {
          const r = i * unit,
            d = Math.sqrt(2.04 ** 2 - r ** 2);
          return (
            <group key={i}>
              <Rod start={[-0.8 + r, -0.6, -d]} end={[-0.8 + r, -0.6, d]} radius={0.005} color="#bae6ff" />
              <Rod start={[-0.8 - d, -0.6, r]} end={[-0.8 + d, -0.6, r]} radius={0.005} color="#bae6ff" />
            </group>
          );
        })}
        <Disc position={[1.94, -0.98, -0.7]} radius={0.34} color="#1a3549" thickness={0.16} />
        <Rod start={[1.94, -0.98, -0.7]} end={[1.94, 1.86, -0.7]} color="#b9cddd" radius={0.061} />
        <Rod start={[1.94, 1.6, -0.7]} end={[0.36, 1.6, 0]} color="#b9cddd" radius={0.05} />
        <Rod start={[0.36, 1.9, 0]} end={[0.36, 0.47, 0]} radius={0.097} color="#a9cce2" />
        <Rod start={[0.36, 2.25, 0]} end={[0.36, 1.83, 0]} radius={0.145} color="#166688" />
        <Rod start={[0.36, 0.55, 0]} end={[0.36, 0.23, 0]} radius={0.045} color="#e5b86f" />
        <Bead position={[0.36, 0.13, 0]} radius={0.07} color="#ffb541" />
        <Label position={[-0.8, 0.3, 0]}>膜面积 {formatMeasurement(s.filmAreaCm2)} cm²</Label>
        <Label position={[0.36, 2.5, 0]}>稀释溶液滴管 · {p.usedDrops} 滴</Label>
        <Gauge3D position={[2.5, -0.735, 1.2]} label="估计膜厚" value={s.thicknessNm} unit="nm" />
        <Label position={[0, 1.4, 1.4]}>每格 1 cm² · 图示厚度非纳米比例</Label>
      </Bench>
    );
  }
  if (id === 'gas-pressure-volume') {
    // The left face, not the centre of the piston, bounds the measured volume.
    const x = -2.2 + (p.volumeMl / 100) * 4.4;
    return (
      <Bench>
        <Tube x={0.09} y={-0.42} length={4.58} radius={0.51} />
        <Rod start={[-2.34, -0.42, 0]} end={[-2.2, -0.42, 0]} color="#688fa9" radius={0.53} />
        <Rod start={[2.36, -0.42, 0]} end={[2.47, -0.42, 0]} color="#284864" radius={0.53} />
        <Rod start={[x, -0.42, 0]} end={[x + 0.13, -0.42, 0]} color="#e6a95b" radius={0.487} />
        <Rod start={[x + 0.052, -0.42, 0]} end={[x + 0.095, -0.42, 0]} color="#1f2b40" radius={0.499} />
        <Rod start={[x + 0.13, -0.42, 0]} end={[3.69, -0.42, 0]} radius={0.082} color="#bfd9ea" />
        <Rod start={[3.6, -0.42, 0]} end={[3.74, -0.42, 0]} radius={0.39} color="#b07a39" />
        <Block position={[0, 0.096, 0]} size={[4.4, 0.02, 0.18]} color="#e0eff7" />
        {[-2.24, 2.39].map(u => (
          <Block key={u} position={[u, -0.967, 0]} size={[0.28, 0.186, 0.9]} color="#1e3549" />
        ))}
        {Array.from({ length: 51 }, (_, i) => (
          <Rod
            key={i}
            start={[-2.2 + i * 0.088, 0.109, -0.089]}
            end={[-2.2 + i * 0.088, 0.109, i % 5 ? -0.02 : 0.075]}
            radius={0.009}
            color="#122639"
          />
        ))}
        {Array.from({ length: Math.round(9 + 16 * Math.sqrt(p.amountMilliMol)) }, (_, i) => (
          <Bead
            key={i}
            radius={0.031}
            position={[-2.15 + (x + 2.1) * ((i * 0.618) % 1), -0.42 + 0.32 * Math.cos(i * 1.5), 0.31 * Math.sin(i * 2.31)]}
            color="#6edcff"
          />
        ))}
        <Wire
          points={[
            [-2.3, -0.42, 0],
            [-3, -0.42, 0],
            [-3, -0.42, 1.5],
          ]}
          color="#a9d5ee"
        />
        <Gauge3D position={[-2.6, -0.735, 1.5]} label="绝对压强" value={s.pressureKPa} unit="kPa" />
        <Label position={[0, 1, 0]}>
          密封气体 · {p.volumeMl} mL · {formatMeasurement(s.temperatureKelvin)} K
        </Label>
        <SceneAction
          position={[1.43, -0.99, 1.65]}
          label="压入5 mL"
          onClick={onChange && (() => onChange({ volumeMl: Math.max(10, p.volumeMl - 5) }))}
        />
        <SceneAction
          position={[2.82, -0.99, 1.65]}
          label="拉出5 mL"
          onClick={onChange && (() => onChange({ volumeMl: Math.min(100, p.volumeMl + 5) }))}
        />
      </Bench>
    );
  }
  const { band, color } = incidentLight(p.frequencyTHz);
  return (
    <Bench>
      <Tube x={0.2} y={0.25} length={3.8} radius={0.85} />
      {[-1.7, 2.1].map((x, i) => (
        <group key={x}>
          <Rod start={[x - 0.08, 0.25, 0]} end={[x + 0.08, 0.25, 0]} radius={0.865} color="#435e79" />
          <Rod start={[x - 0.021, 0.25, 0]} end={[x + 0.021, 0.25, 0]} radius={0.881} color="#e2af60" />
          <Rod start={[x, -0.94, 0]} end={[x, -0.57, 0]} radius={0.122} color="#a8c2d9" />
          <Block position={[x, -0.981, 0]} size={[0.66, 0.158, 1.1]} color="#182e48" />
          <Rod start={[x, 0.25, 0]} end={[i ? 1.55 : -1.1, 0.25, 0]} radius={0.056} color="#dae9f2" />
          <Wire
            points={[
              [x, 0.25, 0],
              [x + (i ? 0.48 : -0.48), 0.25, 0],
              [x + (i ? 0.48 : -0.48), -0.85, 1.5],
              [i ? 0.86 : -0.46, -0.8, 1.5],
            ]}
            color={i ? '#ef7356' : '#7fa8dd'}
          />
        </group>
      ))}
      <Rod start={[-1.16, 0.25, 0]} end={[-1.08, 0.25, 0]} radius={0.55} color="#b96039" />
      <Rod start={[1.55, 0.25, 0]} end={[1.63, 0.25, 0]} radius={0.41} color="#dbb26f" />
      <Disc position={[-0.15, -0.98, -1.58]} radius={0.3} color="#1d3450" thickness={0.16} />
      <Rod start={[-0.15, -0.98, -1.58]} end={[-0.15, 2.22, -1.58]} color="#b7d3e6" radius={0.065} />
      <Rod start={[-0.15, 2.22, -1.58]} end={[-0.15, 2.22, -1.1]} color="#e4b279" radius={0.075} />
      <Rod start={[-0.15, 2.22, -1.1]} end={[-0.35, 1.8, -0.85]} color="#3c5879" radius={0.21} />
      <Rod start={[-0.35, 1.8, -0.85]} end={[-0.41, 1.68, -0.8]} color="#c29b60" radius={0.219} />
      {p.opticalPowerMilliwatts > 0 && <Arrow3D start={[-0.41, 1.68, -0.8]} end={[-1.075, 0.25, 0]} color={color} />}
      {Boolean(s.emitting) &&
        [0, 1, 2, 3].map(i => (
          <Bead
            key={i}
            color="#70eaff"
            position={[s.current > 0 ? -0.85 + i * 0.65 : -0.85 + i * 0.12, 0.25, (i % 2) * 0.18 - 0.09]}
            radius={0.045}
          />
        ))}
      <Gauge3D position={[0.2, -0.735, 1.5]} label="收集电流" value={s.current * 1e6} unit="μA" />
      <Label position={[-1.1, 1.1, 0]}>光阴极</Label>
      <Label position={[1.55, 1.1, 0]}>收集极</Label>
      <Label position={[0.2, 2.63, 0]}>
        {p.opticalPowerMilliwatts > 0 ? band + '光' : '光源关闭'} · {s.emitting ? '有光电子发射' : '当前无光电子发射'}
      </Label>
      <Label position={[0.2, 1.8, 0]}>收集电压 {formatMeasurement(p.collectorVoltage)} V</Label>
    </Bench>
  );
}

function Tube({ x, y, radius, length }: { x: number; y: number; radius: number; length: number }) {
  return (
    <mesh position={[x, y, 0]} rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[radius, radius, length, 64, 1, true]} />
      <meshStandardMaterial color="#9dd6fb" roughness={0.12} transparent opacity={0.22} depthWrite={false} />
    </mesh>
  );
}

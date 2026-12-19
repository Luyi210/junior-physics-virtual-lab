import { Caliper3D, Micrometer3D } from './LengthInstrument3D';
import { poweredSeconds } from '../../experiments/apparatusMotion';
import { Display3D } from '../Display3D';
import { Bead, Bench, Block, Gauge3D, Label, Rod, SceneAction, Wire } from './ApparatusPrimitives3D';
import type { ExpandedSceneProps } from './expandedSceneTypes';
import { formatMeasurement } from '../../experiments/workbench';
import { multimeterDialDirection, multimeterPresentation, multimeterWiring } from './multimeterGeometry';
import { mapDiagramToBoard, safeSceneClick } from './expandedGeometry';

export function ElectricApparatus3D({ experimentId: id, parameters: p, simulation, onChange }: ExpandedSceneProps) {
  const s = simulation.state;
  if (id === 'precision-length') {
    return (
      <Bench>
        {p.instrument === 0 ? <Caliper3D p={p} s={s} /> : <Micrometer3D p={p} s={s} />}
        <SceneAction
          position={[2.73, -0.986, 1.36]}
          label={p.instrument ? '换游标卡尺' : '换测微器'}
          onClick={onChange && (() => onChange({ instrument: p.instrument ? 0 : 1, contactMode: 0 }))}
        />
        <Label position={[0, 1.4, 0]}>
          {s.readingValid
            ? `${p.contactMode === 1 ? '合拢零点' : '物体指示值'} ${formatMeasurement(s.indicatedLengthMm, 2)} mm`
            : '未接触，不产生有效读数'}
        </Label>
        <SceneAction position={[-2.82, -0.99, 1.7]} label="合拢查零" onClick={onChange && (() => onChange({ contactMode: 1 }))} />
        <SceneAction position={[0, -0.99, 1.7]} label="夹住物体" onClick={onChange && (() => onChange({ contactMode: 2 }))} />
      </Bench>
    );
  }
  if (id === 'resistivity') {
    const x = -2.3 + 2.3 * p.length;
    return (
      <Bench>
        <Block position={[0, -0.923, 0]} size={[5.2, 0.274, 0.62]} color="#273d58" />
        <Block position={[0, -0.778, 0.19]} size={[4.78, 0.018, 0.21]} color="#bfd3df" surface="metal" />
        {Array.from({ length: 41 }, (_, i) => (
          <Rod
            key={i}
            start={[-2.3 + 0.115 * i, -0.765, 0.103]}
            end={[-2.3 + 0.115 * i, -0.765, i % 5 ? 0.172 : 0.265]}
            radius={0.009}
            color="#132c3f"
          />
        ))}
        <Rod start={[-2.3, -0.68, 0]} end={[2.3, -0.68, 0]} radius={0.015 + p.diameterMm * 0.045} color="#e19955" />
        {[-2.3, x].map(u => (
          <group key={u}>
            <Block position={[u, -0.58, 0]} size={[0.145, 0.42, 0.64]} color="#5c7d98" surface="metal" />
            <Rod start={[u, -0.42, 0]} end={[u, -0.284, 0]} radius={0.098} color="#e8b654" />
          </group>
        ))}
        <Wire
          points={[
            [-2.3, -0.68, 0],
            [-3, -0.7, 0],
            [-3, -0.7, -1.42],
            [-2.19, -0.7, -1.42],
          ]}
          color="#ff9768"
        />
        <Wire
          points={[
            [-0.8, -0.7, -1.42],
            [0.38, -0.7, -1.42],
          ]}
          color="#ff9768"
        />
        <Wire
          points={[
            [1.66, -0.7, -1.42],
            [2.8, -0.7, -1.42],
            [2.8, -0.7, -0.55],
            [x, -0.67, -0.55],
            [x, -0.58, 0],
          ]}
          color="#80cdff"
        />
        <Block position={[1, -0.615, -1.42]} size={[1.32, 0.89, 0.91]} color="#1b425c" />
        <Display3D position={[1, -0.505, -0.958]} text={'DC ' + p.voltage + ' V'} width={1.08} height={0.318} color="#ffbc79" />
        <Gauge3D position={[-1.5, -0.64, -1.42]} label="串联电流表" value={s.current} unit="A" />
        <Wire
          points={[
            [-2.3, -0.59, 0],
            [-2.3, -0.7, 1.3],
            [-0.66, -0.7, 1.3],
          ]}
          color="#65e9c6"
        />
        <Wire
          points={[
            [0.66, -0.7, 1.3],
            [2.67, -0.7, 1.3],
            [2.67, -0.7, 0.59],
            [x, -0.67, 0.59],
            [x, -0.59, 0],
          ]}
          color="#65e9c6"
        />
        <Gauge3D position={[0, -0.64, 1.3]} label="并联电压表" value={s.voltage} unit="V" />
        <Label position={[0, 0.65, 0]} anchor={[x, -0.28, 0]}>
          有效长度 {formatMeasurement(p.length)} m · 直径 {formatMeasurement(p.diameterMm)} mm
        </Label>
        <Label position={[1, 0.37, -1.42]}>可调直流源</Label>
        <SceneAction position={[-3.5, -0.99, 1.36]} label="夹至 0.5 m" onClick={onChange && (() => onChange({ length: 0.5 }))} />
        <SceneAction position={[3.5, -0.99, 1.36]} label="夹至 1 m" onClick={onChange && (() => onChange({ length: 1 }))} />
      </Bench>
    );
  }
  if (id === 'multimeter') {
    const wiring = multimeterWiring(p),
      view = multimeterPresentation(p, s),
      pointer = multimeterDialDirection(p.functionMode);
    return (
      <Bench>
        <Block position={[-2.33, -0.98, 0]} size={[1.98, 0.16, 2.35]} color="#10263c" />
        <Block position={[-2.33, -0.55, 0]} size={[2.1, 0.7, 2.6]} color="#365470" />
        {[-3.33, -1.33].map(x => (
          <Block key={x} position={[x, -0.53, 0]} size={[0.15, 0.69, 2.65]} color="#d29b41" />
        ))}
        <Block position={[-2.33, -0.18, -0.65]} size={[1.7, 0.05, 0.65]} color="#0b1828" />
        <Display3D
          position={[-2.33, -0.15, -0.65]}
          width={1.59}
          height={0.55}
          tilt={-Math.PI / 2}
          text={view.display}
          color={s.readingValid ? '#7dffda' : '#ffaa64'}
        />
        <mesh
          position={[-2.33, -0.08, 0.35]}
          userData={{ multimeterDial: true }}
          onClick={event => {
            if (onChange && safeSceneClick(event)) {
              event.stopPropagation();
              onChange({ functionMode: (p.functionMode + 1) % 3 });
            }
          }}
        >
          <cylinderGeometry args={[0.43, 0.43, 0.18, 32]} />
          <meshStandardMaterial color="#d9c59e" />
        </mesh>
        <group userData={{ multimeterPointer: p.functionMode }}>
          <Rod
            start={[-2.33, 0.025, 0.35]}
            end={[-2.33 + pointer.x * 0.34, 0.025, 0.35 + pointer.y * 0.34]}
            radius={0.035}
            color="#a66035"
          />
        </group>
        {(['V', 'mA', 'Ω'] as const).map((label, index) => {
          const direction = multimeterDialDirection(index);
          return (
            <Label key={label} position={[-2.33 + direction.x * 0.66, 0.04, 0.35 + direction.y * 0.66]}>
              {label}
            </Label>
          );
        })}
        <Label position={[-2.33, 0.4, -0.65]} anchor={[-2.33, -0.15, -0.65]}>
          {view.display}
        </Label>
        <Label position={[-2.33, 0.05, 1.04]}>量程 {view.rangeLabel}</Label>
        <Block position={[2.13, -0.952, -0.17]} size={[3.2, 0.209, 3.36]} color="#14263c" />
        {wiring.wires.map((points, index) => (
          <Wire key={index} color="#9cbfd9" points={points.map(point => mapDiagramToBoard(point, -0.65))} />
        ))}
        {[...wiring.powerSwitch.slice(0, 1), ...wiring.circuitSwitch.slice(0, 1), wiring.leftTerminal, wiring.rightTerminal].map(
          (point, i) => (
            <Rod
              key={i}
              start={mapDiagramToBoard(point, -0.85)}
              end={mapDiagramToBoard(point, -0.61)}
              radius={0.065}
              color={i < 2 ? '#d6ac67' : '#90a6be'}
            />
          )
        )}
        <Wire points={wiring.powerSwitch.map(point => mapDiagramToBoard(point, -0.65))} color="#b67543" />
        <Wire points={wiring.circuitSwitch.map(point => mapDiagramToBoard(point, -0.65))} color="#b67543" />
        <Block position={mapDiagramToBoard({ x: 500, y: 80 }, -0.45)} size={[0.26, 0.59, 0.7]} color="#39769d" />
        <Block position={mapDiagramToBoard(wiring.resistor, -0.61)} size={[0.8, 0.2, 0.3]} color="#c4a474" />
        <Wire points={wiring.redProbe.map(point => mapDiagramToBoard(point, -0.65))} color="#fa613f" />
        <Wire points={wiring.blackProbe.map(point => mapDiagramToBoard(point, -0.647))} color="#182334" />
        {[wiring.redProbe, wiring.blackProbe].map((points, index) => {
          const color = index ? '#344257' : '#fa6849';
          const a = mapDiagramToBoard(points[0], -0.614);
          return (
            <group key={index}>
              <Rod start={[a[0], -0.67, a[2]]} end={[a[0], -0.14, a[2]]} color={color} radius={0.104} />
              <Bead position={mapDiagramToBoard(points[points.length - 1], -0.61)} color={color} radius={0.083} />
            </group>
          );
        })}
        <Label position={mapDiagramToBoard({ x: 520, y: 200 }, 0.1)}>
          {p.connection === 0 ? '表笔并联' : p.connection === 1 ? '表笔串联' : '元件已隔离'} · {formatMeasurement(p.resistanceOhms)} Ω
        </Label>
        <Label position={mapDiagramToBoard({ x: 520, y: 80 }, 0.4)}>
          {p.powerOn ? '电源接通' : '电源断开'} / {p.circuitClosed ? '总开关闭合' : '总开关断开'}
        </Label>
        <Label position={[1.65, 0.85, -0.3]}>{view.status}</Label>
        <SceneAction
          position={[-2.8, -0.85, 1.85]}
          label="旋钮换挡"
          onClick={onChange && (() => onChange({ functionMode: (p.functionMode + 1) % 3 }))}
        />
        <SceneAction
          position={[-1.15, -0.85, 1.85]}
          label="下一量程"
          onClick={onChange && (() => onChange({ rangeIndex: (p.rangeIndex + 1) % 3 }))}
        />
        <SceneAction
          position={[1.35, -0.85, 1.85]}
          label={p.powerOn ? '断开电源' : '接通电源'}
          onClick={onChange && (() => onChange({ powerOn: p.powerOn ? 0 : 1 }))}
        />
        <SceneAction
          position={[3, -0.85, 1.85]}
          label={p.circuitClosed ? '断开开关' : '闭合开关'}
          onClick={onChange && (() => onChange({ circuitClosed: p.circuitClosed ? 0 : 1 }))}
        />
      </Bench>
    );
  }
  const active = p.controlMode === 1 && Boolean(s.relayOn);
  return (
    <Bench>
      <Block position={[-2.51, -0.67, 0]} size={[1.5, 0.78, 1.17]} color="#1c425d" surface="metal" />
      <Display3D
        position={[-2.51, -0.626, 0.59]}
        width={1.26}
        height={0.41}
        text={s.sensorTemperature.toFixed(2) + ' °C'}
        color="#ffcc8d"
      />
      <Rod start={[-2.51, -0.29, 0]} end={[-2.51, 1.41, 0]} radius={0.108} color="#9bb8ce" />
      {[0.03, 0.15, 0.27].map(y => (
        <Rod key={y} start={[-2.51, y, 0]} end={[-2.51, y + 0.042, 0]} radius={0.135} color="#1a3448" />
      ))}
      <Bead position={[-2.51, 1.435, 0]} radius={0.158} color="#eea35a" />
      <Label position={[-2.5, 1.83, 0]} anchor={[-2.51, 1.43, 0]}>
        传感器 {formatMeasurement(s.sensorTemperature)} ℃
      </Label>
      <Wire
        points={[
          [-1.8, -0.6, 0],
          [-0.7, -0.6, 0],
        ]}
        color="#5fe5cf"
      />
      <Gauge3D position={[0, -0.61, 0]} label="传感器输出" value={s.outputVoltage} unit="V" />
      <Block position={[0, -0.215, 0]} size={[1.07, 0.17, 0.47]} color="#2b4868" />
      <mesh position={[0, -0.126, 0]}>
        <sphereGeometry args={[0.093, 20, 16]} />
        <meshStandardMaterial color={s.relayOn ? '#5bffd2' : '#172b42'} emissive="#71ffe5" emissiveIntensity={s.relayOn ? 0.84 : 0} />
      </mesh>
      <Wire
        points={[
          [0.66, -0.6, 0],
          [2.4, -0.6, 0],
        ]}
        color={active ? '#ffad5a' : '#6f829c'}
      />
      <Block position={[2.4, -0.93, 0]} size={[1.55, 0.26, 1.35]} color="#2b4b66" surface="metal" />
      <Rod start={[2.4, -0.8, -0.21]} end={[2.4, 0.86, -0.21]} radius={0.094} color="#adc7d7" />
      <Rod start={[2.4, 0.85, -0.43]} end={[2.4, 0.85, 0.04]} radius={0.24} color="#1c324c" />
      <group position={[2.4, 0.85, 0]}>
        <group rotation={[0, 0, -poweredSeconds(p, s.time) * 5]}>
          {Array.from({ length: 6 }, (_, i) => (
            <group key={i} rotation={[0, 0, (i * Math.PI) / 3]}>
              <mesh position={[0.071, 0.471, 0]} rotation={[0, -0.35, 0.24]} scale={[0.179, 0.43, 0.044]} castShadow>
                <sphereGeometry args={[1, 20, 12]} />
                <meshStandardMaterial color={active ? '#39bed3' : '#86a3b8'} metalness={0.45} roughness={0.31} />
              </mesh>
            </group>
          ))}
          <Bead position={[0, 0, 0.09]} radius={0.194} color="#cf9255" />
        </group>
        <mesh>
          <torusGeometry args={[1, 0.066, 12, 64]} />
          <meshStandardMaterial color="#426182" metalness={0.59} roughness={0.31} />
        </mesh>
        {[0.37, 0.66, 0.98].map(r => (
          <mesh key={r} position={[0, 0, 0.33]}>
            <torusGeometry args={[r, 0.014, 8, 48]} />
            <meshStandardMaterial color="#8ea6bf" roughness={0.43} metalness={0.49} />
          </mesh>
        ))}
        {[0, 1, 2, 3].map(i => (
          <group key={i} rotation={[0, 0, (i * Math.PI) / 4]}>
            <Rod start={[-0.996, 0, 0.33]} end={[0.996, 0, 0.33]} radius={0.011} color="#9bb0cb" />
            {[-0.99, 0.99].map(x => (
              <Rod key={x} start={[x, 0, 0]} end={[x, 0, 0.33]} radius={0.016} color="#879bb2" />
            ))}
          </group>
        ))}
      </group>
      <Label position={[2.4, 2.21, 0]} anchor={[2.4, 0.85, 0.16]}>
        {p.controlMode === 0 ? '开环标定 · 风扇未接入' : active ? '风扇开启' : '风扇关闭'}
      </Label>
      <Label position={[0, 1.54, 0]} anchor={[0, -0.14, 0]}>
        继电器{s.relayOn ? '接通' : '断开'} · 上限 {s.upperThreshold} ℃ · 下限 {s.lowerThreshold} ℃
      </Label>
      <SceneAction
        position={[0, -0.99, 1.41]}
        label={p.controlMode ? '切换阶跃标定' : '切换闭环控温'}
        onClick={onChange && (() => onChange({ controlMode: p.controlMode ? 0 : 1 }))}
      />
    </Bench>
  );
}

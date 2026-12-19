import { Bench, Block, Gauge3D, Label, Rod, SceneAction, Wire } from "./expanded/ApparatusPrimitives3D";
import type { ExperimentSceneProps } from "./ExperimentDiagram2D";
import { Display3D } from "./Display3D";
import { formatMeasurement } from "../experiments/workbench";

// The voltmeter bridges the terminals of (E, r). A is in the load branch.
// The slider travels only over the resistance wire, never past its stops.
export function SourceCircuit3D({ parameters: p, simulation, onParametersChange: change }: ExperimentSceneProps) {
  const s = simulation.state;
  const slider = -1.76 + (3.52 * (p.loadResistance - 0.1)) / 49.9;
  return (
    <Bench>
      <Gauge3D position={[-1.66, -0.64, -1.24]} label="电动势 E" value={s.emf} unit="V" />
      <Gauge3D position={[2.6, -0.63, 0]} label="串联电流表" value={s.current} unit="A" />
      <Gauge3D position={[0, -0.66, 0.05]} label="并联电压表" value={s.terminalVoltage} unit="V" />
      <Rod start={[-0.96, -0.68, -1.24]} end={[2.6, -0.68, -1.24]} radius={0.03} color="#eaab6f" />
      <Rod start={[-0.16, -0.68, -1.24]} end={[0.94, -0.68, -1.24]} radius={0.17} color="#b7854c" />
      {[-0.11, 0.03, 0.65, 0.85].map((x, i) => (
        <Rod key={i} start={[x, -0.68, -1.24]} end={[x + 0.045, -0.68, -1.24]} color={i % 2 ? "#202839" : "#eecf87"} radius={0.174} />
      ))}
      <Block position={[0.39, -0.961, -1.24]} size={[0.78, 0.2, 0.31]} color="#132b44" />
      <Label position={[0.3, 0.07, -1.24]} anchor={[0.38, -0.68, -1.24]}>
        内阻 {formatMeasurement(p.internalResistance)} Ω
      </Label>
      <Wire
        points={[
          [-2.31, -0.68, -1.24],
          [-2.91, -0.68, -1.24],
          [-2.91, -0.68, 1.41],
          [-1.95, -0.68, 1.41],
        ]}
        color="#f77258"
      />
      <Wire
        points={[
          [2.6, -0.68, -1.24],
          [2.6, -0.68, -0.33],
        ]}
        color="#85cbff"
      />
      <Wire
        points={[
          [2.6, -0.68, 0.33],
          [2.6, -0.68, 1.41],
          [1.98, -0.68, 1.41],
          [1.98, -0.24, 1.41],
        ]}
        color="#85cbff"
      />
      <Wire
        points={[
          [-2.91, -0.68, 0.05],
          [-0.65, -0.68, 0.05],
        ]}
        color="#46daca"
      />
      <Wire
        points={[
          [1.45, -0.68, -1.24],
          [1.45, -0.68, 0.05],
          [0.65, -0.68, 0.05],
        ]}
        color="#46daca"
      />
      {[
        [-2.91, 0.05],
        [1.45, -1.24],
      ].map(([x, z]) => (
        <Rod key={x} start={[x, -1.06, z]} end={[x, -0.63, z]} radius={0.071} color="#a6bed6" />
      ))}
      <Block position={[0, -0.967, 1.41]} size={[4.31, 0.184, 0.74]} color="#162c45" />
      <Rod start={[-2, -0.68, 1.41]} end={[2, -0.68, 1.41]} radius={0.19} color="#132b46" />
      {Array.from({ length: 41 }, (_, i) => (
        <mesh key={i} rotation={[0, Math.PI / 2, 0]} position={[(i - 20) * 0.088, -0.68, 1.41]}>
          <torusGeometry args={[0.191, 0.017, 8, 24]} />
          <meshStandardMaterial color={(i - 20) * 0.088 <= slider ? "#e59949" : "#839fb4"} roughness={0.28} metalness={0.55} />
        </mesh>
      ))}
      {[-1.98, 1.98].map(x => (
        <Block key={x} position={[x, -0.594, 1.41]} size={[0.19, 0.69, 0.55]} color="#374e67" />
      ))}
      <Rod start={[-2, -0.24, 1.41]} end={[2, -0.24, 1.41]} radius={0.047} color="#d5e6ef" />
      <Block position={[slider, -0.35, 1.41]} size={[0.16, 0.34, 0.18]} color="#eca657" surface="metal" />
      <Rod start={[slider, -0.24, 1.41]} end={[slider, -0.08, 1.41]} radius={0.122} color="#cb873c" />
      <Display3D
        position={[0, -0.958, 1.784]}
        text={formatMeasurement(p.loadResistance) + " Ω"}
        width={0.78}
        height={0.155}
        color="#ffd17a"
      />
      <Label position={[slider, 0.45, 1.41]} anchor={[slider, -0.18, 1.41]}>
        外电阻 {formatMeasurement(p.loadResistance)} Ω
      </Label>
      <SceneAction
        position={[-3.5, -0.985, 1.38]}
        label="减小负载电阻"
        onClick={
          change && p.loadResistance > 0.1
            ? () => change({ loadResistance: Math.max(1, Math.round(p.loadResistance * 10) - 10) / 10 })
            : undefined
        }
      />
      <SceneAction
        position={[3.5, -0.985, 1.38]}
        label="增大负载电阻"
        onClick={
          change && p.loadResistance < 50
            ? () => change({ loadResistance: Math.min(500, Math.round(p.loadResistance * 10) + 10) / 10 })
            : undefined
        }
      />
    </Bench>
  );
}

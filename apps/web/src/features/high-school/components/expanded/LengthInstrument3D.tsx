import { Line } from "@react-three/drei";
import { lengthScale } from "../../experiments/lengthScale";
import { Block, Label, Rod } from "../ScenePrimitives3D";
import type { Point3 } from "./expandedGeometry";

type Props = { p: Record<string, number>; s: Record<string, number> };

// The mating faces are the reference points, not the object centres. The
// 50-division slider has the physical span of 49 main-scale millimetres.
export function Caliper3D({ p, s }: Props) {
  const { gap, part, zero, loose } = lengthScale(p, s);
  const x0 = -2.84,
    pitch = 0.068,
    movable = x0 + gap * pitch;
  const mark = (i: number) => movable + (i * pitch * 49) / 50;
  const reference = x0 - zero * pitch;
  const main: Point3[] = [],
    vernier: Point3[] = [];
  for (let i = -2; i <= 86; i++) {
    const x = reference + i * pitch;
    main.push([x, -0.399, -0.44], [x, -0.399, i % 10 === 0 ? -0.81 : i % 5 === 0 ? -0.72 : -0.58]);
  }
  for (let i = 0; i <= 50; i++) vernier.push([mark(i), -0.396, -0.415], [mark(i), -0.396, i % 5 ? -0.268 : -0.12]);
  return (
    <group>
      <Block position={[0, -0.79, -0.64]} size={[6.5, 0.54, 0.45]} color="#142c46" />
      <Block position={[0, -0.5, -0.654]} size={[6.67, 0.2, 0.488]} color="#b7c7d7" surface="metal" />
      <Line points={main} segments color="#162c3b" lineWidth={1} />
      <Block position={[movable + 1.66, -0.513, -0.224]} size={[3.61, 0.228, 0.413]} color="#e7dec6" surface="metal" />
      <Line points={vernier} segments color="#162537" lineWidth={1} />
      {!loose && (
        <Line
          points={[
            [mark(s.vernierDivision), -0.382, -0.585],
            [mark(s.vernierDivision), -0.382, -0.11],
          ]}
          color="#dd632d"
          lineWidth={2}
        />
      )}
      {[-1, 1].map(d => (
        <group key={d} position={[(d < 0 ? x0 : movable) + d * 0.085, 0, 0]}>
          <Block position={[0, -0.612, 0.4]} size={[0.17, 0.406, 1.55]} color="#7c98ab" surface="metal" />
          <Block position={[0, -0.698, -0.398]} size={[0.17, 0.227, 0.349]} color="#40597a" />
          <Block position={[0, -0.452, 1.011]} size={[0.17, 0.126, 0.321]} color="#28405b" />
        </group>
      ))}
      <Rod start={[movable + 0.22, -0.653, -0.16]} end={[movable + 0.22, -0.28, -0.16]} color="#e2a54d" radius={0.09} />
      {part > 0 && (
        <Block
          position={[x0 + (part * pitch) / 2, -0.716, 0.68]}
          size={[part * pitch, 0.685, 0.469]}
          color="#c38846"
          surface="metal"
        />
      )}
      <Label position={[0, 0.8, 0]} anchor={[mark(25), -0.4, -0.26]}>
        50 分格游标尺 · 分度值 0.02 mm
      </Label>
    </group>
  );
}

export function Micrometer3D({ p, s }: Props) {
  const { gap, part, zero, loose } = lengthScale(p, s);
  const pitch = 0.086,
    x0 = -2.56,
    y = -0.549,
    z = -0.323;
  const spindle = x0 + gap * pitch,
    edge = 0.24 + gap * pitch;
  const division = loose ? (gap + zero) * 100 : s.thimbleDivision;
  const ticks: Point3[] = [],
    drum: Point3[] = [];
  for (let i = -1; i <= 56; i++) {
    const x = 0.24 + (i * 0.5 - zero) * pitch;
    if (x <= edge + 0.00001) ticks.push([x, y + 0.231, z], [x, y + 0.231, z + (i % 2 ? 0.113 : -0.136)]);
  }
  for (let i = 0; i < 50; i++) {
    const angle = ((i - division) * Math.PI) / 25,
      a = y + 0.387 * Math.cos(angle),
      b = z + 0.387 * Math.sin(angle);
    drum.push([edge, a, b], [edge + (i % 5 ? 0.14 : 0.27), a, b]);
  }
  return (
    <group>
      <mesh position={[-1.48, y, z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[1.5, 0.189, 20, 80, Math.PI]} />
        <meshStandardMaterial color="#1d6083" metalness={0.42} roughness={0.35} />
      </mesh>
      {[-2.98, 0.02].map(x => (
        <Block key={x} position={[x, -0.806, z]} size={[0.29, 0.507, 0.41]} color="#22547b" />
      ))}
      <Rod start={[-3.17, y, z]} end={[x0, y, z]} color="#a3b9ce" radius={0.143} />
      <Rod start={[spindle, y, z]} end={[0.16, y, z]} color="#c2d6e1" radius={0.103} />
      <Rod start={[-0.05, y, z]} end={[edge + 0.018, y, z]} color="#ccd9e3" radius={0.225} />
      <Line
        points={[
          [0.1, y + 0.228, z],
          [edge, y + 0.228, z],
        ]}
        color="#132743"
        lineWidth={1.5}
      />
      <Line points={ticks} segments color="#102639" lineWidth={1} />
      <Rod start={[edge, y, z]} end={[edge + 0.76, y, z]} color="#687f95" radius={0.382} />
      <Rod start={[edge + 0.51, y, z]} end={[edge + 0.76, y, z]} color="#e0a15d" radius={0.394} />
      <Rod start={[edge + 0.76, y, z]} end={[edge + 1.057, y, z]} color="#24384f" radius={0.202} />
      <Line points={drum} segments color="#f3ead4" lineWidth={1.2} />
      {part > 0 && (
        <Block position={[x0 + (part * pitch) / 2, y, z]} size={[part * pitch, 0.376, 0.472]} color="#ca8b49" surface="metal" />
      )}
      <Label position={[0, 0.8, 0]} anchor={[edge, y + 0.39, z]}>
        螺距 0.5 mm · 微分筒 50 分格
      </Label>
    </group>
  );
}

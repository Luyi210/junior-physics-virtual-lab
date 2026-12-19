import { Line, RoundedBox } from '@react-three/drei';
import type { ReactNode } from 'react';
import { DoubleSide, Quaternion, Vector3 } from 'three';
import { Display3D } from '../Display3D';
import { SceneActionLabel } from '../SceneActionLabel';
import { Block, Label, Rod } from '../ScenePrimitives3D';
import { formatMeasurement } from '../../experiments/workbench';
import { safeSceneClick, type Point3 } from './expandedGeometry';

export { Block, Label, Rod };
export function Bench({ children }: { children: ReactNode }) {
  return (
    <group>
      <RoundedBox position={[0, -1.15, 0]} args={[8.4, 0.18, 4.5]} radius={0.055} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial color="#32485c" metalness={0.38} roughness={0.42} />
      </RoundedBox>
      <Block position={[0, -1.256, 0]} size={[8.33, 0.036, 4.43]} color="#b8cfe0" surface="metal" />
      <Block position={[0, -1.312, 0]} size={[8.28, 0.076, 4.38]} color="#162d41" />
      {[-3.74, 3.74].flatMap(x =>
        [-1.84, 1.84].map(z => (
          <mesh key={x + '-' + z} position={[x, -1.425, z]} receiveShadow>
            <cylinderGeometry args={[0.167, 0.205, 0.15, 24]} />
            <meshStandardMaterial color="#0f1e2d" roughness={0.7} />
          </mesh>
        ))
      )}
      {children}
    </group>
  );
}
export function Wire({ points, color = '#e59865' }: { points: Point3[]; color?: string }) {
  return <Line points={points} color={color} lineWidth={3} />;
}
export function Disc({
  position,
  radius,
  color = '#476d51',
  thickness = 0.12,
}: {
  position: Point3;
  radius: number;
  color?: string;
  thickness?: number;
}) {
  return (
    <mesh position={position} castShadow>
      <cylinderGeometry args={[radius, radius, thickness, 64]} />
      <meshStandardMaterial color={color} roughness={0.52} metalness={0.12} />
    </mesh>
  );
}
export function Bead({ position, radius = 0.15, color = '#b66a3b' }: { position: Point3; radius?: number; color?: string }) {
  return (
    <mesh position={position} castShadow>
      <sphereGeometry args={[radius, 24, 16]} />
      <meshStandardMaterial color={color} metalness={0.58} roughness={0.27} />
    </mesh>
  );
}
export function TransparentBox({ position, size, color = '#8dc6bd' }: { position: Point3; size: Point3; color?: string }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        roughness={0.18}
        metalness={0.02}
        transparent
        opacity={0.2}
        side={DoubleSide}
        depthWrite={false}
      />
    </mesh>
  );
}
export function Gauge3D({ position, label, value, unit }: { position: Point3; label: string; value: number; unit: string }) {
  const text = formatMeasurement(value) + ' ' + unit;
  const clearance = position[1] + 1.06;
  return (
    <group position={position}>
      {clearance > 0.31 && <Block position={[0, -(clearance + 0.31) / 2, 0]} size={[1.14, clearance - 0.31, 0.65]} color="#192b3e" />}
      <RoundedBox args={[1.4, 0.62, 0.8]} radius={0.07} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial color="#46637b" metalness={0.42} roughness={0.43} />
      </RoundedBox>
      <group position={[0, 0.053, 0.38]} rotation={[-0.38, 0, 0]}>
        <Block position={[0, 0, 0]} size={[1.29, 0.451, 0.172]} surface="metal" color="#a0b6c7" />
        <Display3D position={[0, 0, 0.088]} width={1.15} height={0.35} text={text} />
      </group>
      <Block position={[-0.41, -0.215, 0.402]} size={[0.28, 0.038, 0.008]} color="#66ebc2" />
      {[0.32, 0.51].map((x, i) => (
        <Rod key={x} start={[x, -0.202, 0.38]} end={[x, -0.202, 0.456]} radius={0.056} color={i ? '#ee9259' : '#121e29'} />
      ))}
      <Label position={[0, 0.55, 0]} anchor={[0, 0.06, 0.47]}>
        {label} {text}
      </Label>
    </group>
  );
}
// A short engraving on the hardware, with the full action in the accessible dock.
function engraving(label: string) {
  if (label.startsWith('减小') || label.startsWith('压入')) return '−';
  if (label.startsWith('增大') || label.startsWith('拉出')) return '+';
  if (label.startsWith('夹至 ')) return label.slice(3).replace(' ', '');
  if (label.startsWith('改接')) return label.slice(2);
  if (label === '反转电荷') return '±q';
  if (label === '反转磁场') return '±B';
  if (label === '先减速再反向') return '反向';
  if (label === '去掉阻力') return 'f=0';
  if (label === '挂码 100 g') return '100g';
  if (label === '交换匝数') return '⇄';
  return label.slice(0, 2);
}
export function SceneAction({ position, label, onClick }: { position: Point3; label: string; onClick?: () => void }) {
  return (
    <group position={position}>
      <mesh
        userData={{ expandedAction: label }}
        onClick={event => {
          if (onClick && safeSceneClick(event)) {
            event.stopPropagation();
            onClick();
          }
        }}
      >
        <cylinderGeometry args={[0.23, 0.27, 0.12, 24]} />
        <meshStandardMaterial
          color={onClick ? '#c38140' : '#5a6873'}
          roughness={onClick ? 0.35 : 0.75}
          metalness={onClick ? 0.56 : 0.05}
        />
      </mesh>
      <mesh position={[0, -0.066, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.268, 0.026, 8, 32]} />
        <meshStandardMaterial color="#13253c" metalness={0.6} roughness={0.32} />
      </mesh>
      <Display3D position={[0, 0.061, 0]} tilt={-Math.PI / 2} width={0.345} height={0.18} text={engraving(label)} color="#ffe5ab" />
      <SceneActionLabel position={[0, 0.45, 0]}>
        <button className="hs-expanded-3d-action" type="button" disabled={!onClick} onClick={onClick}>
          {label}
        </button>
      </SceneActionLabel>
    </group>
  );
}
export function Arrow3D({ start, end, color = '#b7683b' }: { start: Point3; end: Point3; color?: string }) {
  const dx = end[0] - start[0],
    dy = end[1] - start[1],
    dz = end[2] - start[2],
    length = Math.hypot(dx, dy, dz);
  if (length < 0.0001) return null;
  const headLength = Math.min(0.2, length * 0.35);
  const center: Point3 = [
    end[0] - ((dx / length) * headLength) / 2,
    end[1] - ((dy / length) * headLength) / 2,
    end[2] - ((dz / length) * headLength) / 2,
  ];
  const rotation = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(dx, dy, dz).normalize());
  return (
    <group>
      <Rod start={start} end={end} color={color} radius={0.025} />
      <mesh position={center} quaternion={rotation}>
        <coneGeometry args={[headLength * 0.4, headLength, 16]} />
        <meshStandardMaterial color={color} roughness={0.36} metalness={0.45} />
      </mesh>
    </group>
  );
}

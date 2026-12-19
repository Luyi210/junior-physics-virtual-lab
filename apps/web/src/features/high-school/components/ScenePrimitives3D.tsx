import { useMemo } from "react";
import { Quaternion, Vector3 } from "three";
export { Label } from "./SceneLabels";

type Point3 = [number, number, number];
const surfaces = {
  paint: { roughness: 0.44, metalness: 0.18 },
  metal: { roughness: 0.26, metalness: 0.62 },
  wood: { roughness: 0.82, metalness: 0.02 },
} as const;

export function Block({
  position,
  size,
  color = "#74846a",
  surface = "paint",
}: {
  position: Point3;
  size: Point3;
  color?: string;
  surface?: keyof typeof surfaces;
}) {
  return (
    <mesh position={position} castShadow receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} {...surfaces[surface]} />
    </mesh>
  );
}

// Four feet connect low instruments to the common stage at y = -1.50.
// Pass the underside of the plate to preserve the instrument's scale.
export function StandFeet({ x, z, top }: { x: number; z: number; top: number }) {
  return (
    <group>
      {[-x, x].flatMap(u =>
        [-z, z].map(v => (
          <group key={u + ":" + v}>
            <Rod start={[u, -1.5, v]} end={[u, top, v]} radius={0.115} color="#58738a" />
            <Rod start={[u, -1.5, v]} end={[u, Math.min(top, -1.42), v]} radius={0.166} color="#111f30" />
            {top > -1.38 && <Rod start={[u, top - 0.06, v]} end={[u, top, v]} radius={0.153} color="#b77d3e" />}
          </group>
        ))
      )}
    </group>
  );
}

export function Rod({
  start,
  end,
  radius = 0.028,
  color = "#586d56",
}: {
  start: Point3;
  end: Point3;
  radius?: number;
  color?: string;
}) {
  const geometry = useMemo(() => {
    const from = new Vector3(...start);
    const to = new Vector3(...end);
    const direction = to.clone().sub(from);
    return {
      position: from.add(to).multiplyScalar(0.5),
      rotation: new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), direction.clone().normalize()),
      length: Math.max(0.001, direction.length()),
    };
  }, [...start, ...end]);
  return (
    <mesh position={geometry.position} quaternion={geometry.rotation} castShadow>
      <cylinderGeometry args={[radius, radius, geometry.length, 16]} />
      <meshStandardMaterial color={color} {...surfaces.metal} />
    </mesh>
  );
}

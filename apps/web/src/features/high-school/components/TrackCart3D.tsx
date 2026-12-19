import { Block, Rod } from "./ScenePrimitives3D";

// The rail contact is at y = -.75. A point on a wheel advances by the travelled
// distance divided by its radius. Keep this origin common to the two benches.
export function TrackCart({ x, distance, mass, color }: { x: number; distance: number; mass: number; color: string }) {
  // The full length, including both bump stops, remains exactly .70.
  return (
    <group position={[x, 0, 0]}>
      <Block position={[0, -0.465, 0]} size={[0.63, 0.28, 0.53]} color={color} />
      <Block position={[0, -0.315, 0]} size={[0.64, 0.025, 0.55]} color="#c9d6e4" surface="metal" />
      {[-1, 1].map(side => (
        <group key={side}>
          <Block position={[side * 0.3325, -0.44, 0]} size={[0.035, 0.145, 0.425]} color="#202e42" />
          <Rod start={[side * 0.21, -0.63, -0.33]} end={[side * 0.21, -0.63, 0.33]} radius={0.036} color="#c1ccd5" />
          {[-1, 1].map(sign => (
            <group key={sign} position={[side * 0.21, -0.63, sign * 0.29]} rotation={[0, 0, -distance / 0.12]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.12, 0.12, 0.08, 32]} />
                <meshStandardMaterial color="#111e2a" roughness={0.68} />
              </mesh>
              <Rod start={[0, 0, sign * 0.038]} end={[0, 0, sign * 0.052]} radius={0.084} color="#adbdce" />
              <Block position={[0, 0.046, sign * 0.055]} size={[0.024, 0.051, 0.009]} color="#172736" />
            </group>
          ))}
        </group>
      ))}
      {Array.from({ length: Math.ceil(mass * 2) }, (_, i) => (
        <Block
          key={i}
          position={[0, -0.283 + i * 0.04, 0]}
          size={[0.44, 0.038, 0.385]}
          surface="metal"
          color={i % 2 ? "#aec4d9" : "#efbe73"}
        />
      ))}
    </group>
  );
}

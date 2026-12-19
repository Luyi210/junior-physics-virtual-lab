import { memo } from 'react';
import { useThree } from '@react-three/fiber';
import { Grid, Environment, Lightformer } from '@react-three/drei';

// Reflect local, stationary softboxes rather than fetching an HDR panorama.
// Memoization keeps the one-frame cube capture independent of the clock.
export const InstrumentReflections = memo(function InstrumentReflections() {
  const supported = useThree(state => state.gl.extensions.has('EXT_color_buffer_float'));
  if (!supported) return null;
  return (
    <Environment resolution={128} frames={1} environmentIntensity={0.62}>
      <Lightformer form="rect" position={[0, 6, 1]} scale={[8, 3]} intensity={3} color="#eef8ff" target={[0, 0, 0]} />
      <Lightformer form="rect" position={[-4, 1, 2]} scale={[1.4, 6]} intensity={4} color="#a4e0ff" target={[0, 0, 0]} />
      <Lightformer form="rect" position={[3, 2, -5]} scale={[2, 4]} intensity={3} color="#ffdcaf" target={[0, 0, 0]} />
    </Environment>
  );
});

/** The stage top stays at the original ground height; all added depth is below it. */
export function SceneEnvironment3D() {
  return (
    <>
      <color attach="background" args={['#070e1b']} />
      <fog attach="fog" args={['#070e1b', 16, 35]} />
      <ambientLight intensity={0.22} color="#dce8f2" />
      <hemisphereLight args={['#d8edff', '#263242', 0.9]} />
      <directionalLight
        position={[4.5, 8, 5]}
        intensity={3.2}
        color="#fff1dc"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0001}
        shadow-normalBias={0.015}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-camera-near={0.5}
        shadow-camera-far={35}
      />
      <directionalLight position={[-5, 3, 4]} intensity={0.85} color="#9edbea" />
      <directionalLight position={[-4, 6, -5]} intensity={2} color="#b5d6ff" />

      {/* A lower room floor receives the stage shadow, without lifting any instrument. */}
      <mesh name="laboratory-floor" rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.97, 0]} receiveShadow>
        <planeGeometry args={[88, 88]} />
        <meshStandardMaterial color="#061120" roughness={0.94} metalness={0.72} />
      </mesh>

      {/* Single solid top replaces the old plane, so the two cannot z-fight. */}
      <mesh name="instrument-stage" position={[0, -1.65, 0]} castShadow receiveShadow>
        <boxGeometry args={[13, 0.3, 10]} />
        <meshStandardMaterial color="#142739" roughness={0.63} metalness={0.54} />
      </mesh>
      <mesh name="stage-recess" position={[0, -1.88, 0]} castShadow receiveShadow>
        <boxGeometry args={[12.7, 0.16, 9.7]} />
        <meshStandardMaterial color="#09131e" roughness={0.46} metalness={0.3} />
      </mesh>
      {/* Quiet edge inlays show perspective; they are not instrument scales or data. */}
      {[-1, 1].map(side => (
        <group key={side}>
          <mesh position={[0, -1.64, side * 5.006]}>
            <boxGeometry args={[12.7, 0.025, 0.012]} />
            <meshStandardMaterial color="#5f9aa8" emissive="#376775" emissiveIntensity={0.22} roughness={0.36} metalness={0.4} />
          </mesh>
          <mesh position={[side * 6.506, -1.64, 0]}>
            <boxGeometry args={[0.012, 0.025, 9.7]} />
            <meshStandardMaterial color="#b39a72" emissive="#69512f" emissiveIntensity={0.12} roughness={0.4} metalness={0.45} />
          </mesh>
        </group>
      ))}
      <Grid
        position={[0, -1.494, 0]}
        args={[12.9, 9.9]}
        cellSize={0.5}
        cellThickness={0.45}
        cellColor="#446882"
        sectionSize={2.5}
        sectionThickness={0.74}
        sectionColor="#58819b"
        fadeDistance={24}
        fadeStrength={1.15}
      />
    </>
  );
}

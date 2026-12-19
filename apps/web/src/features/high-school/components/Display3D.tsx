import { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { CanvasTexture, LinearFilter, SRGBColorSpace } from "three";

type DisplayProps = {
  text: string;
  width: number;
  height: number;
  position: [number, number, number];
  tilt?: number;
  color?: string;
};

// One small texture per instrument, updated only when its formatted reading
// changes. No font downloads or floating HTML; the screen turns with the meter.
export function Display3D({ text, width, height, position, tilt = 0, color = "#80ffe2" }: DisplayProps) {
  const invalidate = useThree(state => state.invalidate);
  const screen = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 320;
    canvas.height = 100;
    const context = canvas.getContext("2d");
    if (!context) return null;
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.minFilter = LinearFilter;
    map.generateMipmaps = false;
    return { map, context };
  }, []);
  useLayoutEffect(() => () => screen?.map.dispose(), [screen]);
  useLayoutEffect(() => {
    if (!screen) return;
    const { context: ctx, map } = screen;
    ctx.fillStyle = "#041822";
    ctx.fillRect(0, 0, 320, 100);
    ctx.save();
    ctx.fillStyle = color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 63px ui-monospace, monospace";
    ctx.shadowColor = color;
    ctx.shadowBlur = 7;
    ctx.fillText(text, 160, 53, 292);
    ctx.restore();
    map.needsUpdate = true;
    invalidate();
  }, [text, color, screen, invalidate]);
  if (!screen) return null;
  return (
    <mesh position={position} rotation={[tilt, 0, 0]}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={screen.map} toneMapped={false} />
    </mesh>
  );
}

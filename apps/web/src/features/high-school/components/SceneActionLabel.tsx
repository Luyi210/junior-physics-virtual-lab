import { createContext, useContext, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Html } from "@react-three/drei";

export const SceneActionDock = createContext<RefObject<HTMLDivElement | null> | undefined>(undefined);

// Html bridges the WebGL and DOM renderers. The instrument keeps its clickable
// mesh; its keyboard and touch equivalent stays put when the camera moves.
export function SceneActionLabel({ position, children }: { position: [number, number, number]; children: ReactNode }) {
  const dock = useContext(SceneActionDock)?.current;
  return (
    <Html position={position} center style={dock ? { pointerEvents: "none" } : undefined}>
      {dock ? createPortal(children, dock) : children}
    </Html>
  );
}

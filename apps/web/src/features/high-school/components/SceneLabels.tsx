import { createContext, useContext, useId, useMemo, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Html } from "@react-three/drei";
import { useThree } from "@react-three/fiber";

type Point = [number, number, number];
type Dock = RefObject<HTMLDivElement | null>;
type Mode = "hidden" | "inline" | { dock: Dock; active: string; select: (id: string) => void };
const SceneLabels = createContext<Mode>("inline");

// Keep annotations in world space on large screens. On a small canvas a row
// of full-size labels would cover the moving parts. Use keyboard/touch controls
// below the canvas and project the selected anchor with the same Three camera.
export function SceneLabelLayer({ visible, dock, children }: { visible: boolean; dock?: Dock; children: ReactNode }) {
  const compact = useThree(state => state.size.width < 620);
  const [active, setActive] = useState("");
  const mode = useMemo<Mode>(() => {
    if (!visible) return "hidden";
    if (!compact || !dock) return "inline";
    return { dock, active, select: (id: string) => setActive(current => (current === id ? "" : id)) };
  }, [active, compact, visible, dock]);
  return <SceneLabels.Provider value={mode}>{children}</SceneLabels.Provider>;
}

export function Label({ position, anchor, children }: { position: Point; anchor?: Point; children: ReactNode }) {
  const mode = useContext(SceneLabels);
  const id = useId();
  if (mode === "hidden") return null;
  const dock = mode === "inline" ? null : mode.dock.current;
  if (mode === "inline" || !dock) {
    return (
      <Html position={position} center distanceFactor={9} style={{ pointerEvents: "none" }}>
        <span className="hs-3d-label">{children}</span>
      </Html>
    );
  }
  const selected = mode.active === id;
  return (
    <Html position={anchor ?? position} center style={{ pointerEvents: "none" }}>
      {selected && <span className="hs-label-target" aria-hidden />}
      {createPortal(
        <button type="button" aria-pressed={selected} onClick={() => mode.select(id)}>
          {children}
        </button>,
        dock
      )}
    </Html>
  );
}

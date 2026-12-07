import { useEffect, useState } from "react";

export type JuniorLabSurface = "bento" | "observatory";

const STORAGE_KEY = "gewu:junior-lab-surface";

function readInitialSurface(): JuniorLabSurface {
  try {
    if (typeof window !== "undefined") {
      const hashQuery = window.location.hash.split("?")[1] ?? "";
      const q = new URLSearchParams(hashQuery).get("surface");
      if (q === "observatory" || q === "bento") return q;
      if (window.localStorage.getItem(STORAGE_KEY) === "observatory") return "observatory";
    }
    return "bento";
  } catch {
    return "bento";
  }
}

export function useJuniorLabCockpit(inActiveExperiment: boolean) {
  const [surface, setSurfaceState] = useState<JuniorLabSurface>(readInitialSurface);
  const [railCollapsed, setRailCollapsed] = useState<boolean>(inActiveExperiment);

  useEffect(() => {
    setRailCollapsed(inActiveExperiment);
  }, [inActiveExperiment]);

  const toggleSurface = () => {
    setSurfaceState((prev) => {
      const next: JuniorLabSurface = prev === "bento" ? "observatory" : "bento";
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage quota errors in private mode.
      }
      return next;
    });
  };

  const toggleRail = () => setRailCollapsed((prev) => !prev);

  return { surface, railCollapsed, toggleSurface, toggleRail };
}

import type { ReactNode } from "react";

export interface CoreConcept {
  title: string;
  law: string;
  condition: string;
  application: string;
}

export interface FrameEvidence {
  reading: string;
  why: string;
}

export interface Activity {
  prompt: string;
  options: { label: string; hint: string; correct?: true }[];
  control: string;
  stops: [string, string, string];
  extraStops?: readonly { progress: number; label: string }[];
  frame: (t: number, choice: number | null) => { drawing: ReactNode; reading: string; why: string };
  concept: CoreConcept;
}

import { createContext } from "react";

// Switching to the paper or the experiment pauses the lesson at its current step.
export const LessonActivity = createContext(true);
export const LessonPlaying = createContext(false);

// A new request can point to the same shot again after the student has advanced.
export const LessonDestination = createContext<{ shotId: string } | null>(null);

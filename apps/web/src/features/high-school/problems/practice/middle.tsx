import type { Activity } from "./activity";
import { mechanical } from "./middleMechanics";
import { spectroscopy } from "./middleSpectroscopy";
import { rail } from "./middleRail";

export const middle: Record<number, Activity[]> = {
  ...mechanical, ...spectroscopy, 15: rail
};

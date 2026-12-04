import { describe, expect, it } from "vitest";
import { chargedTrack, detachAngle, gaokaoSceneModel, launchDelay, meetTime } from "./gaokaoSceneModels";

function values(id: number, x: number) {
  const scene = gaokaoSceneModel(id);
  if (!scene) throw new Error("Missing problem " + id);
  return scene.curves.map(curve => curve.at(x));
}

describe("Gaokao model coordinates", () => {
  it("keeps every displayed curve within its plot over the complete control range", () => {
    for (let id=2; id<=22; id++) {
      const model=gaokaoSceneModel(id)!;
      for (let i=0; i<=200; i++) {
        const x=model.xRange[0]+(model.xRange[1]-model.xRange[0])*i/200;
        for (const curve of model.curves) {
          const y=curve.at(x);
          expect(y).toBeGreaterThanOrEqual(model.yRange[0]-1e-9);
          expect(y).toBeLessThanOrEqual(model.yRange[1]+1e-9);
        }
      }
    }
  });
  it("accounts for all incident energy and conserves momentum in the elastic examples", () => {
    for (const r of [.25,1,4]) {
      expect(values(2,r).reduce((a,b)=>a+b,0)).toBeCloseTo(1);
      const [b,a]=values(4,r);
      expect(r*b+a).toBeCloseTo(r);
      expect(r*b*b+a*a).toBeCloseTo(r);
      const [u,v]=values(10,r);
      expect(u+r*v).toBeCloseTo(1);
      expect(u*u+r*v*v).toBeCloseTo(1);
    }
  });
  it("meets on the axis with both particles moving upward", () => {
    const a=chargedTrack(meetTime,1), b=chargedTrack(meetTime-launchDelay,1.7);
    expect(a[0]).toBeCloseTo(b[0],9);
    expect(a[1]).toBeCloseTo(0,9);
    expect(b[1]).toBeCloseTo(0,9);
    expect(chargedTrack(meetTime-1e-5,1)[1]).toBeLessThan(0);
    expect(chargedTrack(meetTime-launchDelay-1e-5,1.7)[1]).toBeLessThan(0);
  });
  it("matches the stated transition and endpoint conditions", () => {
    expect(values(7,.5)[0]).toBeCloseTo(2);
    expect(values(8,-30)[0]).toBeCloseTo(0);
    expect(values(8,30)[0]).toBeCloseTo(1/Math.sqrt(3));
    expect(values(11,detachAngle)[0]).toBeCloseTo(0);
    expect(values(12,60)[0]).toBeCloseTo(values(12,60)[1]);
    expect([0,.1,.2].map(t=>values(13,t)[0])).toEqual([0,.2,0]);
    for (const speed of [1/3,1,1.75]) {
      expect(values(15,speed)[0]).toBeCloseTo(values(15,speed)[1]);
    }
    expect(values(18,.5)[0]).toBeCloseTo(1);
    expect(values(19,.5)).toEqual([1,1]);
    expect(values(20,1)[0]).toBeCloseTo(.5);
    expect(values(21,6)[0]).toBeCloseTo(11);
    expect(values(22,1)).toEqual([0,0]);
  });
});

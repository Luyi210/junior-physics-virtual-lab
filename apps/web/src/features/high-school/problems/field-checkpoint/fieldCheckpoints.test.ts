import { describe, expect, it } from "vitest";
import { launchDelay, meetTime } from "../gaokaoSceneModels";
import { answerMass, arrivalTime, exercises, firstReturn, meetingX, position, selectorExit } from "./fieldCheckpoints";

function checkPoint(actual:number[], x:number, y:number) {
  expect(actual[0]).toBeCloseTo(x,10);
  expect(actual[1]).toBeCloseTo(y,10);
}

describe("山东卷双粒子的标准答案互动",()=>{
  it("选择器内做直线运动，进入Ⅰ区后沿半径 h 的四分之一圆到 O",()=>{
    expect(position(0,.1,"a",1)[1]).toBe(1);
    checkPoint(position(0,selectorExit,"a",1),-1,1);
    const [x,y]=position(0,.75,"a",1);
    expect(Math.hypot(x+1,y)).toBeCloseTo(1,10);
    checkPoint(position(0,1,"a",1),0,0);
  });
  it("三段半圆依次抵达 A、B、P，与题设的长度、时间相符",()=>{
    checkPoint(position(1,launchDelay/arrivalTime,"a",1),2/5,0);
    checkPoint(position(1,firstReturn/arrivalTime,"a",1),7/30,0);
    checkPoint(position(1,1,"a",1),19/30,0);
    expect(arrivalTime).toBeCloseTo(2*Math.PI/5+Math.PI/12,10);
  });
  it("质量选项控制真实轨迹，只有 17/10 能同时同地且两粒子都向上",()=>{
    checkPoint(position(2,launchDelay/meetTime,"b",answerMass),0,0);
    checkPoint(position(2,1,"a",1),meetingX,0);
    for(const choice of exercises[2].choices) {
      const [x,y]=position(2,1,"b",choice.mass!);
      expect(Math.hypot(x-meetingX,y)<1e-8).toBe(Boolean(choice.correct));
    }
    for(const particle of ["a","b"] as const) {
      const [x,y]=position(2,1-1e-5,particle,answerMass);
      expect(y).toBeLessThan(0);
      expect(x).toBeCloseTo(meetingX,6);
    }
  });
});

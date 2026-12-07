import JXG from "jsxgraph";
import { launchDelay, meetTime } from "../gaokaoSceneModels";
import { position, selectorExit, meetingX, type QuestionStep, type XY } from "./fieldCheckpoints";

const ink = { axes:"#789ba8", text:"#e4eff2", a:"#85e7db", b:"#ffc383", field:"#afa5ef" };
export type BoardState = { progress: number; mass: number };

export function drawFieldBoard(node: HTMLDivElement, step: QuestionStep, read: () => BoardState) {
  const bounds: [number,number,number,number] = step === 0 ? [-3.05,1.83,.52,-.37]
    : step === 1 ? [-.09,.20,.76,-.28] : [-.21,.47,2.67,-.52];
  const board = JXG.JSXGraph.initBoard(node, {
    boundingbox: bounds, keepaspectratio:true, axis:false, renderer:"svg",
    showCopyright:false, showNavigation:false, showInfobox:false,
    registerEvents:false, resize:{enabled:false,throttle:100}
  });
  const common = { fixed:true, highlight:false, withLabel:false };
  const line = (start: XY, end: XY, dashed = false) => board.create("segment",[start,end], {
    ...common, strokeColor:ink.axes, strokeWidth:1.3, dash:dashed ? 2 : 0
  });
  const label = (x:number, y:number, text:string, color=ink.text) => board.create("text",[x,y,text],{
    ...common, fontSize:12, strokeColor:color, display:"internal", parse:false
  });
  const current = (particle:"a"|"b"):XY => position(step, read().progress, particle, read().mass);

  function track(particle:"a"|"b", ghost=false) {
    const curve=board.create("curve",[[0],[0]],{
      ...common, strokeColor:ghost?ink.axes:ink[particle], strokeWidth:ghost?1.2:2.6,
      dash:ghost?2:0, strokeOpacity:ghost?.62:1
    });
    curve.updateDataArray=function() {
      const {progress,mass}=read();
      const end=ghost?1:progress;
      const count=Math.max(2,Math.ceil(end*(step===2?360:96)));
      this.dataX=[]; this.dataY=[];
      for(let i=0;i<=count;i++){
        const [x,y]=position(step,end*i/count,particle,mass);
        this.dataX.push(x); this.dataY.push(y);
      }
    };
  }
  board.suspendUpdate();
  if(step===0){
    line([-2.88,1.46],[-1.25,1.46]); line([-2.88,.54],[-1.25,.54]);
    line([-1,1],[-1,0],true); line([-1,0],[0,0],true);
    label(-2.83,1.66,"速度选择器"); label(-.93,1.34,"Ⅰ区 ⊙");
    label(-.83,-.14,"R₁ = h",ink.a); label(.04,-.03,"O");
    label(-1.1,1.16,"(−h, h)");
    const xy=(fieldY:number)=>[()=>current("a")[0],()=>current("a")[1]+fieldY];
    for(const [offset,color] of [[.35,ink.field],[-.35,ink.b]] as const){
      board.create("arrow",[xy(0),xy(offset)],{...common,strokeWidth:2,strokeColor:color,
        visible:()=>read().progress<selectorExit});
      board.create("text",[()=>current("a")[0]+.07,()=>current("a")[1]+offset*.75,offset>0?"qvB₀":"qE"],
        {...common,display:"internal",parse:false,strokeColor:color,fontSize:13,visible:()=>read().progress<selectorExit});
    }
  } else {
    line([bounds[0],0],[bounds[2],0]); label(-.05,.035,"O"); label(bounds[2]-.065,.037,"x");
    if(step===1){
      label(.025,.145,"Ⅲ · 12B"); label(.025,-.24,"Ⅱ · 5B");
      label(.4,.036,"A"); label(7/30-.025,-.035,"B"); label(19/30+.009,.029,"P");
    }else{
      label(.17,.28,"Ⅲ · 12B"); label(.17,-.40,"Ⅱ · 5B");
      line([meetingX,-.08],[meetingX,.24],true); label(meetingX-.09,.30,"a 第 9 次");
    }
  }
  if(step<2)track("a",true);
  track("a");
  if(step===2)track("b");
  for(const particle of (step===2?["a","b"]:["a"]) as ("a"|"b")[]){
    if(step===2){
      // Tangents have equal length for both particles, which enter with the same speed.
      const arrowTip=(axis:0|1)=>{
        const {progress,mass}=read();
        const next=position(step,progress+.00001,particle,mass);
        const prev=position(step,progress-.00001,particle,mass);
        const dx=next[0]-prev[0],dy=next[1]-prev[1], norm=Math.hypot(dx,dy);
        return current(particle)[axis]+(norm>0?.18*(axis===0?dx:dy)/norm:0);
      };
      board.create("arrow",[[()=>current(particle)[0],()=>current(particle)[1]],[()=>arrowTip(0),()=>arrowTip(1)]],
        {...common,strokeColor:ink[particle],strokeWidth:particle==="a"?3:1.5,
          visible:()=>particle==="a" || read().progress>=launchDelay/meetTime});
    }
    board.create("point",[()=>current(particle)[0],()=>current(particle)[1]],{
      ...common,name:"",size:particle==="a"?3:5,face:particle==="a"?"o":"diamond",
      strokeWidth:2,strokeColor:ink[particle],fillColor:ink[particle],fillOpacity:particle==="a"?1:0
    });
  }
  board.unsuspendUpdate();
  // The panel can be collapsed, or the device rotated after mount. Reapply
  // the world bounds after resizing to preserve circular trajectories.
  const resize = new ResizeObserver(() => {
    const width=node.clientWidth, height=node.clientHeight;
    if(width && height){
      const scale=Math.min(width/(bounds[2]-bounds[0]),height/(bounds[1]-bounds[3]));
      const cx=(bounds[0]+bounds[2])/2, cy=(bounds[1]+bounds[3])/2;
      const halfWidth=width/(2*scale), halfHeight=height/(2*scale);
      board.resizeContainer(width,height,true,true);
      board.setBoundingBox([cx-halfWidth,cy+halfHeight,cx+halfWidth,cy-halfHeight],false);
    }
  });
  resize.observe(node);
  return { update:()=>board.update(), dispose:()=>{resize.disconnect();JXG.JSXGraph.freeBoard(board);} };
}

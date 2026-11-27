'use strict';

const vaultLayout={
  bounds:{left:-5.55,right:5.55,near:-3.68,far:4.77},
  levers:[[-3.62,2.20],[0,2.20],[3.62,2.20]],
  clue:[-4.52,3.70],
  fenceZ:-1.50,grateWidth:2.10,chest:[0,-3.13],
  spiders:[[-3.96,.13],[-1.98,3.52],[-.51,.31],[2.21,3.52],[3.98,.22]]
};
const vaultOrder=[0,2,1];
const vaultGateLift=.72;
const vaultMarks=['I','II','III'];
const strawHelmetItem={id:'helmet',name:'Straw Helmet',price:8,detail:'A close-fitting cap woven from tough straw. DEF +1 when equipped.'};

function strawHelmet(point,quad,triangle){
  const segments=12;
  const rim=i=>1.292+.117*Math.max(0,Math.cos(i*Math.PI/6));
  const ring=(i,level)=>{
    const a=i*Math.PI/6;
    const [y,rx,rz]=[[rim(i),.216,.230],[rim(i)+.045,.222,.233],[1.512,.172,.179],[1.564,.103,.111]][level];
    return point(Math.sin(a)*rx,y,Math.cos(a)*rz-.006);
  };
  for(let i=0;i<segments;i++){
    const a=ring(i,0),b=ring(i+1,0),c=ring(i+1,1),d=ring(i,1);
    const shade=.89+.11*Math.cos((i+.5)*Math.PI/6);
    quad(a,b,c,d,0x6a533c,shade);
    quad(d,c,ring(i+1,2),ring(i,2),i%2?0xb49055:0xc4a269,shade);
    quad(ring(i,2),ring(i+1,2),ring(i+1,3),ring(i,3),i%2?0xb59058:0xd0ad73,shade);
    triangle(ring(i,3),ring(i+1,3),point(0,1.589,-.018),0xb49360,shade);
    const seam=(y,amount)=>[0,1,2].map(j=>y[j]+(amount[j]-y[j])*.10);
    quad(seam(a,b),seam(b,a),seam(c,d),seam(d,c),0xa78054,shade);
  }
  quad(point(-.060,1.414,.233),point(.060,1.414,.233),point(.055,1.452,.236),point(-.055,1.452,.236),0x866044);
  quad(point(-.018,1.421,.236),point(.018,1.421,.236),point(.018,1.448,.239),point(-.018,1.448,.239),0xe4c28a);
}

function createMillVaultArt({block,top,oval,triangle,quad,crystal,chest,random,drawSpiders}){
  const {levers,clue,fenceZ,grateWidth}=vaultLayout;
  const half=grateWidth/2,iron=0x646d76;
  const box=(x,y,z,w,h,d,color,shade=1)=>block(x-w/2,y,z-d/2,w,h,d,color,shade);
  function numerals(x,z,count,color,y=.022){
    for(let i=0;i<count;i++)top(x+(i-(count-1)/2)*.081-.018,y,z,.036,.12,color);
  }
  function scenery(){
    for(let row=0;row<17;row++){
      const z=-4.21+row*.55;
      for(let col=0;col<15;col++){
        const x=-5.94+col*.79+(row%2)*.19;
        top(x,-.01,z,Math.min(.77,5.95-x),.531,0x606169,.72+random()*.31);
      }
    }
    for(let row=0;row<6;row++)for(let i=0;i<18;i++){
      const x=-5.99+i*.664;
      block(x,row*.418,-4.23,.642,.392,.36,row%2?0x645b62:0x6e6266,.87+random()*.22);
    }
    for(const side of [-1,1]){
      const x=side*5.85;
      box(x,0,.30,.26,2.05,9.15,0x565361);
      for(const z of [-3.36,-1.50,1.72,4.17])box(x,.01,z,.32,2.20,.33,0x68717b);
      box(side*3.30,.034,4.95,4.86,.28,.26,0x514952);
      box(side*3.45,.007,fenceZ,4.80,1.86,.37,0x555766);
      box(side*3.45,1.82,fenceZ,4.80,.13,.47,iron);
      for(const u of [1.16,2.95,4.55])box(side*u,.009,fenceZ,.18,2.00,.52,0x737581);
      box(side*half,1.91,fenceZ,.27,.35,.47,0x777682);
      box(side*1.86,1.61,-3.78,.195,.24,.19,0xe7aa64);
      box(side*1.86,1.54,-3.79,.258,.09,.25,0x635058);
    }
    box(0,2.18,fenceZ,2.48,.24,.47,0x777682);
    box(0,.004,4.60,1.52,.040,.61,0x8d7c6b);
    top(-.96,.012,-3.79,1.92,1.45,0x77665f);
    for(const [i,[x,z]] of levers.entries()){
      top(x-.36,.012,z-.27,.72,.55,0x8b827c);
      top(x-.28,.016,z-.20,.56,.40,0x4c4e58);
      numerals(x,z+.32,i+1,0xcebc99);
    }
    top(clue[0]-.54,.015,clue[1]-.23,1.08,.46,0x8b7c70);
    top(clue[0]-.48,.018,clue[1]-.17,.96,.34,0x494650);
    for(const [rank,index] of vaultOrder.entries())numerals(clue[0]+(rank-1)*.31,clue[1]-.055,index+1,0xc09967,.024);
  }
  function handle(x,z,tilt){
    const bottom=.07,length=.51,topY=bottom+Math.cos(tilt)*length,topZ=z+Math.sin(tilt)*length;
    function beam(w,d,base,end,y1,y2,color){
      const a=[x-w,y1,base-d],b=[x+w,y1,base-d],c=[x+w,y1,base+d],e=[x-w,y1,base+d];
      const A=[x-w,y2,end-d],B=[x+w,y2,end-d],C=[x+w,y2,end+d],E=[x-w,y2,end+d];
      quad(A,B,C,E,color,1.18);
      quad(e,c,C,E,color,.96);
      quad(b,c,C,B,color,.81);
      quad(a,e,E,A,color,.74);
      quad(a,b,B,A,color,.66);
    }
    beam(.039,.039,z,topZ,bottom,topY,iron);
    beam(.106,.069,topZ,topZ,topY-.068,topY+.054,0xbb8b52);
  }
  function action(state,t){
    const gateAge=state.vaultGateAt===null?0:Math.max(0,state.playTime-state.vaultGateAt);
    const lift=Math.min(1,gateAge/vaultGateLift);
    const floor=.015+1.93*lift*lift*(3-2*lift);
    for(let i=-4;i<=4;i++)box(i*.229,floor,fenceZ,.053,2.16-floor,.105,iron);
    box(0,floor,fenceZ,grateWidth,.09,.14,0x827a81);
    box(0,Math.min(2.15,floor+.59),fenceZ,grateWidth,.071,.15,iron);
    for(const [i,[x,z]] of levers.entries()){
      const lever=state.vaultLeverMotion[i];
      const time=Math.max(0,Math.min(1,(state.playTime-lever.at)/.22));
      handle(x,z,lever.from+(lever.to-lever.from)*time*time*(3-2*time));
      top(x-.086,.020,z+.24,.172,.045,lever.to>0?0x96d0a7:0x756a61);
    }
    const [x,z]=vaultLayout.chest;
    chest(x,z,state.vaultChestOpen);
    if(state.vaultGateAt!==null&&!state.vaultChestOpen){
      const pulse=.87+.13*Math.sin(t*5.4);
      crystal(x,.84+Math.sin(t*3)*.075,z+.03,.095*pulse,.24*pulse,0xecc279,t);
    }
    if(state.vaultPotion){
      const {x,z}=state.vaultPotion;
      const y=.13+.036*Math.sin(t*5.1);
      oval(x,.011,z,.21,.17,0x514246,8);
      box(x,y,z,.23,.27,.17,0xaf524e);
      box(x,y+.22,z,.114,.121,.094,0xbea575);
      box(x-.04,y+.079,z+.087,.072,.110,.018,0xe6a6a2);
    }
    if(state.vaultGem){
      const {x,z}=state.vaultGem;
      oval(x,.011,z,.21,.17,0x514246,8);
      crystal(x,.13+.052*Math.sin(t*5.4),z,.15,.31,0x68d3ae,t*1.9);
    }
    drawSpiders(state.vaultSpiders,state.playTime);
  }
  return {scenery,action};
}

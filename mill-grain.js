'use strict';

const grainLayout={
  bounds:{left:-5.55,right:5.55,near:-3.69,far:4.77},
  exit:[3.54,-3.72],
  stone:[-.44,-1.58,2.45,1.91,.97],
  sacks:[-3.92,-2.51,1.43,1.15,.68],
  crates:[[-3.63,1.10,.89],[1.99,.53,.92],[3.47,2.63,.84]]
};
const grainNoteDrop=[grainLayout.crates[1][0],grainLayout.crates[1][1]+.65];
const emperorNoteText='The Emperor says you must find a way to take away his sense of smell for with it he can track us all.';

function emperorNoteArt(point,quad,triangle){
  quad(point(-.28,-.19,0),point(.28,-.19,0),point(.28,.19,0),point(-.28,.19,0),0x9e744a);
  quad(point(-.28,-.19,0),point(.28,-.19,0),point(.28,-.19,.055),point(-.28,-.19,.055),0xb58a58);
  quad(point(-.28,-.19,.055),point(.28,-.19,.055),point(.28,.19,.055),point(-.28,.19,.055),0xf6e2b7);
  triangle(point(-.28,.19,.057),point(.28,.19,.057),point(0,-.072,.057),0xb88c61);
  triangle(point(-.255,.19,.061),point(.255,.19,.061),point(0,-.036,.061),0xffedc9);
  // The red wax seal distinguishes the folded letter from crate splinters.
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,b=a+Math.PI/4;
    triangle(point(0,-.055,.080),point(.072*Math.cos(a),-.055+.060*Math.sin(a),.073),
      point(.072*Math.cos(b),-.055+.060*Math.sin(b),.073),i<4?0xb4343b:0x852b32);
  }
}

function drawMillCrateDebris(block,x,z,time){
  if(time>=1.36||time>1&&Math.floor((time-1)*17)%2)return;
  const travel=Math.min(1,time/.26);
  for(let i=0;i<7;i++){
    const a=i*2.4,spread=(.13+(i%3)*.15)*travel;
    const y=.020+Math.sin(travel*Math.PI)*(.34+(i%4)*.064);
    block(x+Math.sin(a)*spread-.10,y,z+Math.cos(a)*spread-.0475,.20,.046,.095,
      i%2?0xaf865f:0x89644d,1,a+travel);
  }
}

function createGrainArt({block,top,oval,triangle,quad,crate,random}){
  const {stone,sacks,crates,exit}=grainLayout;
  const [mx,mz]=stone;
  const rocks=[0x6b5d5d,0x6f6461,0x61565b,0x7a6b63];
  function box(x,y,z,w,h,d,color,shade=1,angle=0){
    block(x-w/2,y,z-d/2,w,h,d,color,shade,angle);
  }
  function disc(x,y,z,rx,rz,h,phase,color){
    const p=(i,level,r=1)=>[x+Math.cos(i)*rx*r,level,z+Math.sin(i)*rz*r];
    for(let i=0;i<16;i++){
      const a=phase+i*Math.PI/8,b=a+Math.PI/8;
      quad(p(a,y),p(b,y),p(b,y+h,.95),p(a,y+h,.95),color,.68+i%4*.075);
      triangle(p(a,y+h,.95),p(b,y+h,.95),[x,y+h,z],color,.92+i%4*.045);
    }
  }
  function sack(x,z,w,h){
    const p=(angle,y,r)=>[x+Math.cos(angle)*w*r,y,z+Math.sin(angle)*w*.65*r];
    const profile=[[.016,.80],[h*.38,1.0],[h*.72,.80],[h*.9,.36],[h,.29]];
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,b=a+Math.PI/4;
      for(let j=1;j<profile.length;j++)quad(p(a,...profile[j-1]),p(b,...profile[j-1]),
        p(b,...profile[j]),p(a,...profile[j]),0xac895e,.77+i%4*.085);
    }
    oval(x,h,z,w*.28,w*.19,0x685044,8);
    box(x,h*.91,z+.15,.105,.025,.028,0x735943);
  }
  function scenery(){
    for(let row=0;row<19;row++){
      const z=-4.1+row*.488;
      top(-5.94,-.012,z,11.88,.472,0x756051,.73+random()*.34);
      for(let i=0;i<6;i++){
        const x=-5.91+i*2.08+row%3*.39;
        if(x<5.85)top(x,.002,z,.021,.468,0x4e413e,.91);
      }
    }
    for(const [start,end] of [[-5.98,exit[0]-.79],[exit[0]+.79,5.98]]){
      for(let j=0;j<6;j++)for(let x=start;x<end;x+=.61){
        block(x,j*.413,-4.25,Math.min(.586,end-x),.387,.38,rocks[(Math.round(x*5)+j+36)%4],.91+random()*.16);
      }
    }
    for(const x of [-5.87,5.87]){
      box(x,.0,.21,.24,2.05,8.91,0x56494a);
      for(const z of [-3.47,-.38,2.5])box(x,.03,z,.28,2.13,.26,0x664c40);
    }
    box(0,2.43,-3.98,11.8,.23,.39,0x554039);
    box(exit[0],.01,-4.19,1.48,2.25,.11,0x27232e);
    for(const x of [exit[0]-.78,exit[0]+.78])box(x,.01,-3.81,.20,2.28,.31,0x8b7366);
    box(exit[0],2.18,-3.82,1.81,.24,.36,0x9b8169);
    top(exit[0]-.67,.006,-4.18,1.34,1.03,0x4e4550);
    box(0,.004,4.62,1.60,.035,.66,0x9e8068);
    for(const side of [-1,1])box(side*3.21,.015,4.94,4.58,.25,.30,0x5f4d42);
    disc(mx,.028,mz,1.16,.91,.66,0,0x55525a);
    box(mx,.025,mz,1.47,.35,1.25,0x645950);
    for(const [x,z,w,h] of [[-4.35,-2.71,.38,.71],[-3.88,-2.41,.38,.67],[-3.50,-2.76,.41,.82],
      [4.78,-2.31,.34,.54],[-4.95,2.65,.31,.52]])sack(x,z,w,h);
    for(let i=0;i<92;i++){
      const x=mx-1.65+(i*23%315)/100,z=mz+.60+(i*31%81)/100;
      const r=.012+(i%4)*.008;
      triangle([x-r,.012,z],[x+r,.012,z],[x+.003,.012,z+r*1.5],0xc4a479,.63+i%4*.08);
    }
    for(const x of [-2.54,1.68]){
      box(x,1.54,-3.61,.166,.10,.15,0x4d3935);
      box(x,1.65,-3.60,.125,.17,.13,0xe48d49);
      box(x,1.82,-3.61,.169,.047,.16,0x524038);
    }
    box(mx,2.21,mz-.14,2.55,.18,.19,0x654a3e);
    box(mx+.97,.022,mz-.76,.16,2.29,.24,0x614b42);
  }

  function action(state,t){
    const spin=t*.81;
    disc(mx,.61,mz,1.13,.86,.29,spin,0x817775);
    for(let i=0;i<6;i++){
      const a=spin+i*Math.PI/3;
      const st=(radius,offset,y)=>[mx+Math.sin(a+offset)*radius,y,mz+Math.cos(a+offset)*radius*.77];
      triangle(st(.28,0,.904),st(1.02,.05,.904),st(.87,.09,.904),0xb2a198,.82);
    }
    box(mx,.894,mz,.142,1.359,.145,0x8d6b52,1,spin);
    box(mx,1.91,mz,.273,.105,.29,0xa68462,1,spin);
    for(const [i,[x,z,r]] of crates.entries()){
      const since=state.grainCrates[i];
      if(since===null)crate(x,.02,z,r);
      else drawMillCrateDebris(block,x,z,state.playTime-since);
    }
    if(state.note==='floor'){
      const [x,z]=grainNoteDrop,age=state.playTime-state.grainCrates[1];
      const toss=Math.min(1,Math.max(0,age/.32));
      const dropZ=crates[1][1]+(z-crates[1][1])*toss;
      const hover=.08+Math.sin(toss*Math.PI)*.34+Math.sin(t*3.9)*.0175*toss;
      const scale=.5;
      oval(x,.014,dropZ,.44*scale,.24*scale,0x493831,8);
      emperorNoteArt((u,v,depth)=>[x+u*1.55*scale,hover+(v*.70+depth)*scale,
        dropZ+(-v*1.23+depth*.30)*scale],quad,triangle);
      const glintAge=age>=1.36?(age-1.36)%1.7:Infinity;
      const glint=Math.max(0,Math.min(glintAge/.08,(.36-glintAge)/.28));
      if(glint>0){
        const sx=x+.22,y=hover+.20,sz=dropZ+.12,r=.12*glint;
        quad([sx-r,y,sz],[sx,y+r*.25,sz],[sx+r,y,sz],[sx,y-r*.25,sz],0xffe4a2);
        quad([sx,y-r,sz+.001],[sx-r*.25,y,sz+.001],[sx,y+r,sz+.001],[sx+r*.25,y,sz+.001],0xfff2ce);
      }
    }
    for(let i=0;i<28;i++){
      const phase=(t*(.23+i%5*.019)+i*.227)%1;
      const x=mx-1.13+i*19%220/100+phase*.93,z=mz+.31+i*27%183/100;
      const y=.28+phase*1.72+i%5*.10,r=.015+i%3*.003;
      triangle([x-r,y,z],[x+r,y,z],[x,y+r*1.8,z],0xd5b184,.96,
        .22+.48*Math.sin(phase*Math.PI));
    }
  }
  return {scenery,action};
}

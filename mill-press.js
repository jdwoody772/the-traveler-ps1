'use strict';

const pressLayout={
  bounds:{left:-5.55,right:5.55,near:-3.69,far:4.77},
  plate:[0,.51,2.25,1.50],
  belts:[[-3.60,.51,4.72,1.43,.80,1],[3.60,.51,4.72,1.43,.80,-1]],
  north:[0,-3.68],east:[5.52,2.87],
  spiders:[[-2.92,2.76],[2.61,-2.18]]
};
const pressTiming={warning:.98,drop:1.54,impact:1.68,lift:2.01,cycle:2.68};
function pressPhase(time){
  const {warning,drop,impact,lift}=pressTiming;
  if(time<warning)return 'up';
  if(time<drop)return 'warning';
  if(time<impact)return 'dropping';
  if(time<lift)return 'down';
  return 'lifting';
}
function pressHeight(time){
  const {warning,drop,impact,lift,cycle}=pressTiming;
  const high=2.17,low=.15;
  if(time<warning)return high;
  if(time<drop)return high-.19*(time-warning)/(drop-warning);
  if(time<impact)return high-.19-(high-.19-low)*((time-drop)/(impact-drop))**2;
  if(time<lift)return low;
  const amount=(time-lift)/(cycle-lift);
  return low+(high-low)*amount*amount*(3-2*amount);
}

function createMillPressArt({block,top,oval,triangle,quad,random,drawSpiders}){
  const {plate,belts}=pressLayout;
  const [,plateZ,plateW,plateD]=plate;
  const iron=0x686b77,wood=0x60473c,dark=0x494451;
  const box=(x,y,z,w,h,d,color,shade=1)=>block(x-w/2,y,z-d/2,w,h,d,color,shade);
  function scenery(){
    for(let row=0;row<19;row++){
      const z=-4.12+row*.492;
      top(-5.94,-.015,z,11.88,.476,0x685750,.78+random()*.30);
      for(let col=0;col<7;col++){
        const x=-5.97+col*1.87+row%3*.63;
        if(x<5.88)top(x,.001,z,.021,.470,0x483d40,.88);
      }
    }
    for(const [a,b] of [[-6.0,-.83],[.83,6.0]]){
      for(let row=0;row<6;row++)for(let x=a;x<b;x+=.72){
        const color=[0x5d5762,0x685b63,0x645961,0x777078][(row+Math.round(x*8)+50)%4];
        block(x,row*.412,-4.18,Math.min(.69,b-x),.386,.39,color,.89+random()*.18);
      }
    }
    box(0,.012,-4.17,1.50,2.21,.083,0x1f2029);
    top(-.71,.009,-4.11,1.42,.87,0x4b4550);
    for(const x of [-.79,.79])box(x,0,-3.79,.24,2.19,.29,0x857576);
    box(0,2.17,-3.80,1.87,.23,.31,0x897d7e);
    box(-5.86,.0,.17,.26,2.01,8.92,dark);
    for(const [a,b] of [[-4.24,2.14],[3.65,4.71]])
      box(5.87,0,(a+b)/2,.26,2.01,b-a,dark);
    box(5.74,.008,2.875,.36,.036,1.48,0x918277);
    for(const z of [2.13,3.66])box(5.77,.01,z,.29,1.91,.19,0x837076);
    box(5.77,1.90,2.87,.34,.18,1.77,0x837076);
    box(0,.008,4.59,1.52,.058,.68,0x8a766b);
    for(const side of [-1,1])box(side*3.06,.026,4.95,4.58,.30,.27,0x635152);
    for(const side of [-1,1]){
      const x=side*1.28,z=plateZ-.74;
      box(x,.011,z,.37,2.82,.34,wood);
      box(x,.0,z,.42,.151,.40,iron);
      box(x,2.39,z,.44,.19,.42,0x877065);
      box(x,2.78,z,.38,.15,.40,0x9b7971);
    }
    box(0,2.73,plateZ-.76,2.98,.23,.44,0x7b594e);
    box(0,2.69,plateZ-.28,.43,.24,.77,dark);
    box(0,.004,plateZ,plateW+.16,.037,plateD+.13,0x4c4855);
    box(0,.041,plateZ,plateW,.035,plateD,0x6b6771);
    for(const x of [-plateW*.47,plateW*.47])for(const z of [plateZ-.53,plateZ+.56])
      box(x,.077,z,.115,.023,.124,iron);
    for(const [x,z,w,d] of belts){
      box(x,.035,z,w,.635,d,dark);
      box(x,.08,z,w,.29,d+.031,0x6d5050);
      for(let i=0;i<4;i++){
        const u=x+w*(i/4-.38);
        box(u,.29,z+d*.50,.086,.26,.059,0x77727c);
      }
      for(const u of [x-w*.42,x+w*.42]){
        box(u,.12,z+d*.51,.28,.12,.06,0x8f7364);
        box(u,.129,z+d*.55,.11,.064,.04,iron);
      }
    }
    for(const x of [-2.72,2.65]){
      box(x,1.60,-3.58,.15,.17,.13,0xd08348);
      box(x,1.77,-3.59,.20,.08,.17,0x67534e);
    }
  }
  function conveyor(belt,t){
    const [x,z,w,d,h,direction]=belt;
    box(x,.644,z,w,.156,d+.021,0x575665);
    const spacing=.287,offset=(t*.82*direction%spacing+spacing)%spacing;
    for(let dx=offset;dx<w-.025;dx+=spacing){
      const u=x-w*.5+dx;
      top(u,h+.006,z-d*.5+.035,.032,d-.07,0x898595,.94);
      top(u+.010,h+.008,z-d*.41,.023,.16,0xaaa3a4,.85);
    }
    for(const side of [-1,1])box(x,.738,z+side*d*.48,w,.101,.069,0x77717c);
  }
  function action(state,t){
    for(const belt of belts)conveyor(belt,t);
    const timer=state.pressTimer,phase=pressPhase(timer);
    const danger=phase==='warning'||phase==='dropping';
    const height=pressHeight(timer);
    const lamp=danger?0xef9e4d:phase==='down'?0xdb6050:0x8daf8e;
    const pulse=danger?.72+.24*Math.sin(timer*35):.91;
    for(const x of [-.98,.98]){
      box(x,2.52,plateZ-.48,.150,.132,.118,0x45343c);
      box(x,2.54,plateZ-.411,.101,.088,.037,lamp,pulse);
    }
    if(danger){
      for(const side of [-1,1]){
        box(side*(plateW*.5-.07),.078,plateZ,.062,.015,plateD,lamp,pulse);
        for(let i=0;i<5;i++){
          const x=side*(.22+i*.17),z=plateZ+plateD*.43;
          triangle([x-.042,.080,z],[x+.074,.080,z],[x+.039,.080,z-.096],lamp,pulse,.72);
        }
      }
    }
    box(0,height+.24,plateZ-.21,.285,Math.max(.12,2.80-height-.24),.29,iron);
    box(0,height+.25,plateZ-.18,.351,.12,.35,0x8f8590);
    box(0,height,plateZ,plateW,.29,plateD,iron);
    box(0,height+.263,plateZ,plateW*.94,.046,plateD*.95,0x948c93);
    box(0,height+.040,plateZ+plateD*.50,plateW*.97,.052,.055,0x45424f);
    for(let i=0;i<7;i++){
      const x=-.91+i*.30;
      box(x,height-.037,plateZ+.64,.120,.076,.136,0x4c4652);
    }
    if(phase==='down'&&timer-pressTiming.impact<.16){
      const age=(timer-pressTiming.impact)/.16;
      for(let i=0;i<8;i++){
        const x=-.97+i*.277,z=plateZ+plateD*.5+age*.28;
        triangle([x-.062,.11+age*.19,z],[x+.069,.089,z],[x+.024,.067+age*.17,z+.07],
          0xb6a392,.84,1-age);
      }
    }
    drawSpiders(state.pressSpiders,state.playTime);
  }
  return {scenery,action};
}

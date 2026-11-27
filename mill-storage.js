'use strict';

const storageLayout={
  bounds:{left:-5.55,right:5.55,near:-3.68,far:4.77},
  west:[-5.52,2.87],
  stairs:{x:0,z:.55,w:2,d:1.80},
  sacks:[-3.67,-1.80,2.24,1.13,.85],
  shelf:[3.81,-2.98,2.50,.72,2.04],
  crates:[[-1.53,-2.79,.89],[.38,-2.75,.90],[-4.56,.15,.88],[-2.20,.63,.88],
    [2.22,.08,.87],[4.53,.66,.90],[-3.45,3.68,.88],[-1.30,3.31,.89],[1.83,3.63,.91],[4.14,3.45,.88]]
};
const storageHatchTime=.62;
const storageGem=5;

function shuffleStorageRewards(){
  const rewards=[storageGem,storageGem,'star',...Array(storageLayout.crates.length-3).fill(null)];
  for(let i=rewards.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [rewards[i],rewards[j]]=[rewards[j],rewards[i]];
  }
  return rewards;
}

function createMillStorageArt({block,top,oval,triangle,quad,crystal,crate,random}){
  const {stairs,sacks,shelf,crates,west}=storageLayout;
  const box=(x,y,z,w,h,d,color,shade=1)=>block(x-w/2,y,z-d/2,w,h,d,color,shade);
  const left=stairs.x-stairs.w/2,right=stairs.x+stairs.w/2;
  const back=stairs.z-stairs.d/2,lip=stairs.z+stairs.d/2;
  function scenery(){
    for(let row=0;row<19;row++){
      const z=-4.12+row*.493,end=z+.478;
      const boards=end<=back||z>=lip?[[-5.94,5.94,z,end]]:
        [[-5.94,left,z,end],[right,5.94,z,end],...(
          z<back?[[left,right,z,back]]:end>lip?[[left,right,lip,end]]:[])];
      for(const [start,stop,a,b] of boards){
        top(start,-.012,a,stop-start,b-a,0x7d644c,.72+random()*.30);
        for(let x=-5.90+row%3*.47;x<stop-.023;x+=2.17)
          if(x>=start)top(x,.001,a,.019,b-a,0x514640,.95);
      }
    }
    for(let row=0;row<6;row++)for(let i=0;i<18;i++){
      const x=-5.99+i*.665;
      block(x,row*.412,-4.23,.642,.393,.36,row%2?0x6a5a52:0x675b58,.81+random()*.28);
    }
    box(5.87,0,.30,.26,2.02,9.12,0x5d514a);
    for(const [a,b] of [[-4.26,west[1]-.76],[west[1]+.76,4.85]])
      box(-5.87,0,(a+b)/2,.26,2.02,b-a,0x5d514a);
    box(-5.76,.008,west[1],.38,.038,1.48,0x917e66);
    for(const z of [west[1]-.76,west[1]+.76])box(-5.79,.008,z,.27,1.96,.18,0x86715f);
    box(-5.79,1.86,west[1],.30,.24,1.73,0x937e67);
    for(const x of [-5.73,5.73])for(const z of [-3.69,-.88,1.41,4.50])
      box(x,.014,z,.31,2.13,.29,0x725947);
    box(0,.018,4.97,11.87,.27,.28,0x67584d);
    box(0,2.37,-3.93,11.84,.21,.37,0x624937);
    for(const [x,z] of [[-.91,-3.77],[-4.85,-2.76],[4.92,-1.84]]){
      box(x,1.65,z,.25,.073,.21,0x5b463b);
      box(x,1.72,z,.155,.22,.15,0xe8a660);
      box(x,1.94,z,.20,.082,.18,0x6b5340);
    }
    const [sx,sz]=sacks;
    box(sx,.006,sz,2.24,.14,1.13,0x635043);
    for(let n=0;n<3;n++){
      const x=sx+(n-1)*.62,z=sz+(n%2)*.08;
      const ring=(i,r,y)=>[x+Math.cos(i*Math.PI/4)*r,y,z+Math.sin(i*Math.PI/4)*r*.83];
      for(let i=0;i<8;i++){
        const a=ring(i,.25,.15),b=ring(i+1,.25,.15);
        const c=ring(i+1,.34,.39),d=ring(i,.34,.39);
        quad(a,b,c,d,0xae8c62,.69+(i%4)*.12);
        quad(d,c,ring(i+1,.16,.75+(n%2)*.08),ring(i,.16,.75+(n%2)*.08),0xb69770,.72+(i%4)*.11);
      }
      oval(x,.754+(n%2)*.08,z,.16,.14,0x645044,8);
    }
    const [rx,rz,rw,rd]=shelf;
    box(rx,.10,rz-.33,rw,1.81,.09,0x4d3d33);
    for(const sign of [-1,1])box(rx+sign*1.19,.012,rz,.12,2.05,rd,0x896b50);
    for(const y of [.16,.82,1.48,1.94])box(rx,y,rz,rw,.10,rd+.04,0x977556);
    for(const [u,y,color] of [[-.74,.26,0x817167],[-.33,.26,0xa27d58],[.56,.92,0x667a73],[-.60,1.58,0x80776a],[.04,1.58,0xa77955]]){
      box(rx+u,y,rz+.11,.30,.35,.31,color);
      box(rx+u,y+.32,rz+.11,.34,.075,.33,0x6d5445);
    }
    // The opening is baked below the floor so the stair treads can recede into it.
    top(left,-.78,back,stairs.w,stairs.d,0x1c1b23);
    box(left-.042,-.74,stairs.z,.084,.70,stairs.d,0x514749);
    box(right+.042,-.74,stairs.z,.084,.70,stairs.d,0x514749);
    box(0,-.74,back,stairs.w,.70,.068,0x443a41);
    for(let i=0;i<5;i++){
      const z=lip-.19-i*.29,y=-.076-i*.079;
      box(0,y-.084,z,1.81,.084,.297,0x838088,1-i*.104);
      top(-.89,y+.001,z+.084,1.78,.044,0xb9a58f,1-i*.12);
    }
  }

  function hatch(age){
    const time=Math.max(0,Math.min(1,age/storageHatchTime));
    const slide=.92*time*time*(3-2*time);
    if(time<1)for(const side of [-1,1]){
      const inner=side<0?left:slide,outer=side<0?-slide:right;
      block(inner,-.055,back,outer-inner,.061,stairs.d,0x765944,.97);
      for(let z=-4.12;z<lip;z+=.493){
        if(z>back)top(inner,.007,z,outer-inner,.021,0x514640);
      }
    }
    if(time===0)return;
    const wood=0x8d7055;
    for(const x of [left-.050,right+.050])box(x,.001,stairs.z,.10,.056,stairs.d+.10,wood);
    box(0,.002,back-.052,stairs.w+.2,.070,.111,wood);
    box(0,.002,lip+.042,stairs.w+.2,.062,.085,wood);
    if(time>0&&time<1)for(let i=0;i<9;i++){
      const x=(i-4)*.21,z=back+.19+(i%3)*.53,y=.04+time*(.22+(i%3)*.19);
      triangle([x-.048,y,z],[x+.044,y,z],[x,y+.093,z],0xc4ab87,.85,1-time);
    }
  }
  function lifeStar(x,y,z,t){
    const turn=t*2.0,cos=Math.cos(turn),sin=Math.sin(turn);
    const point=(i,depth)=>{
      const a=i*Math.PI/6,r=i%2?.152:.281;
      const u=Math.sin(a)*r,v=Math.cos(a)*r;
      return [x+u*cos+depth*sin,y+v,z-u*sin+depth*cos];
    };
    for(let i=0;i<12;i++){
      triangle([x+.056*sin,y,z+.056*cos],point(i,.018),point(i+1,.018),i%2?0xe4a450:0xffdf92);
      triangle([x-.056*sin,y,z-.056*cos],point(i+1,-.018),point(i,-.018),i%2?0xe6af63:0xf5cc7c);
      quad(point(i,.018),point(i,-.018),point(i+1,-.018),point(i+1,.018),0xb17649);
    }
  }
  function action(state,t){
    const age=state.storageStairsAt===null?0:state.playTime-state.storageStairsAt;
    hatch(age);
    for(const [i,[x,z,size]] of crates.entries()){
      const broken=state.storageCrates[i];
      if(broken===null)crate(x,.02,z,size);
      else drawMillCrateDebris(block,x,z,state.playTime-broken);
    }
    for(const {x,z,reward} of state.storageDrops){
      oval(x,.012,z,.22,.15,0x4c3e37,8);
      const y=.18+Math.sin(t*4.8)*.047;
      if(reward==='star')lifeStar(x,y+.21,z,t);
      else crystal(x,y,z,.15,.31,0x68d3ae,t*1.7);
    }
  }
  return {scenery,action};
}

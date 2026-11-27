'use strict';

const yardLayout = {
  bounds: {left:-5.68,right:5.68,near:-5.06,far:6.66},
  switch: [1.71,.49],
  gateWidth: 1.96,
  gates: [-.88,4.53],
  brokenLeft: 3.52,
  brokenRight: 5.36,
  railHeight: .48,
  fences: [
    [-5.87,-.98,-.88,1.62],[.98,3.52,-.88,1.62],
    [3.52,5.36,-.88,.48],[5.36,5.90,-.88,1.62],
    [-5.87,-.98,4.53,1.62],[.98,5.90,4.53,1.62]
  ],
  wolves: [
    {x:-2.63,z:1.12,angle:.53},{x:2.66,z:2.36,angle:-1.03},
    {x:-1.72,z:2.74,angle:2.61}
  ]
};

function drawFallenWolf(point,{fur,ruff,arms,legs,turn,headPoint=point},{quad,triangle}){
  // Beveled mesh sections keep the muzzle and bent joints readable in silhouette.
  function tapered(start,end,startSize,endSize,color,transform=point) {
    const du=end[0]-start[0],dv=end[2]-start[2],length=Math.hypot(du,dv);
    const su=-dv/length,sv=du/length;
    const profile=[[-.68,1],[.68,1],[1,.30],[.62,-1],[-.62,-1],[-1,.30]];
    const ring=([u,y,v],[w,h])=>profile.map(([side,up])=>transform([u+side*w*su,
      Math.max(.025,y+up*h),v+side*w*sv]));
    const a=ring(start,startSize),b=ring(end,endSize);
    const shades=[1.13,1,.76,.56,.67,.91];
    for(let i=0;i<profile.length;i++){
      const next=(i+1)%profile.length;
      quad(a[i],a[next],b[next],b[i],color,shades[i]);
      triangle(b[i],b[next],transform(end),color,shades[i]*.91);
    }
  }

  tapered([-.61,.135,-.04],[-.22,.172,.01],[.125,.10],[.225,.14],fur);
  tapered([-.22,.172,.01],[.26,.202,0],[.225,.14],[.222,.155],fur);
  tapered([.095,.229,.01],[.40,.168,turn*.53],[.226,.145],[.15,.119],ruff);
  for(const side of [-1,1]){
    const shoulder=point([.19,.250,side*.213]);
    triangle(shoulder,point([.30,.31,side*.147]),point([.088,.105,side*.296]),ruff,.89);
    triangle(shoulder,point([.167,.104,side*.272]),point([.34,.197,side*.215]),fur,.89);
  }

  function bentLimb(origin,[u,v,footU,footV],isArm) {
    const bend=[u,isArm?.09:.105,v];
    const paw=[footU,.060,footV];
    tapered(origin,bend,isArm?[.092,.081]:[.108,.095],[.069,.064],fur);
    tapered(bend,paw,[.072,.060],[.052,.046],isArm?ruff:fur);
    const dx=paw[0]-u,dz=paw[2]-v,n=Math.hypot(dx,dz);
    const toe=[footU+dx/n*.114,.048,footV+dz/n*.114];
    tapered(paw,toe,[.064,.041],[.059,.032],0x4a4650);
    if(!isArm)return;
    for(const digit of [-1,0,1]){
      const spread=digit*.030;
      const tu=toe[0]-dz/n*spread,tv=toe[2]+dx/n*spread;
      triangle(point([tu-dz/n*.012,.066,tv+dx/n*.012]),
        point([tu+dz/n*.012,.065,tv-dx/n*.012]),
        point([tu+dx/n*.051,.038,tv+dz/n*.051]),0xc1b09b,.97);
    }
  }
  for(const [i,side] of [-1,1].entries()){
    bentLimb([.19,.16,side*.17],arms[i],true);
    bentLimb([-.42,.138,side*.12],legs[i],false);
  }

  const skullV=turn*.53;
  tapered([.31,.174,skullV],[.57,.166,turn],[.13,.119],[.133,.108],ruff,headPoint);
  tapered([.53,.119,turn],[.82,.085,turn+.031],[.119,.070],[.062,.050],0xa19a99,headPoint);
  tapered([.55,.060,turn],[.782,.056,turn+.033],[.098,.028],[.052,.019],0x55505a,headPoint);
  tapered([.78,.092,turn+.032],[.85,.085,turn+.038],[.064,.048],[.049,.033],0x35313a,headPoint);
  for(const side of [-1,1]){
    const cheek=headPoint([.52,.183,turn+side*.135]);
    const earRoot=headPoint([.36,.251,skullV+side*.113]);
    const earTip=headPoint([.343,.444,skullV+side*.180]);
    const earFront=headPoint([.475,.237,skullV+side*.145]);
    triangle(earRoot,earFront,earTip,ruff,1.13);
    triangle(earRoot,earTip,headPoint([.304,.206,skullV+side*.147]),fur,.73);
    triangle(headPoint([.375,.269,skullV+side*.131]),headPoint([.451,.251,skullV+side*.148]),
      headPoint([.355,.400,skullV+side*.174]),0x694d55);
    triangle(cheek,headPoint([.464,.121,turn+side*.164]),headPoint([.398,.149,turn+side*.213]),fur,.90);
    quad(headPoint([.522,.202,turn+side*.128]),headPoint([.607,.180,turn+side*.118]),
      headPoint([.600,.163,turn+side*.119]),headPoint([.515,.186,turn+side*.133]),0x352e35);
    triangle(headPoint([.657,.103,turn+.014+side*.090]),headPoint([.702,.098,turn+.023+side*.081]),
      headPoint([.681,.052,turn+.023+side*.082]),0xcfc1ac);
  }
}

function createYardArt({block,top,oval,triangle,quad,crystal,random}) {
  const ground=[0x38463f,0x394841,0x37453d,0x414d43];
  const path=[0x515355,0x494e50,0x555758,0x464a4d];
  const puddles=[[-1.80,-3.70,.62,.42],[2.35,-2.76,.52,.33],[-3.61,3.03,.55,.40],
    [1.61,5.59,.56,.29],[.06,2.46,.55,.30],[-.42,-1.65,.45,.25]];

  function pathCenter(z) { return .20*Math.sin(z*.9)+.13*Math.sin(z*1.9); }

  function stones(x,z,size,color) {
    const rim=[[-.52,-.10],[-.23,-.46],[.30,-.39],[.55,-.03],[.18,.44],[-.37,.35]];
    const edge=rim.map(([dx,dz])=>[x+dx*size,.013,z+dz*size]);
    const middle=[x-.11*size,.40*size,z-.085*size];
    for(let i=0;i<edge.length;i++)triangle(edge[i],edge[(i+1)%edge.length],middle,color,.69+i*.075);
  }

  function facade() {
    block(-4.47,0,-6.28,8.94,2.55,.74,0x52585e);
    for(let row=0;row<6;row++){
      const y=row*.40+.06;
      for(let i=0;i<13;i++){
        const x=-4.43+i*.69+(row%2)*.23;
        const w=Math.min(.659,4.43-x);
        if(w<=.01)continue;
        block(x,y,-5.534,w,.363,.044,0x6a6c70,.70+random()*.33);
      }
    }
    block(-4.60,2.33,-5.66,9.20,.22,.27,0x463b38);
    const roof=[[-4.69,2.52,-5.38],[4.69,2.52,-5.38],[3.72,3.95,-6.42],[-3.72,3.95,-6.42]];
    quad(...roof,0x343741);
    for(let row=0;row<6;row++){
      const z=-5.34-row*.165,y=2.54+row*.226;
      const w=9.38-row*.308;
      quad([-w/2,y,z],[w/2,y,z],[w/2-.14,y+.12,z-.092],[-w/2+.14,y+.12,z-.092],0x535564,.76+random()*.12);
    }
    block(2.94,3.06,-6.25,.71,1.34,.57,0x626168);
    block(2.87,4.35,-6.33,.85,.16,.72,0x777379);
    for(const x of [-2.71,2.71]){
      block(x-.58,.77,-5.47,1.16,1.23,.12,0x37363b);
      block(x-.45,.87,-5.337,.90,1.02,.012,0xb4784e);
      block(x-.405,.89,-5.321,.366,.96,.014,0xd69d68);
      block(x+.043,.89,-5.319,.365,.96,.015,0xbb825a);
      block(x-.05,.87,-5.30,.097,1.02,.02,0x4a3f40);
      block(x-.45,1.32,-5.30,.90,.068,.021,0x4a3f40);
      block(x-.61,.74,-5.51,1.22,.12,.32,0x87858b);
    }
    block(-.71,.08,-5.50,1.42,1.78,.13,0x25252b);
    for(let i=0;i<6;i++)block(-.61+i*.205,.158,-5.355,.183,1.53,.02,0x5c4642,.85+random()*.2);
    for(const x of [-.75,.60])block(x,.11,-5.43,.15,1.70,.15,0x66514a);
    block(-.76,1.71,-5.43,1.51,.14,.15,0x776254);
    block(.32,.83,-5.31,.096,.103,.034,0xb38c58);
    block(-.86,.017,-5.42,1.72,.09,.57,0x777276);
    for(const side of [-1,1]){
      block(side*.95-.10,1.16,-5.39,.20,.32,.18,0x4d4640);
      block(side*.95-.064,1.21,-5.197,.128,.215,.027,0xffbc70);
    }
  }

  function fencePost(x,z,h) {
    block(x-.075,0,z-.094,.15,h,.188,0x68584c);
    block(x-.076,h-.063,z-.096,.152,.06,.191,0x8b7760);
    block(x-.026,h*.70,z+.098,.05,.062,.006,0xaaa091);
  }

  function snappedRail(left,right,z) {
    const a=left+.52,b=right-.55,y=1.05;
    block(left,y,z-.075,a-left,.14,.15,0x79614e);
    block(b,y,z-.075,right-b,.14,.15,0x79614e);
    for(const [start,end] of [[a,a+.26],[b,b-.23]]){
      triangle([start,y,z+.078],[start,y+.142,z+.078],[end,y+.107,z+.078],0x91775e);
      triangle([start,y+.142,z+.078],[start,y+.142,z-.078],[end,y+.107,z+.078],0x957b61);
    }
  }

  function fence([left,right,z,height]) {
    const width=right-left;
    const low=height===yardLayout.railHeight;
    block(left,.31,z-.086,width,.17,.172,0x756351);
    if(low){
      snappedRail(left,right,z);
      return;
    }
    block(left,1.045,z-.085,width,.15,.17,0x796956);
    for(let i=0;i<Math.ceil(width/.87);i++){
      const x=left+(i+.5)*width/Math.ceil(width/.87);
      fencePost(x,z,1.43+(i%3)*.07);
    }
    fencePost(left,z,1.61);
    fencePost(right,z,1.61);
  }

  const wolfPoses=[
    {fur:0x777781,ruff:0x92929b,turn:.10,
      arms:[[.29,-.43,.62,-.61],[.03,.50,.34,.58]],
      legs:[[-.48,-.32,-.86,-.39],[-.53,.25,-.73,.49]]},
    {fur:0x7e756c,ruff:0xa09586,turn:-.14,
      arms:[[.48,-.26,.73,-.46],[.12,.46,-.10,.63]],
      legs:[[-.61,-.14,-.84,-.37],[-.46,.35,-.78,.18]]},
    {fur:0x68707e,ruff:0x878c9a,turn:.24,
      arms:[[.06,-.47,.39,-.57],[.46,.31,.62,.50]],
      legs:[[-.52,-.26,-.91,-.36],[-.63,.17,-.85,.34]]}
  ];

  function fallenWolf({x,z,angle},index) {
    oval(x,.024,z,.79,.48,0x30343a,11);
    const cos=Math.cos(angle),sin=Math.sin(angle);
    const point=([u,y,v])=>[x+u*cos+v*sin,y,z-u*sin+v*cos];

    drawFallenWolf(point,wolfPoses[index],{quad,triangle});
  }

  function scenery() {
    top(-6.26,-.014,-6.5,12.52,13.59,0x353e3c);
    for(let row=0;row<28;row++){
      const z=-6.43+row*.48;
      for(let column=0;column<24;column++){
        const x=-6.14+column*.51;
        const nearPath=Math.abs(x+.25-pathCenter(z))<1.19+random()*.35;
        const palette=nearPath?path:ground;
        const shade=.82+random()*.26;
        const p=[x,-.008,z],q=[x+.51,-.008,z],r=[x+.51,-.008,z+.48],s=[x,-.008,z+.48];
        quad(p,q,r,s,palette[Math.floor(random()*palette.length)],shade);
        if(!nearPath&&random()<.60){
          const tx=x+.10+random()*.30,tz=z+.09+random()*.31;
          triangle([tx-.035,.003,tz],[tx+.043,.003,tz+.016],[tx+.025,.11+random()*.14,tz],0x626b59,.74+random()*.29);
        }
      }
    }
    for(const [x,z,rx,rz] of puddles){
      oval(x,.007,z,rx,rz,0x464f59,13);
      oval(x-.045,.009,z-.053,rx*.71,rz*.68,0x535e69,13);
    }
    const bloodX=z=>pathCenter(z)+.26*Math.sin(z*1.2)-.10;
    for(let i=0;i<68;i++){
      const z=-4.98+i*.177,x=bloodX(z)+(random()-.5)*.31,w=.074+random()*.21;
      if(i%8===0)oval(x,.017,z,w*1.29,.13,0x442b31,7);
      oval(x,.019,z,w,.045+random()*.124,i%3===0?0x7c363d:0x682d35,6);
      if(i%3===0)oval(x+.23,.019,z+.15,.045,.062,0x633039,6);
    }
    for(const side of [-1,1]){
      for(let i=0;i<11;i++)stones(side*(5.60+random()*.40),-4.33+i*1.02,.48+random()*.38,0x6f7670);
      for(const z of [-3.93,2.21,5.63]){
        const x=side*5.93;
        block(x-.105,0,z-.10,.21,1.43,.18,0x4e4846,1,side*.13);
        for(let layer=0;layer<3;layer++){
          const y=.70+layer*.45,extent=.67-layer*.133;
          for(let i=0;i<6;i++){
            const a=i*Math.PI/3,b=(i+1)*Math.PI/3;
            triangle([x+extent*Math.sin(a),y,z+extent*Math.cos(a)],
              [x+extent*Math.sin(b),y,z+extent*Math.cos(b)],[x+side*.045,y+.85,z],
              0x384e49,.71+i*.061);
          }
        }
      }
    }
    facade();
    for(const rail of yardLayout.fences)fence(rail);
    yardLayout.wolves.forEach(fallenWolf);
    for(let i=0;i<4;i++){
      block(3.31+i*.20,.01,-3.08,.18,.24,.81,0x69564a,.95,i*.02);
      block(3.41+i*.19,.219,-2.98,.16,.16,.60,0x816859,.87,i*.02);
    }
  }

  function gate(z,opening) {
    const half=yardLayout.gateWidth/2;
    const angle=opening*Math.PI/2;
    for(const side of [-1,1]){
      function timber(u,y,w,h,d,color,shade=1){
        const x=side*(half-u*Math.cos(angle));
        const depth=z-u*Math.sin(angle);
        block(x-w/2,y,depth-d/2,w,h,d,color,shade,-side*angle);
      }
      for(const y of [.27,1.06])timber(half/2,y,half,.105,.151,0x6b6259);
      for(let i=0;i<4;i++)timber(.11+i*.254,.073,.085,1.29,.141,0x898078,.83+i%2*.10);
      timber(half-.10,.49,.12,.181,.187,0x9d8264);
    }
  }
  function weather(t) {
    for(let i=0;i<126;i++){
      const x=-6.08+(i*193%1207)/100,z=-5.38+(i*127%1213)/100;
      const cycle=(i*.317+t*(1.05+i%5*.091))%1;
      const y=.08+(1-cycle)*3.10;
      triangle([x,y,z],[x+.013,y,z],[x+.101,y+.24,z-.074],0x91a9ba,.78+i%4*.09);
    }
    for(const [i,[x,z,rx,rz]] of puddles.entries()){
      const phase=(t*1.16+i*.46)%1;
      const r=(.11+phase*.60)*Math.min(rx,rz);
      const shade=.92-phase*.42;
      for(let j=0;j<10;j++){
        const a=j*Math.PI/5,b=(j+1)*Math.PI/5;
        const ring=(theta,ext)=>[x+Math.cos(theta)*ext,.013,z+Math.sin(theta)*ext];
        quad(ring(a,r),ring(b,r),ring(b,r+.016),ring(a,r+.016),0x80909e,shade);
      }
    }
  }

  function action(state,t) {
    const lift=state.gateOpen?Math.min(1,Math.max(0,(state.playTime-state.gateOpenedAt)/.55)):0;
    for(const z of yardLayout.gates)gate(z,lift);
    const [x,z]=yardLayout.switch;
    block(x-.25,.01,z-.21,.50,.16,.42,0x68656b);
    block(x-.14,.16,z-.11,.28,.27,.22,0x5c5757);
    const angle=state.gateOpen?.16:-.19;
    quad([x-.05,.30,z+.05],[x+.05,.30,z+.05],[x+angle+.065,.72,z+.05],[x+angle-.065,.72,z+.05],0x99928c);
    block(x+angle-.098,.665,z-.058,.196,.128,.173,state.gateOpen?0x688c76:0xa46046);
    if(!state.yardGemsFound && Math.sin(t*5)>.1){
      const wolf=yardLayout.wolves[0];
      crystal(wolf.x+.27,.24,wolf.z+.13,.066,.20,0xe3dbc1,t*2.3);
    }
    weather(t);
  }
  return {scenery,action};
}

'use strict';

const millLayout={
  bounds:{left:-5.70,right:5.70,near:-5.43,far:5.80},
  shopBounds:{left:-5.65,right:5.65,near:-3.89,far:4.79},
  door:[3.55,-1.50],rightExit:2.43,leftGate:1.36,serviceGate:[3.42,4.85],
  hiddenSword:[4.94,-5.19],
  flowerVillager:[-2.53,3.59],
  building:[3.55,-3.23,3.72,2.67,2.70],
  counter:[[-.28,-1.16,5.74,.60,.99],[2.29,-.42,.60,1.04,.99]],
  grass:Array.from({length:20},(_,i)=>({x:-4.81+i%5*.72,z:-3.72+Math.floor(i/5)*.76,
    gem:[1,4,8,12,15,18].includes(i)}))
};
const millStock=[
  {id:'potion',name:'Potion',price:3,detail:'Restores up to 10 HP.'},
  {id:'bow',name:'Grass Bow',price:10,detail:'STR +1. Fires arrows at range.'},
  {id:'shield',name:'Grass Shield',price:10,detail:'DEF +1 when equipped.'}
];

const millResale=[
  ...millStock,
  {id:'dagger',name:'Dagger',price:5,detail:'STR +1.'},
  {id:'armor',name:'Straw Armor',price:8,detail:'DEF +1 when equipped.'},
  strawHelmetItem,
  {id:'sword',name:'Straw Sword',price:15,detail:'STR +2. A longer backhand reach.'},
  {id:'plank',name:'Wooden Plank',price:3,detail:'A sturdy board.'},
  {id:'note',name:'Emperor’s Note',price:3,detail:'A scrap of the Emperor’s orders.'}
];
const resalePrice=price=>Math.floor(price/2);

const strawSwordTip=.739;
const strawSwordActiveStart=.091,strawSwordActiveEnd=.174;

function strawSword(point,quad,triangle){
  const gold=0xd3a458,dark=0xa27642,edge=0xf0c979;
  quad(point(-.115,-.036),point(-.115,.039),point(.055,.039),point(.055,-.036),0x594138);
  quad(point(.031,-.106),point(.033,.100),point(.091,.093),point(.090,-.097),0x829077);
  const base=point(.083,0,.029),ridge=point(.477,0,.039),tip=point(strawSwordTip,.012,.009);
  quad(point(.088,-.061),point(.449,-.089),tip,ridge,dark);
  triangle(point(.088,-.061),ridge,base,gold);
  quad(base,ridge,tip,point(.478,.075),gold);
  triangle(base,point(.478,.075),point(.107,.053),edge);
  quad(point(.144,-.046,.052),point(.186,-.057,.052),point(.230,.055,.053),point(.186,.048,.053),0xc2a172);
  quad(point(.229,-.058,.052),point(.266,-.071,.052),point(.314,.068,.053),point(.269,.062,.053),0xe1b565);
  triangle(point(.52,.059,.035),tip,point(.616,.022,.043),edge);
}

function grassShield(point,quad,triangle){
  const a=point(-.14,.22,0),b=point(.14,.22,0),c=point(.17,.09,.02);
  const d=point(.10,-.13,0),e=point(0,-.22,0),f=point(-.10,-.13,0),g=point(-.17,.09,.02);
  const hub=point(0,.045,.055);
  const edge=[a,b,c,d,e,f,g];
  for(let i=0;i<edge.length;i++)triangle(edge[i],edge[(i+1)%edge.length],hub,0x65876b,.83+i*.043);
  quad(point(-.124,.15,.024),point(.124,.15,.024),point(.120,.105,.032),point(-.120,.105,.032),0xc1a67a);
  triangle(point(-.036,.069,.060),point(.039,.069,.060),point(0,-.026,.060),0xd0b889);
}

const travelerWidth=.84;
const bowReleaseTime=.192,bowShotDuration=.352,bowArrowLength=.68;
// Time, bow hand, draw hand, string depth, body turn, then head shift/yaw/pitch/roll.
const bowFrames=[
  [0,              [.292,.703,.165],[-.28,.60,.03],-.074,0,[0,0,0,0,0,0]],
  [.080,           [.145,1.024,.412],[.145,1.084,.240],-.172,.24,[.027,.002,-.020,.27,.043,-.08]],
  [.164,           [.103,1.092,.558],[.103,1.152,.103],-.455,1,[.046,-.016,.012,.075,.17,-.22]],
  [bowReleaseTime, [.103,1.092,.558],[.103,1.152,.103],-.455,1,[.046,-.016,.012,.075,.17,-.22]],
  [.226,           [.104,1.097,.553],[.005,1.157,-.088],-.074,.60,[.045,-.015,.010,.082,.155,-.20]],
  [.278,           [.176,.944,.398],[-.143,.940,-.051],-.074,.15,[.018,-.003,-.013,.06,.032,-.065]],
  [bowShotDuration,[.292,.703,.165],[-.28,.60,.03],-.074,0,[0,0,0,0,0,0]]
];
function bowShotPose(elapsed){
  const index=bowFrames.findIndex(([time])=>elapsed<=time);
  const next=index<0?bowFrames.length-1:Math.max(1,index);
  const [start,grip,draw,nock,turn,head]=bowFrames[next-1], [end,toGrip,toDraw,toNock,toTurn,toHead]=bowFrames[next];
  const t=Math.max(0,Math.min(1,(elapsed-start)/(end-start)));
  const ease=t*t*(3-2*t);
  const mix=(a,b)=>a+(b-a)*ease;
  const sinceRelease=elapsed-bowReleaseTime;
  const string=sinceRelease<=0?mix(nock,toNock):
    -.074-.381*Math.exp(-sinceRelease*92)*Math.cos(sinceRelease*194);
  return {grip:grip.map((v,i)=>mix(v,toGrip[i])),draw:draw.map((v,i)=>mix(v,toDraw[i])),
    nock:string,turn:mix(turn,toTurn),head:head.map((v,i)=>mix(v,toHead[i]))};
}
function bowArrowTip({grip,nock}){
  return [grip[0],grip[1]+.060,grip[2]+nock+bowArrowLength];
}

function grassBow(point,quad,nock=-.074){
  const shape=[[-.055,.32],[.077,.208],[.130,0],[.077,-.208],[-.055,-.32]];
  for(let i=1;i<shape.length;i++){
    const [x,y]=shape[i-1], [u,v]=shape[i];
    quad(point(x-.022,y,.006),point(x+.022,y,.006),point(u+.022,v,.006),point(u-.022,v,.006),0xb8905d);
    quad(point(x,y,-.019),point(x,y,.015),point(u,v,.015),point(u,v,-.019),0xa6835a);
  }
  for(const end of [-.32,.32]){
    quad(point(-.062,end,0),point(-.049,end,0),point(nock+.007,.06,0),point(nock-.007,.06,0),0xd6e1bf);
    quad(point(-.055,end,-.007),point(-.055,end,.007),point(nock,.06,.007),point(nock,.06,-.007),0xd6e1bf);
  }
}

function arrowModel(tail,tip,dx,dz,quad,triangle){
  const [tx,ty,tz]=tail,[x,y,z]=tip;
  const neck=[x-dx*.115,y+(ty-y)*.15,z-dz*.115];
  const across=([a,b,c],w)=>[a-dz*w,b,c+dx*w];
  quad(across(tail,.013),across(tail,-.013),across(neck,-.012),across(neck,.012),0xc7a578);
  quad([tx,ty-.010,tz],[tx,ty+.012,tz],[neck[0],neck[1]+.012,neck[2]],
    [neck[0],neck[1]-.010,neck[2]],0xc7a578);
  triangle(across(neck,-.053),across(neck,.053),tip,0xc9d5c9);
  triangle([neck[0],neck[1]-.037,neck[2]],[neck[0],neck[1]+.041,neck[2]],tip,0xaab9b8);
  triangle([tx,ty+.065,tz],[tx,ty,tz],[tx+dx*.103,ty,tz+dz*.103],0x9fba98);
}

function createMillArt({block,top,oval,triangle,quad,crystal,random}){
  function paving(x,z,w,d,y,colors){
    for(let row=0;row<Math.ceil(d/.48);row++)for(let col=0;col<Math.ceil(w/.57);col++){
      const px=x+col*.57,pz=z+row*.48;
      top(px,y,pz,Math.min(.57,w-col*.57),Math.min(.48,d-row*.48),
        colors[Math.floor(random()*colors.length)],.86+random()*.21);
    }
  }

  function rock(x,z,r){
    const point=i=>[x+Math.cos(i*Math.PI/3)*r,.012,z+Math.sin(i*Math.PI/3)*r*.68];
    for(let i=0;i<6;i++)triangle(point(i),point(i+1),[x-.13*r,r*.56,z],0x7e8280,.72+i*.071);
  }

  function gate(x,z,w,turn=0){
    const c=Math.cos(turn),s=Math.sin(turn);
    function timber(u,y,width,h,depth,color){
      const px=x+u*c,pz=z-u*s;
      block(px-width/2,y,pz-depth/2,width,h,depth,color,1,turn);
    }
    for(const side of [-1,1])timber(side*w/2,.01,.18,1.36,.22,0x756555);
    for(const y of [.29,.91])timber(0,y,w,.12,.15,0x6c5e51);
    for(let u=-w/2+.23;u<w/2;u+=.28)timber(u,.045,.09,1.10,.12,0x877563);
  }

  function shopFacade(){
    const [x,z,w,d]=millLayout.building;
    const front=z+d/2,left=x-w/2;
    block(left,0,z-d/2,w,1.77,d,0x62544d);
    for(let i=0;i<10;i++){
      const u=left+.04+i*.37;
      block(u,.024,front-.014,.354,1.71,.07,0x897260,.80+random()*.26);
    }
    const roofLeft=left-.17,roofRight=left+w+.17;
    for(let i=0;i<8;i++){
      const a=i/8,b=(i+1)/8;
      quad([roofLeft,1.77+a*.99,front+.18-a*1.46],[roofRight,1.77+a*.99,front+.18-a*1.46],
        [roofRight,1.77+b*.99,front+.18-b*1.46],[roofLeft,1.77+b*.99,front+.18-b*1.46],
        i%2?0x424751:0x494d58,.92+random()*.15);
    }
    quad([roofLeft,1.77,front+.18],[roofLeft,2.76,front-1.28],
      [roofLeft,1.77,z-d/2-.15],[roofLeft,1.77,z-d/2-.14],0x55545c);
    block(left+.28,2.15,z-.71,.43,.85,.45,0x777173);
    block(left+.24,2.97,z-.75,.51,.105,.53,0x979190);
    block(x-.53,.026,front+.07,1.06,.10,.47,0x827a75);
    block(x-.47,.123,front+.058,.94,1.41,.08,0x383239);
    for(let i=0;i<5;i++)block(x-.388+i*.153,.138,front+.144,.143,1.35,.025,0x72564b,.87+i%2*.12);
    block(x+.25,.79,front+.171,.08,.08,.03,0xc0a270);
    for(const side of [-1,1]){
      const u=x+side*1.21;
      block(u-.31,.67,front+.075,.62,.67,.06,0x42383b);
      block(u-.25,.743,front+.137,.50,.525,.027,0xc49a69);
      block(u-.038,.74,front+.17,.076,.529,.024,0x59484a);
      block(u-.25,.99,front+.17,.50,.058,.024,0x59484a);
      block(u-.37,.66,front+.092,.74,.098,.26,0x8f8179);
    }
    block(x-.76,1.17,front+.095,.19,.33,.17,0x40333b);
    block(x-.722,1.209,front+.272,.115,.225,.02,0xf2b065);
  }

  const puddles=[[-.73,-.87,.57,.24],[2.34,2.40,.70,.35],[-4.42,3.91,.55,.25],
    [4.88,.83,.56,.32],[-1.61,-4.65,.55,.29]];
  function rainRipples(time){
    for(const [i,[x,z,rx,rz]] of puddles.entries()){
      const age=(time*(1.4+i*.062)+i*.27)%1;
      if(age>.80)continue;
      const extent=.12+age*.70;
      const ring=(angle,inset)=>[x+Math.cos(angle)*rx*(extent-inset),.017,
        z+Math.sin(angle)*rz*(extent-inset)];
      for(let j=0;j<12;j++){
        const a=j*Math.PI/6,b=(j+1)*Math.PI/6;
        quad(ring(a,0),ring(b,0),ring(b,.062),ring(a,.062),0x91aeb7,1,.85*(1-age));
      }
    }
  }

  function road(){
    paving(-6.19,-5.78,12.38,11.80,-.014,[0x3d4e45,0x48544a,0x3d5147,0x44544a]);
    paving(-.76,-5.78,1.55,8.55,-.008,[0x655d59,0x6a6461,0x59565a]);
    paving(-6.19,1.70,12.38,1.43,-.006,[0x656063,0x706763,0x605b60]);
    paving(2.99,-1.85,1.14,3.57,-.005,[0x68615d,0x665e5d,0x5e5a59]);
    for(const [x,z,rx,rz] of puddles){
      oval(x,.007,z,rx,rz,0x4f6574,11);
      oval(x-.055,.011,z-.065,rx*.70,rz*.62,0x607b86,9);
    }
    for(const side of [-1,1])for(const z of [-4.84,-2.60,-.35,4.25,5.55]){
      const x=side*(5.55+random()*.36);
      rock(x,z,.43+random()*.28);
      if(side===1&&z<.2)continue;
      block(x-.085,.02,z-.09,.17,1.18,.18,0x51433e);
      for(let layer=0;layer<3;layer++){
        const y=.53+layer*.42,r=.64-layer*.123;
        for(let i=0;i<6;i++){
          const a=i*Math.PI/3,b=(i+1)*Math.PI/3;
          triangle([x+Math.sin(a)*r,y,z+Math.cos(a)*r],[x+Math.sin(b)*r,y,z+Math.cos(b)*r],
            [x+side*.04,y+.76,z],0x465d53,.74+i*.065);
        }
      }
    }
    shopFacade();
    gate(-5.77,millLayout.leftGate,1.34,Math.PI/2);
    gate(...millLayout.serviceGate,1.96);
    for(const [x,z] of [[-4.9,.58],[-3.75,.79],[3.97,3.45],[5.19,-.28]])rock(x,z,.23);
    for(const z of [1.39,3.44]){
      block(5.47,.013,z,.15,1.10,.15,0x756c61);
      block(5.43,.984,z-.035,.23,.102,.23,0x9a8d7c);
    }
  }

  function hangWerewolf(){
    const x=1.13,y=1.69,z=-3.80;
    const legs=[[-.65,-.185,-.85,-.146],[-.62,.212,-.91,.165]];
    // Turn the town model upright along its long axis, head down and chest facing out.
    const point=([length,height,side])=>[x+side*1.13,y-length,z+height*.88];
    const headPoint=([length,height,side])=>{
      const forward=length-.31;
      return point([.31+forward*.87-side*.25,height+forward*.42,side*.96+forward*.50]);
    };
    block(x-.42,2.76,-3.92,.84,.104,.24,0x846c58);
    drawFallenWolf(point,{fur:0x777781,ruff:0x92929b,turn:-.026,
      arms:[[.41,-.311,.71,-.365],[.48,.295,.83,.319]],legs,headPoint},{quad,triangle});
    for(const side of [-1,1]){
      triangle(headPoint([.383,.287,side*.105]),headPoint([.445,.276,side*.141]),
        headPoint([.323,.346,side*.215]),0x747483);
      triangle(headPoint([.351,.320,side*.177]),headPoint([.417,.287,side*.139]),
        headPoint([.339,.339,side*.196]),0x765965);
      quad(headPoint([.515,.267,side*.076]),headPoint([.527,.239,side*.134]),
        headPoint([.564,.230,side*.127]),headPoint([.552,.264,side*.073]),0x534952);
    }
    quad(headPoint([.798,.140,-.071]),headPoint([.800,.136,.028]),
      headPoint([.852,.113,.014]),headPoint([.853,.119,-.061]),0x3e3742);
    for(const [i,[,,ankle,side]] of legs.entries()){
      const [a,b,c]=point([ankle,.080,side]);
      block(a-.020,b+.011,c-.042,.039,2.76-b,.04,0xa58a6c);
      for(let wrap=0;wrap<3;wrap++){
        const h=b+wrap*.022-.024;
        quad([a-.055,h,c-.035],[a+.056,h+.007,c-.035],
          [a+.056,h+.025,c-.035],[a-.055,h+.018,c-.035],0xb29675,.96);
        quad([a-.055,h,c+.049],[a+.056,h+.007,c+.049],
          [a+.056,h+.025,c+.049],[a-.055,h+.018,c+.049],0xb29675,1.01);
      }
      const offset=i===0?-.045:.046;
      triangle([a-.029,b+.018,c+.052],[a+.019,b+.014,c+.052],
        [a+offset,b-.080,c+.026],0x9e8064);
    }
  }

  function shopInterior(){
    paving(-6.08,-4.22,12.16,9.32,-.015,[0x716055,0x66524a,0x725b50,0x695550]);
    block(-6.18,0,-4.36,12.36,2.86,.18,0x6a5552);
    block(-6.18,0,-4.18,.22,2.55,9.11,0x564744);
    block(5.96,0,-4.18,.22,2.55,9.11,0x564744);
    for(const y of [.11,1.19,2.63])block(-6.07,y,-4.19,12.14,.13,.14,0x4b3a39);
    for(let col=0;col<22;col++){
      const x=-5.98+col*.55;
      block(x,.21,-4.183,.525,.94,.071,0x7b6050,.77+random()*.22);
    }
    for(const x of [-4.64,-2.84,3.35,5.13]){
      block(x-.65,.10,-3.98,1.30,1.96,.28,0x4d3d38);
      for(const y of [.42,1.07,1.68]){
        block(x-.66,y,-3.74,1.32,.085,.46,0x936f51);
        for(let i=0;i<3;i++){
          const colors=[0x8d746f,0x715d82,0x688182];
          block(x-.47+i*.37,y+.085,-3.49,.17,.26-(i%2)*.075,.17,colors[i],.89+random()*.21);
          block(x-.45+i*.37,y+.346-(i%2)*.075,-3.468,.13,.058,.129,0xa48a6e);
        }
      }
    }
    hangWerewolf();
    for(const [x,z,w,d] of millLayout.counter){
      block(x-w/2,.07,z-d/2,w,.78,d,0x73554a);
      block(x-w/2-.035,.85,z-d/2-.04,w+.07,.12,d+.08,0x9e7962);
      if(w>2)for(let u=x-w/2+.15;u<x+w/2;u+=.45)block(u,.127,z+d/2,.40,.69,.03,0x806050);
    }
    for(const x of [-1.83,-1.32,1.42]){
      block(x,.97,-1.33,.24,.094,.24,0xae8862);
      block(x+.05,1.064,-1.27,.15,.21,.13,0x997565);
    }
    top(-1.42,.012,1.42,2.85,1.98,0x4c3c43);
    top(-1.35,.016,1.50,2.71,1.82,0x795c52);
    top(-1.25,.021,1.60,2.50,1.62,0x5a4550);
    for(let i=0;i<13;i++){
      top(-1.30+i*.208,.014,1.33,.028,.16,0x987366);
      top(-1.30+i*.208,.014,3.32,.028,.15,0x987366);
    }
    block(-4.92,0,-3.12,.89,.69,.69,0x725746);
    block(-4.95,.51,-3.16,.95,.12,.76,0x9f7858);
    block(4.29,.015,-3.02,.69,.50,.54,0x846f61);
    block(4.39,.48,-2.94,.52,.32,.44,0x8e7561);
    block(4.38,.62,-2.91,.53,.07,.44,0x6e584c);
    block(-.60,.027,3.98,1.20,.024,.74,0x534348);
    for(const x of [-.70,.55])block(x,.04,4.89,.15,1.44,.19,0x795b49);
    block(-.52,.11,4.988,1.04,1.22,.09,0x655046);
    for(let i=0;i<5;i++)block(-.49+i*.199,.15,4.96,.171,1.12,.027,0x8a6852,.8+i%2*.14);
  }

  function shopkeeper(state,t){
    const x=-.26,z=-1.95;
    const breath=Math.sin(t*1.8)*.008;
    const body=(u,y,d)=>[x+u,y+breath*Math.max(0,(y-.50)*2),z+d];
    function garment(profile,color){
      const edge=([u,y,d,width,depth],i)=>{
        const angle=i*Math.PI/5;
        return body(u+width*Math.sin(angle),y,d+depth*Math.cos(angle));
      };
      for(let i=0;i<10;i++){
        const shade=.88+.13*Math.cos((i+.5)*Math.PI/5)-.035*Math.sin((i+.5)*Math.PI/5);
        for(let j=1;j<profile.length;j++)quad(edge(profile[j-1],i),edge(profile[j-1],i+1),
          edge(profile[j],i+1),edge(profile[j],i),color,shade);
      }
    }
    oval(x,.009,z,.30,.23,0x433438);
    for(const side of [-1,1]){
      const u=side*.105;
      garment([[u,.07,.01,.080,.112],[u,.40,0,.085,.081],[u,.66,0,.102,.108]],0x554959);
      garment([[side*.275,.778,.155,.060,.071],[side*.269,.871,.091,.073,.075],
        [side*.227,1.005,.005,.072,.071],[side*.179,1.048,0,.054,.056]],0x6d766e);
      garment([[side*.257,.736,.220,.050,.058],[side*.271,.799,.146,.056,.062]],0xbc8d72);
    }
    garment([[0,.52,0,.191,.126],[0,.72,.012,.203,.145],[0,.90,0,.224,.143],
      [0,1.011,-.005,.223,.132],[0,1.071,0,.104,.081]],0x748176);
    garment([[0,1.048,.006,.077,.066],[0,1.162,.011,.060,.051]],0xb88e73);
    quad(body(-.158,.595,.111),body(.163,.614,.109),body(.117,.941,.149),body(-.114,.951,.151),0xa07754);
    quad(body(-.150,.612,.125),body(-.114,.951,.152),body(-.073,.936,.150),body(-.099,.615,.142),0xb18660);
    quad(body(.11,.82,.139),body(-.061,.807,.155),body(-.059,.748,.162),body(.10,.757,.150),0x88654c);
    for(const side of [-1,1])quad(body(side*.082,.930,.159),body(side*.113,.936,.147),
      body(side*.138,1.029,.098),body(side*.109,1.047,.095),0x5b4c3e);

    const nod=state.shopGreeting==null?0:.29*Math.sin(Math.PI*Math.min(1,state.shopGreeting/.68))**2;
    const cos=Math.cos(nod),sin=Math.sin(nod);
    const head=(u,y,d)=>body(u,1.104+(y-1.104)*cos-d*sin,d*cos+(y-1.104)*sin);
    const hair=0x524b50,skin=0xbc9079;
    const profile=[[1.086,.080,.071,.034],[1.144,.125,.124,.023],[1.223,.149,.153,.013],
      [1.328,.146,.147,.008],[1.401,.109,.106,-.005],[1.434,.059,.069,-.008]];
    const ring=([y,u,d,z],i)=>{
      const a=i*Math.PI/5;
      return head(u*Math.sin(a),y,z+d*Math.cos(a));
    };
    for(let i=0;i<10;i++){
      for(let j=1;j<profile.length;j++){
        const back=i>=2&&i<=7,cap=j>=4||(j>=3&&back);
        const shade=.88+.12*Math.cos((i+.5)*Math.PI/5);
        quad(ring(profile[j-1],i),ring(profile[j-1],i+1),ring(profile[j],i+1),
          ring(profile[j],i),cap?hair:skin,shade);
      }
      triangle(ring(profile[5],i),ring(profile[5],i+1),head(.015,1.448,-.018),hair,.94+i%3*.08);
    }
    triangle(head(-.133,1.345,.093),head(-.036,1.409,.127),head(.099,1.340,.123),0x665d5c);
    triangle(head(-.114,1.344,.111),head(.045,1.365,.152),head(-.083,1.316,.140),0x50494d);
    for(const side of [-1,1]){
      triangle(head(side*.145,1.270,.017),head(side*.144,1.200,.051),head(side*.174,1.226,.020),skin,.94);
      quad(head(side*.030,1.259,.164),head(side*.082,1.261,.143),head(side*.079,1.247,.149),head(side*.035,1.246,.166),0x4c3a3c);
    }
    triangle(head(-.024,1.203,.165),head(.003,1.254,.166),head(.003,1.211,.193),0xcfa188);
    triangle(head(.003,1.254,.166),head(.026,1.203,.165),head(.003,1.211,.193),0x9d705f);
    quad(head(-.050,1.171,.138),head(.053,1.174,.143),head(.038,1.160,.143),head(-.039,1.159,.141),0x785350);
  }

  function bloom(x,y,z,petal,stem){
    if(stem)quad([x-.013,.015,z],[x+.012,.015,z],[x+.022,y,z],[x-.001,y,z],0x627950);
    const center=[x+.01,y+.011,z];
    for(let i=0;i<5;i++){
      const a=i*Math.PI*2/5;
      const dx=Math.sin(a)*.073,dz=Math.cos(a)*.073;
      triangle(center,[x+dx-dz*.39,y+.015,z+dz+dx*.39],
        [x+dx+dz*.39,y+.032,z+dz-dx*.39],petal,.86+i*.06);
    }
    oval(x+.01,y+.027,z,.026,.024,0xf4c581,6);
  }

  function flowerVillager(state,t){
    const [x,z]=millLayout.flowerVillager;
    const phase=t%5.8;
    const look=state.villagerLook??0;
    const bend=(1-look)*Math.max(0,Math.min(1,(phase-1.45)/.62,(3.12-phase)/.76));
    const yaw=(state.villagerYaw??0)*look*look*(3-2*look);
    const facingCos=Math.cos(yaw),facingSin=Math.sin(yaw);
    const facing=(u,y,d)=>[x+u*facingCos+d*facingSin,y,z-u*facingSin+d*facingCos];
    const tilt=bend*.98,cos=Math.cos(tilt),sin=Math.sin(tilt);
    const skin=0xd1a58d,hair=0xe3bd71;
    const body=(u,y,d)=>{
      const fromWaist=y-.69;
      return facing(u,.69+fromWaist*cos-d*sin-bend*.10,d*cos+fromWaist*sin);
    };
    oval(x,.014,z,.35,.27,0x3e473d);
    for(const side of [-1,1]){
      const [shoeX,shoeY,shoeZ]=facing(side*.103-.066,.03,-.045);
      block(shoeX,shoeY,shoeZ,.132,.097,.22,0x68515b,1,yaw);
    }
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,b=(i+1)*Math.PI/4;
      const hem=angle=>facing(Math.sin(angle)*.34,.15+(i%2)*.015,Math.cos(angle)*.262);
      const waist=angle=>body(Math.sin(angle)*.151,.69,Math.cos(angle)*.107);
      quad(hem(a),hem(b),waist(b),waist(a),i%2?0xd48a9c:0xe3a2af,.88+(i%4)*.06);
      const trim=angle=>facing(Math.sin(angle)*.323,.219,Math.cos(angle)*.248);
      quad(hem(a),hem(b),trim(b),trim(a),0xf0b5bf,.95);
    }
    const dressFront=[body(-.153,.69,.10),body(.153,.69,.10),body(.207,.951,.120),body(-.194,.96,.116)];
    const dressBack=[body(-.144,.69,-.114),body(.149,.69,-.111),body(.193,.961,-.113),body(-.193,.96,-.113)];
    quad(...dressFront,0xdb91a7);
    quad(...dressBack,0xb46b84);
    for(const side of [0,1]){
      const j=side===0?3:2;
      quad(dressFront[side],dressBack[side],dressBack[j],dressFront[j],0xcb7f99);
    }
    quad(dressFront[2],dressBack[2],dressBack[3],dressFront[3],0xe4a1b3);
    quad(body(-.154,.708,.111),body(.150,.708,.111),body(.147,.760,.12),body(-.158,.758,.12),0xf1bbc5);
    triangle(body(-.093,.949,.125),body(.093,.949,.125),body(0,.871,.123),0xf0b5bf);

    const head=[[-.089,1.049,.104],[.079,1.049,.107],[.127,1.137,.125],[.119,1.268,.10],
      [.068,1.305,.067],[-.084,1.311,.064],[-.133,1.248,.09],[-.129,1.125,.116]];
    for(let i=0;i<head.length;i++){
      const a=head[i],b=head[(i+1)%head.length];
      const back=([u,y])=>body(u,y,-.125);
      triangle(body(...a),body(...b),body(0,1.169,.143),skin,.91+i%3*.07);
      quad(body(...a),back(a),back(b),body(...b),i>1&&i<7?hair:skin,.90);
    }
    triangle(body(-.118,1.276,.125),body(-.027,1.333,.098),body(.124,1.271,.122),hair,1.04);
    triangle(body(-.126,1.276,.125),body(.126,1.268,.125),body(-.080,1.193,.139),hair,.96);
    for(const u of [-.056,.061])quad(body(u-.015,1.169,.142),body(u+.015,1.169,.142),
      body(u+.016,1.186,.148),body(u-.014,1.186,.148),0x634849);
    const pony=[body(.067,1.276,-.121),body(.163,1.254,-.158),body(.23,1.125,-.178),
      body(.211,1.003,-.151),body(.149,1.118,-.168)];
    quad(pony[0],pony[1],pony[2],pony[4],hair,.87);
    triangle(pony[2],pony[3],pony[4],hair,1.04);
    quad(body(.096,1.269,-.137),body(.149,1.252,-.154),body(.161,1.224,-.146),body(.106,1.234,-.129),0x92798b);

    const arm=(side,reach)=>{
      const shoulder=body(side*.172,.929,.025);
      const elbow=body(side*.247,.777,.086+reach*.12);
      const hand=body(side*(.210-reach*.12),.758-reach*.14,.158+reach*.35);
      const joint=(a,b,width,color)=>quad([a[0]-width,a[1],a[2]],[a[0]+width,a[1],a[2]],
        [b[0]+width,b[1],b[2]],[b[0]-width,b[1],b[2]],color);
      joint(shoulder,elbow,.061,0xe59caf);
      joint(elbow,hand,.041,skin);
      return hand;
    };
    arm(-1,bend*.25);
    const hand=arm(1,bend);
    const picked=phase>=2.18&&phase<4.72;
    if(picked)bloom(hand[0],hand[1]+.11,hand[2]+.019,0xf1c1d4,false);
    for(const [dx,dz,y,color] of [[-.34,.51,.23,0xe6a4be],[-.18,.84,.30,0xe3b86e],
      [.10,.65,.17,0xf1c1d4],[.31,.72,.26,0xf0bd87],[.44,.53,.20,0xc8a5ca]]){
      if(!picked||dx!==.10)bloom(x+dx,y,z+dz,color,true);
    }
  }

  function grass(state,t){
    millLayout.grass.forEach(({x,z},i)=>{
      const patch=state.grass[i];
      if(patch.cutAt===null){
        for(let blade=0;blade<9;blade++){
          const bx=x+Math.sin(blade*2.31)*.242,bz=z+Math.cos(blade*2.30)*.221;
          const h=.24+(blade*13%14)*.018;
          const lean=Math.sin(t*3+i+blade)*.062;
          triangle([bx-.053,.007,bz],[bx+.051,.007,bz+.036],[bx+lean,h,bz-.046],
            blade%3===0?0x8b9d68:0x607b57,.85+blade%4*.11);
        }
      }else{
        top(x-.21,.007,z-.17,.43,.34,0x596a54,.90);
        const age=state.playTime-patch.cutAt;
        if(age<.30)for(let blade=0;blade<5;blade++){
          const y=.08+Math.sin(age/.30*Math.PI)*.36,spread=.12+age*1.1;
          triangle([x+Math.sin(blade)*spread,y,z+Math.cos(blade)*spread],
            [x+.092+Math.sin(blade)*spread,y-.02,z+Math.cos(blade)*spread],
            [x+.021+Math.sin(blade)*spread,y+.144,z+Math.cos(blade)*spread],0x9eaa73,.89);
        }
      }
      if(patch.gem)crystal(x,.106+Math.sin(t*4+i)*.04,z,.093,.214,0x71d3a5,t*1.9);
    });
  }

  function action(state,t){
    if(state.room==='millShop')shopkeeper(state,t);
    else{
      grass(state,t);
      rainRipples(t);
      flowerVillager(state,state.playTime);
      for(let i=0;i<97;i++){
        const x=-6.05+(i*187%1205)/100,z=-5.57+(i*127%1123)/100;
        const y=.08+(1-(i*.31+t*(1.15+i%5*.08))%1)*3.05;
        triangle([x,y,z],[x+.014,y,z],[x+.103,y+.238,z-.061],0x9fb7c7,.74+i%4*.08);
      }
    }
  }
  function drawArrow(arrow){
    const {x,y,z,dx,dz,travel=0,drop=0}=arrow;
    const height=distance=>y-.041*distance-drop*Math.min(1,distance/9.2)**2;
    arrowModel([x-dx*bowArrowLength,height(Math.max(0,travel-bowArrowLength)),z-dz*bowArrowLength],
      [x,height(travel),z],dx,dz,quad,triangle);
  }
  return {road,shopInterior,action,drawArrow};
}

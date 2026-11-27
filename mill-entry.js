'use strict';

const millEntryLayout={
  bounds:{left:-5.55,right:5.55,near:-3.69,far:4.77},
  lever:[3.04,-1.73],grate:[0,-3.53],wheel:[-4.61,-.65],
  containers:[[-3.04,-2.13,1.62,.91,.82],[3.58,2.65,1.42,.93,.80]],
  spiders:[[-2.79,2.08],[-.75,.28],[2.01,-2.31]]
};
const millGrateLift=.54;
const millSpiderRadius=.47;

function createMillEntryArt({block,top,oval,triangle,quad,random}){
  const {lever,grate,wheel,containers}=millEntryLayout;
  const stone=[0x5a5454,0x686062,0x595258,0x726568];
  const timber=0x554039, iron=0x666472;
  function box(x,y,z,w,h,d,color,shade=1){
    block(x-w/2,y,z-d/2,w,h,d,color,shade);
  }
  function slats(x,z,w,d,h){
    box(x,.014,z,w,h,d,0x745343);
    for(let i=0;i<5;i++){
      const u=x-w/2+i*w/5;
      block(u+.024,.046,z+d/2-.024,w/5-.035,h-.064,.055,
        i%2?0x8d664b:0x7f5b46,1.04);
    }
    for(const u of [x-w*.33,x+w*.31]){
      block(u-.042,.044,z+d/2,.084,h-.048,.048,0x9e8c74);
      block(u-.042,h-.005,z-d/2,.084,.020,d,0x887765);
    }
  }
  function lantern(x,z,t){
    const flicker=.84+Math.sin(16*t+x*2)*.09+Math.sin(23*t+x)*.06;
    box(x,1.51,z,.169,.104,.17,0x443238);
    box(x,1.61,z,.132,.194,.139,0xe47c38,flicker);
    box(x,1.808,z,.165,.056,.166,0x54423a);
    triangle([x-.045,1.62,z+.074],[x+.040,1.62,z+.074],[x+.013,1.79,z+.074],0xffce75,flicker);
  }
  function scenery(){
    for(let row=0;row<20;row++){
      const z=-4.05+row*.465;
      top(-5.86,-.013,z,11.72,.451,0x685148,.77+random()*.29);
      for(let i=0;i<5;i++){
        const x=-5.85+i*2.33+((row%3)*.59);
        if(x>5.80)continue;
        top(x,.002,z,.020,.449,0x44363b,.90);
        const length=Math.min(5.85-x,.11+random()*.55);
        top(x,.003,z+.16,length,.014,0x947564,.78);
      }
    }
    for(const [start,end] of [[-5.98,-.92],[.92,5.98]]){
      for(let i=0;i<6;i++){
        for(let x=start;x<end;x+=.63){
          const width=Math.min(.605,end-x);
          block(x,i*.415,-4.21,width,.389,.37,stone[(i+Math.round(x*5)%4+4)%4],.91+random()*.16);
        }
      }
    }
    box(0,2.13,-4.01,1.94,.52,.44,0x74696d);
    box(0,.022,-4.12,1.35,2.14,.095,0x211e27);
    top(-.73,.008,-4.19,1.46,.99,0x413944);
    for(const x of [-.91,.91])box(x,.03,-3.76,.23,2.25,.42,0x8b7771);
    box(0,2.20,-3.75,2.06,.19,.38,0x9c8273);
    for(const x of [-5.83,5.83])box(x,0,.08,.28,1.98,8.27,0x50474a);
    for(const x of [-5.65,-2.77,2.77,5.65]){
      box(x,.025,-3.76,.19,2.43,.32,timber);
      box(x,2.13,-3.63,.33,.14,.44,0x876856);
    }
    box(0,2.47,-3.92,11.74,.24,.34,timber);
    box(0,.003,4.62,1.71,.033,.83,0x99816c);
    for(const side of [-1,1]){
      box(side*.81,.024,4.84,.16,.72,.25,timber);
      box(side*2.50,.017,4.91,3.18,.30,.24,0x574a49);
    }
    for(const dimensions of containers)slats(...dimensions);
    for(const [x,z] of [[3.82,-3.34],[4.44,-3.45],[5.00,-3.19]]){
      box(x,.012,z,.57,.34,.51,0x987a5c);
      oval(x,.346,z,.284,.241,0xb6956d,9);
      box(x,.349,z,.094,.032,.075,0x6e5347);
    }
    box(wheel[0]-.31,.025,wheel[1],.51,.24,.98,timber);
    box(wheel[0]-.50,.20,wheel[1],.28,1.54,.19,timber);
    for(const x of [-2.19,2.20]){
      box(x,1.53,-3.64,.31,.077,.22,0x573e34);
      oval(x,1.60,-3.62,.14,.049,0x775244,8);
    }
    box(lever[0],.02,lever[1],.49,.078,.43,0x514954);
    box(lever[0],.089,lever[1],.29,.158,.21,iron);
  }
  function turningWheel(t){
    const [x,z]=wheel,y=.96,radius=.67;
    const point=(angle,r,depth)=>[x+Math.sin(angle)*r,y+Math.cos(angle)*r,z+depth];
    const phase=t*1.7;
    for(let i=0;i<16;i++){
      const a=phase+i*Math.PI/8,b=a+Math.PI/8;
      quad(point(a,radius,.062),point(b,radius,.062),point(b,.563,.062),point(a,.563,.062),
        i%2?0x8f6c54:0x785943);
      quad(point(a,radius,-.075),point(b,radius,-.075),point(b,radius,.062),point(a,radius,.062),0x5d4941);
      if(i%2===0){
        quad(point(a-.033,.570,.067),point(a+.033,.570,.067),point(a+.22,.126,.067),point(a-.22,.126,.067),0x9a7555);
        quad(point(a-.069,.711,.065),point(a+.069,.711,.065),point(a+.061,.656,.065),point(a-.061,.656,.065),iron);
      }
    }
    box(x,y-.083,z,.19,.166,.218,0x746d67);
  }
  function spiderMesh(spider,t){
    const age=spider.deadAt===null?0:Math.max(0,t-spider.deadAt);
    if(spider.hp<=0&&(age>=.82||age>.30&&Math.floor((age-.30)/.09)%2))return;
    const squash=spider.hp>0?1:Math.max(.16,1-age*5.5);
    const spread=1+(1-squash)*.27;
    const cos=Math.cos(spider.yaw),sin=Math.sin(spider.yaw);
    const p=(x,y,z)=>[spider.x+(x*cos+z*sin)*spread,.018+y*squash,spider.z+(-x*sin+z*cos)*spread];
    function carapace(x,y,z,rx,rz,height,color){
      const peak=p(x,y+height,z);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4,b=a+Math.PI/4;
        const ring=(angle,r,v)=>p(x+Math.cos(angle)*rx*r,y+v,z+Math.sin(angle)*rz*r);
        quad(ring(a,.76,0),ring(b,.76,0),ring(b,1,height*.38),ring(a,1,height*.38),color,.68+(i%4)*.10);
        triangle(ring(a,1,height*.38),ring(b,1,height*.38),peak,color,.88+(i%4)*.10);
      }
    }
    oval(spider.x,.011,spider.z,.46,.33,0x47343a,10);
    for(const side of [-1,1])for(let i=0;i<4;i++){
      const z=.20-i*.137;
      const beat=spider.moving?Math.sin(spider.steps*11+i*Math.PI+side*.31):0;
      const claw=.41+.045*Math.sin(i*1.1);
      const inside=p(side*.098,.126,z),outside=p(side*.270,.190,z+.068+beat*.051);
      const foot=p(side*claw,.008+Math.max(0,beat)*.060,z+(1.4-i)*.106+beat*.089);
      const offset=([x,y,z],d)=>[x+cos*d,y,z-sin*d];
      quad(offset(inside,-.023),offset(inside,.022),offset(outside,.018),offset(outside,-.019),0x64525b);
      quad(offset(outside,-.014),offset(outside,.014),offset(foot,.012),offset(foot,-.012),0x41343e);
    }
    carapace(0,.056,-.118,.181,.226,.212,0x634857);
    carapace(0,.048,.187,.142,.124,.135,0x53444f);
    for(const side of [-1,1]){
      triangle(p(side*.039,.144,.284),p(side*.093,.127,.276),p(side*.068,.108,.299),0xf39b63);
      triangle(p(side*.047,.083,.266),p(side*.092,.064,.268),p(side*.061,.029,.313),0xb29783);
    }
  }
  function drawSpiders(spiders,t){for(const spider of spiders)spiderMesh(spider,t);}
  function action(state,t){
    const time=state.playTime;
    const progress=state.millGrateAt===null?0:Math.min(1,(time-state.millGrateAt)/millGrateLift);
    const travel=progress*progress*(3-2*progress);
    for(let i=-3;i<=3;i++)box(i*.188,.057+travel*1.83,grate[1],.052,2.13-travel*1.84,.07,iron);
    box(0,.033+travel*1.83,grate[1]+.012,1.25,.108,.115,0x777481);
    const [lx,lz]=lever,headX=lx-.173+.345*travel;
    quad([lx-.034,.19,lz+.052],[lx+.028,.19,lz+.052],[headX+.039,.578,lz+.061],
      [headX-.037,.578,lz+.061],0x928173);
    box(headX,.541,lz+.035,.175,.092,.121,0xc69b62);
    lantern(-2.19,-3.48,t);lantern(2.20,-3.48,t);
    turningWheel(t);
    drawSpiders(state.millSpiders,time);
    if(state.millPotion){
      const {x,z}=state.millPotion,y=.095+Math.sin(t*3.7)*.022;
      oval(x,.013,z,.13,.095,0x492d37,8);
      box(x,y,z,.153,.162,.143,0xb9504e);
      box(x,y+.159,z,.078,.049,.080,0xc2a176);
      triangle([x-.049,y+.016,z+.076],[x-.018,y+.118,z+.076],[x+.035,y+.086,z+.076],0xe39583);
    }
  }
  return {scenery,action,drawSpiders};
}

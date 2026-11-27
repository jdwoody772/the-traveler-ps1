'use strict';

const ditchLayout={
  bounds:{left:-5.68,right:5.68,near:-5.48,far:6.43},
  cart:{x:1.91,z:-.28,w:2.26,d:1.46,h:1.46},
  wolf:{x:.64,z:.39,hp:32},
  plank:[4.04,2.03],
  crossing:{start:3.18,end:4.62,half:.78}
};

function strawVest(point,quad) {
  const gold=0xb39353, braid=0xd7b279;
  for(const side of [-1,1]){
    const panel=side*.110;
    for(let i=0;i<6;i++){
      const y=.611+i*.047,z=.179+Math.sin(i*.52)*.014;
      quad(point(panel-.094,y,z),point(panel+.094,y+.006,z),
        point(panel+.094,y+.039,z),point(panel-.094,y+.034,z),i%3===0?braid:gold);
    }
    quad(point(side*.124,.920,.189),point(side*.181,.932,.189),
      point(side*.137,1.027,.138),point(side*.092,1.03,.155),braid,.89);
  }
  quad(point(-.164,.706,.202),point(.170,.737,.202),
    point(.169,.771,.203),point(-.166,.740,.203),0x59463d);
}

function createDitchArt({block,top,oval,triangle,quad,crystal,random}){
  const {cart,wolf,plank,crossing}=ditchLayout;

  function rock(x,z,s,color){
    const points=Array.from({length:6},(_,i)=>{
      const a=i*Math.PI/3,r=s*(.74+i%3*.11);
      return [x+Math.cos(a)*r,.015,z+Math.sin(a)*r*.75];
    });
    const crown=[x-.19*s,s*.62,z+.04*s];
    for(let i=0;i<points.length;i++)triangle(points[i],points[(i+1)%6],crown,color,.71+i*.082);
  }

  function wheel(x,y,z,r){
    const ring=(a,rad,depth)=>[x+Math.cos(a)*rad,y+Math.sin(a)*rad,z+depth];
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,b=(i+1)*Math.PI/6;
      quad(ring(a,r,0),ring(b,r,0),ring(b,r*.80,0),ring(a,r*.80,0),0x8e725c,.77+i%4*.09);
      quad(ring(a,r,0),ring(a,r,-.12),ring(b,r,-.12),ring(b,r,0),0x60514c);
      if(i%2===0)quad(ring(a-.075,.075,.009),ring(a+.075,.075,.009),
        ring(a+.075,r*.90,.009),ring(a-.075,r*.90,.009),0x725b4e);
    }
    block(x-.105,y-.105,z-.043,.21,.21,.123,0x968477);
  }

  function cartModel(){
    const {x,z}=cart;
    for(let i=0;i<6;i++)block(x-.95+i*.31,.32+i*.075,z-.51,.30,.22,1.09,0x886c56,.83+i%3*.08);
    block(x-.93,.28,z+.55,1.90,.19,.14,0x655246,1,-.11);
    block(x-.94,.48,z-.60,1.90,.13,.11,0x735b4c,1,-.08);
    for(let i=0;i<3;i++)block(x-.67+i*.58,.39+i*.094,z+.62,.14,.36,.13,0x6d5649);
    block(x-.55,.58,z-.30,2.30,.14,.13,0x735c4c,.92,.36);
    block(x-.37,.58,z-.03,2.46,.12,.13,0x8b7059,.87,.30);
    wheel(x+.34,.82,z+.73,.68);
    wheel(x+.55,1.06,z-.56,.64);
    block(x-.49,.17,z+.47,.22,.24,.41,0x564744,1,-.20);
  }

  function scenery(){
    const trail=[0x535258,0x5e5a5a,0x504e53], floor=[0x364641,0x3c4a42,0x444b45];
    for(let row=0;row<28;row++){
      const z=-6.05+row*.46,end=z+.46;
      for(let column=0;column<24;column++){
        const x=-6.19+column*.51,center=.42*Math.sin(z*1.11);
        const onTrail=Math.abs(x+.23-center)<1.18+random()*.20;
        const colors=onTrail?trail:floor;
        const shade=.78+random()*.29,color=colors[Math.floor(random()*colors.length)];
        if(z<crossing.start)top(x,-.016,z,.51,Math.min(end,crossing.start)-z,color,shade);
        if(end>crossing.end)top(x,-.016,Math.max(z,crossing.end),.51,end-Math.max(z,crossing.end),color,shade);
        if(!onTrail && (end<crossing.start || z>crossing.end) && random()<.47){
          const bx=x+.08+random()*.32,bz=z+.12+random()*.17;
          triangle([bx-.038,.004,bz],[bx+.046,.008,bz+.026],
            [bx+.023,.12+random()*.16,bz],0x6d7560,.78+random()*.21);
        }
      }
    }
    top(-6.24,-.17,crossing.start,12.42,crossing.end-crossing.start,0x3a667a);
    for(const z of [crossing.start,crossing.end]){
      for(let i=0;i<25;i++){
        const x=-6.08+i*.496;
        top(x,.006,z-.051,.47,.103,0x796f68,.62+random()*.32);
        if(Math.abs(x)>.96)rock(x,z,.17+random()*.20,0x788181);
      }
    }
    for(const side of [-1,1]){
      for(const z of [-4.83,-2.81,-.23,2.3,5.55]){
        const x=side*(4.85+random()*.86);
        rock(x,z,.62+random()*.44,0x778183);
        if(z>1.7&&side===1)continue;
        block(x-.104,0,z-.10,.208,1.34,.20,0x514742,.85,side*.15);
        for(let layer=0;layer<3;layer++){
          const y=.68+layer*.48,r=.82-layer*.16;
          for(let i=0;i<6;i++){
            const a=i*Math.PI/3,b=(i+1)*Math.PI/3;
            triangle([x+Math.sin(a)*r,y,z+Math.cos(a)*r],
              [x+Math.sin(b)*r,y,z+Math.cos(b)*r],[x+side*.07,y+.92,z],
              0x435950,.70+i*.06);
          }
        }
      }
    }
    for(let i=0;i<32;i++){
      const t=i/31,x=.21*Math.sin(t*18)+wolf.x*t,z=-5.65+5.98*t;
      oval(x,.007,z,.064+random()*.13,.064+random()*.092,0x74353c,6);
    }
    for(const [x,z] of [[-2.64,-3.32],[-4.11,1.62],[2.96,-2.36]]){
      oval(x,.008,z,.53,.29,0x4d6773,12);
      oval(x-.075,.010,z-.045,.35,.17,0x617c89,10);
    }
    for(const x of [-.94,.94]){
      block(x-.09,0,crossing.start-.21,.18,.36,.17,0x766459);
      block(x-.09,0,crossing.end+.05,.18,.36,.17,0x766459);
    }
    cartModel();
  }

  // Faceted sleeves of fur taper from shoulder through elbow into the paw.
  function wolfLimb(from,to,width,endWidth,depth,color,opacity=1){
    const dx=to[0]-from[0],dz=to[2]-from[2],length=Math.hypot(dx,dz)||1;
    const sideX=-dz/length,sideZ=dx/length;
    const profile=[[-.72,1],[.72,1],[1,.23],[.66,-1],[-.66,-1],[-1,.23]];
    const ring=([x,y,z],w)=>profile.map(([side,up])=>
      [x+sideX*w*side,Math.max(.022,y+up*depth),z+sideZ*w*side]);
    const a=ring(from,width),b=ring(to,endWidth);
    const shades=[1.14,1,.79,.61,.73,.96];
    for(let i=0;i<profile.length;i++){
      const next=(i+1)%profile.length;
      quad(a[i],a[next],b[next],b[i],color,shades[i],opacity);
      triangle(b[i],b[next],to,color,shades[i],opacity);
    }
  }

  function wolfHead(x,y,z,yaw,alive,snarl){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    const p=(u,v,w)=>[x+u*c+w*s,y+v,z-u*s+w*c];
    const head=p(0,0,0),brow=p(0,.026,.167),snout=p(0,-.091,.344);
    wolfLimb(p(0,-.011,-.176),head,.136,.216,.143,0x717380);
    wolfLimb(head,brow,.211,.150,.128,0x767786);
    wolfLimb(p(0,-.068,.093),snout,.133,.083,.057,0xa8a093);
    wolfLimb(p(0,-.171,.104),p(0,-.182-snarl*.041,.304),.111,.070,.028,0x726c70);
    wolfLimb(p(0,-.091,.299),p(0,-.092,.372),.078,.060,.045,0x34303a);
    for(const side of [-1,1]){
      const root=p(side*.088,.101,-.114),rim=p(side*.192,.072,-.042);
      const tip=p(side*.157,.304,-.121);
      triangle(root,rim,tip,0x8e8b95,1.06);
      triangle(root,tip,p(side*.149,.124,-.182),0x555863);
      triangle(p(side*.109,.119,-.102),p(side*.171,.094,-.057),
        p(side*.153,.251,-.116),0x86666d);
      triangle(p(side*.164,.024,.02),p(side*.098,-.026,.184),
        p(side*.202,-.084,-.066),0xa19da6,.91);
      triangle(p(side*.143,.049,.134),p(side*.065,.030,.172),
        p(side*.096,.013,.181),0x454652);
      if(alive){
        quad(p(side*.137,.036,.145),p(side*.077,.025,.174),
          p(side*.084,.006,.176),p(side*.136,.011,.149),0xe4ae58,1.18);
        triangle(p(side*.109,.033,.163),p(side*.097,.010,.173),
          p(side*.105,.011,.164),0x443035);
      }else{
        triangle(p(side*.139,.017,.150),p(side*.077,.008,.177),
          p(side*.103,-.005,.175),0x35313a);
      }
      triangle(p(side*.110,-.096,.236),p(side*.086,-.094,.269),
        p(side*.097,-.167-snarl*.014,.268),0xe4d5b4);
      triangle(p(side*.071,-.103,.298),p(side*.055,-.107,.315),
        p(side*.064,-.145,.312),0xcabda4);
    }
  }

  function pinnedWolf(state,t){
    const {x,z}=wolf;
    const alive=state.wolfHp>0;
    const hit=Math.max(0,(state.wolfHitUntil??0)-state.playTime);
    const breath=(alive?Math.sin(t*2.45)*.021:0)+hit*.26;
    const swipe=state.wolfSwipe;
    const elapsed=swipe?state.playTime-swipe.start:0;
    const wind=swipe?Math.max(0,Math.min(elapsed/.18,(.30-elapsed)/.12)):0;
    const extension=swipe?Math.max(0,1-Math.abs(elapsed-.322)/.176):0;
    const dx=swipe?.dx??-.63,dz=swipe?.dz??.78;
    oval(x+.13,.018,z+.09,.93,.53,0x303739);

    // The pelvis stays beneath the lowered end of the cart throughout the swipe.
    wolfLimb([x+.85,.133,z-.09],[x+.10,.282+breath,z-.04],.207,.282,.156,0x555661);
    wolfLimb([x+.40,.222,z+.13],[x+.63,.106,z+.42],.164,.093,.085,0x55545e);
    wolfLimb([x+.63,.106,z+.42],[x+.89,.068,z+.51],.090,.068,.049,0x5d5a60);
    wolfLimb([x+.84,.293,z-.072],[x+.62,.334,z+.031],.22,.224,.038,0x493940);
    const tuft=[x+.115,.397+breath,z-.09];
    triangle(tuft,[x+.42,.437+breath,z-.16],[x+.025,.22,z-.38],0x868995);
    triangle(tuft,[x-.101,.274,z+.12],[x+.052,.218,z+.295],0x92909c,.91);
    triangle(tuft,[x+.165,.335,z+.22],[x+.33,.245,z+.34],0x686873);
    wolfLimb([x+.14,.288,z-.14],[x-.27,.117,z-.285],.121,.084,.078,0x666775);
    wolfLimb([x-.27,.117,z-.285],[x-.48,.062,z-.175],.087,.062,.041,0x787987);

    const aim=Math.atan2(dx,dz)-wind*.86;
    const vx=Math.sin(aim),vz=Math.cos(aim);
    const shoulder=[x+.104,.288+breath,z+.123];
    const elbow=[x+.19+vx*(.32+extension*.28),.112+wind*.36+extension*.11,z+.085+vz*.40];
    const wrist=[x-.13+vx*(.47+extension*.64),.073+wind*.48+extension*.155,z+.09+vz*(.39+extension*.69)];
    if(!alive){elbow[1]=.094;wrist[1]=.051;}
    wolfLimb(shoulder,elbow,.115,.099,.095,0x72747f);
    wolfLimb(elbow,wrist,.095,.064,.066,0x878795);
    const paw=[wrist[0]+vx*.09,wrist[1]+.003,wrist[2]+vz*.09];
    wolfLimb(wrist,paw,.077,.084,.034,0x63616d);
    for(const digit of [-1,0,1]){
      const spread=digit*.056;
      const u=paw[0]+vz*spread,v=paw[2]-vx*spread;
      const tip=[u+vx*(digit===0?.102:.084),Math.max(.026,paw[1]-.032),v+vz*.103];
      triangle([u-vz*.022,paw[1]+.025,v+vx*.022],
        [u+vz*.022,paw[1]+.024,v-vx*.022],tip,0xd4c6a8);
    }
    const yaw=-.22+(swipe?Math.max(-.24,Math.min(.31,dx*.31)):-.08);
    wolfHead(x-.285,(alive?.364:.219)+breath+wind*.055,z+.17,yaw,alive,Math.max(wind,extension));
    if(swipe && elapsed>=.31 && elapsed<.44){
      const slash=Math.atan2(dx,dz);
      const fade=1-(elapsed-.31)/.13;
      const tip=(angle,radius)=>[x-.15+Math.sin(angle)*radius,.21,z+Math.cos(angle)*radius];
      for(let i=0;i<8;i++){
        const a=slash-.54+i*.135,b=a+.135;
        quad(tip(a,.92),tip(b,.92),tip(b,1.14),tip(a,1.14),0xaaa1a2,.45+fade*.46);
      }
    }
    if(hit>0){
      const origin=[x-.28,.40,z+.44];
      for(let i=0;i<5;i++){
        const angle=i*Math.PI*2/5;
        const point=(radius)=>[origin[0]+Math.cos(angle)*radius,origin[1]+Math.sin(angle)*radius,origin[2]];
        const [sx,sy,sz]=point(.29-hit*.95);
        triangle([sx-.022,sy,sz],[sx+.022,sy,sz],point(.36-hit*.95),0xd4ad8e,.75+hit);
      }
    }
    if(state.ghostAt!=null)wolfGhost(state.playTime-state.ghostAt);
  }

  function wolfGhost(age){
    if(age<0 || age>=2.45)return;
    const emerge=Math.min(1,age/.44);
    const fade=Math.min(1,(2.45-age)/.88);
    const strength=Math.min(1,emerge*1.4)*fade;
    const opacity=(.32+emerge*.46)*strength;
    const scale=.62+emerge*.45;
    const x=wolf.x-.29+Math.sin(age*3.85)*.15;
    const y=.47+age*.73,z=wolf.z+.22;
    const p=(a,b,c)=>[x+a*scale,y+b*scale,z+c*scale];
    const limb=(a,b,width,endWidth,depth,color,alpha=1)=>
      wolfLimb(p(...a),p(...b),width*scale,endWidth*scale,depth*scale,color,opacity*alpha);
    const face=(a,b,c,color,alpha=1)=>
      triangle(p(...a),p(...b),p(...c),color,1,opacity*alpha);

    // The shoulders rise upright while the lower body unravels into trailing wisps.
    limb([0,-.36,-.08],[0,-.10,-.01],.12,.30,.11,0x64a2b7,.81);
    limb([0,-.15,-.08],[0,.11,-.015],.27,.35,.14,0x83becb);
    for(let i=0;i<4;i++){
      const drift=Math.sin(age*6+i*1.4)*.14;
      const baseX=(i-1.5)*.069;
      face([baseX-.08,-.30,-.05],[baseX+.07,-.28,.014],
        [baseX+drift,-.69-i*.061,-.07],0x6fb4bf,.48+i*.10);
    }
    limb([0,.09,-.015],[0,.24,.015],.13,.15,.086,0x92bcc9);
    limb([0,.245,-.057],[0,.30,.112],.184,.150,.112,0x9cced5);
    limb([0,.247,.087],[0,.190,.318],.130,.064,.060,0xc2e8df);
    limb([0,.145,.114],[0,.126,.264],.092,.063,.032,0x83b9c5);
    limb([0,.199,.275],[0,.183,.340],.067,.052,.032,0x6196a7);
    for(const side of [-1,1]){
      const swing=Math.sin(age*5+side*.5)*.093;
      const ear=[side*.173,.593+side*.013,-.03];
      face([side*.091,.389,-.023],[side*.217,.342,.026],ear,0xafdcda);
      face([side*.113,.388,.002],[side*.178,.360,.038],
        [side*.164,.525,.001],0x71a9ba);
      face([side*.128,.311,.158],[side*.056,.293,.184],
        [side*.112,.271,.182],0xf5f3cb,1.22);
      face([side*.142,.25,.134],[side*.256,.185,.01],
        [side*.078,.179,.198],0xb1d9d3);
      const elbow=[side*.464,.023+swing,-.04];
      const wrist=[side*(.526+swing*.39),-.217+swing,.112];
      limb([side*.227,.112,-.015],elbow,.119,.086,.083,0x96cbd3);
      limb(elbow,wrist,.085,.062,.060,0x8bbdc6);
      limb(wrist,[wrist[0]+side*.035,wrist[1]-.085,.153],.063,.060,.044,0xb2ddd7);
      for(let i=0;i<3;i++){
        const at=wrist[0]+(i-1)*.041;
        face([at-.019,wrist[1]-.053,.162],[at+.019,wrist[1]-.057,.161],
          [at+side*.018,wrist[1]-.158,.178],0xcde8dc,.95);
      }
    }
    for(let i=0;i<12;i++){
      const a=i*2.399+age*2.75,r=.19+i%5*.073+age*.112;
      const dx=Math.sin(a)*r,dz=Math.cos(a)*r*.38,dy=-.53+(i%7)*.13+age*.033;
      face([dx-.017,dy,dz],[dx+.022,dy+.011,dz],[dx+.002,dy+.096,dz],0xaedbd6,.58);
    }
  }

  function action(state,t){
    for(let i=0;i<58;i++){
      const x=-6.17+(i*.65+t*(1.18+i%4*.13))%12.34;
      const z=crossing.start+.16+(i*47%102)/100;
      const w=.10+(i%4)*.071;
      top(x,-.151,z,w,.020,i%3===0?0x6793a3:0x517d93,.78+i%3*.13);
    }
    if(state.bridgeBuilt){
      const length=crossing.end-crossing.start+.34;
      for(let i=0;i<5;i++)block(-.74+i*.299,.022,crossing.start-.17,.277,.10,length,0x8b6a51,.87+i%3*.09);
      for(const z of [crossing.start+.27,crossing.end-.24])block(-.76,.13,z,1.52,.033,.11,0x564941);
    }else if(!state.hasPlank){
      const [x,z]=plank;
      block(x-.56,.019,z-.15,1.12,.09,.29,0x977450,1,-.38);
      block(x-.45,.105,z-.09,.93,.010,.031,0xb69368,1,-.38);
    }
    pinnedWolf(state,t);
    if(state.armor==='cart' && Math.sin(t*5)>.02)crystal(cart.x+1.04,.62,cart.z+.65,.074,.162,0xf1dcb0,t*2);
    for(let i=0;i<118;i++){
      const x=-6.1+(i*199%1213)/100,z=-5.7+(i*133%1219)/100;
      const y=.08+(1-(i*.31+t*(1.2+i%5*.08))%1)*3.25;
      triangle([x,y,z],[x+.015,y,z],[x+.11,y+.26,z-.062],0xa4bec9,.73+i%4*.085);
    }
  }
  return {scenery,action,wolfLimb,wolfHead};
}

'use strict';

const sluiceLayout={
  bounds:{left:-5.55,right:5.55,near:-3.68,far:4.77},
  riverHalf:.58,raftLength:1.62,raftSpeed:1.86,raftStart:-5.12,raftEnd:5.70,
  west:[-5.52,1.86],chest:[3.94,-2.14],shortcut:[3.80,3.88],boss:[3.07,-.16]
};
const sluiceBossHP=70;
const sluiceDescription='Track creatures and discover hidden trails by scent.';

function newSluiceBoss(){
  const [x,z]=sluiceLayout.boss;
  return {x,z,hp:sluiceBossHP,phase:'dormant',elapsed:0,yaw:-1.1,walking:false,
    motionAt:0,slashAt:1.45,spiderAt:1.82,destination:null,tell:null,wave:null,
    spiders:[],potions:[],spidersDefeated:0,spawned:0};
}
function sluiceInteraction(){
  const boss=state.sluiceBoss;
  if(state.drowningAt!==null||!['dormant','battle','defeated'].includes(boss.phase)||state.sluiceEnding!==null)return [];
  const potion=boss.potions.findIndex(drop=>near([drop.x,drop.z],.72));
  if(potion>=0)return ['sluicePotion','Potion · Pick up',potion];
  if(near(sluiceLayout.chest,1.43)){
    if(boss.phase==='dormant')return ['sluiceChest','Large Chest · Open'];
    if(boss.phase==='defeated'&&!state.scentUnlocked)return ['sluiceScent','Scent · Take'];
  }
  if(near(sluiceLayout.shortcut,1.18))return ['info',state.scentUnlocked?'Shortcut stairs':'The shortcut is locked'];
  return [];
}
function sluiceAction(target,index){
  const boss=state.sluiceBoss;
  if(target==='sluiceChest'){
    boss.phase='emerging';
    boss.elapsed=0;
    boss.blast={x:player.x,z:player.z};
    Object.assign(player,{fx:1,fz:0,walking:false,platform:null,air:null,attack:0,bowShot:null,punch:null,knifeSwing:null,lunge:null,guard:0});
    state.arrow=null;
    sound('sluiceBlast');
  }else if(target==='sluiceScent'){
    state.scentUnlocked=true;
    awardMillItem({id:'scent',name:'Scent',detail:sluiceDescription},false);
  }else if(target==='sluicePotion'){
    boss.potions.splice(index,1);
    state.potion++;
    awardMillItem({id:'potion',name:'Potion',detail:'Restores up to 10 HP.'},false);
  }else strike(false);
}
function sluiceBossFighting(){return state.room==='millSluice'&&state.sluiceBoss.phase==='battle';}
function sluiceLocksControls(){
  return state.room==='millSluice'&&(state.drowningAt!==null||state.sluiceEnding!==null||
    ['emerging','sinking'].includes(state.sluiceBoss.phase));
}
function sluiceBossHit(damage){
  const boss=state.sluiceBoss;
  if(!sluiceBossFighting())return false;
  boss.hp=Math.max(0,boss.hp-damage);
  boss.hitUntil=turnTime+.15;
  sound('wolfHit');
  if(boss.hp===0){
    Object.assign(boss,{phase:'lastWords',walking:false,tell:null,wave:null,spiders:[]});
    state.arrow=null;
    Object.assign(player,{height:0,walking:false,air:null,platform:null,lunge:null,attack:0,bowShot:null,knifeSwing:null,punch:null,guard:0});
    if(Math.abs(player.x)<sluiceLayout.riverHalf)player.x=Math.sign(player.x||-1)*.72;
    dialogue([['Giant Werewolf','You are stronger than I thought.'],
      ['Giant Werewolf','If you are to return, you must defeat the emperor. Take this.']]);
  }
  return true;
}
function advanceSluiceDialogue(){
  if(state.room!=='millSluice'||state.dialogue.length)return;
  const boss=state.sluiceBoss;
  if(boss.phase==='challenge'){
    boss.phase='battle';
    boss.elapsed=0;
  }else if(boss.phase==='lastWords'){
    boss.phase='sinking';
    boss.elapsed=0;
    sound('chest');
  }
}
function restartSluice(){
  if(state.sluiceBoss.phase!=='defeated')state.sluiceBoss=newSluiceBoss();
  state.raftZ=sluiceLayout.raftStart;
  state.drowningAt=null;
  enterRoom('millSluice');
  state.hurtUntil=turnTime+.65;
}
function overSluiceRaft(z,raftZ=state.raftZ){
  return Math.abs(z-raftZ)<=sluiceLayout.raftLength*.5-.045;
}
function advanceSluiceRaft(dt){
  const {riverHalf,raftStart,raftEnd,raftSpeed,bounds}=sluiceLayout;
  const riding=!player.air&&Math.abs(player.x)<riverHalf&&overSluiceRaft(player.z);
  const nextZ=state.raftZ+dt*raftSpeed;
  state.raftZ=nextZ>=raftEnd?raftStart:nextZ;
  if(riding)player.z=Math.min(bounds.far,player.z+dt*raftSpeed);
  if(!player.air&&Math.abs(player.x)<riverHalf&&!overSluiceRaft(player.z)){
    state.drowningAt=turnTime;
    state.hp=0;
    player.walking=false;
    player.lunge=null;
    player.attack=0;
    player.punch=null;
    player.knifeSwing=null;
    player.bowShot=null;
    state.arrow=null;
    syncHud();
    sound('sluiceSplash');
    return false;
  }
  return true;
}
function advanceSluiceSpecial(dt){
  const boss=state.sluiceBoss;
  if(state.sluiceEnding!==null){
    if(turnTime-state.sluiceEnding>=1.95)setMode('chapterEnd');
  }else if(state.drowningAt!==null){
    const age=turnTime-state.drowningAt;
    player.height=-Math.min(1.85,age*2.75);
    if(age>=.78){
      state.hp=maxHP();
      restartSluice();
    }
  }else if(boss.phase==='emerging'){
    boss.elapsed+=dt;
    const travel=Math.min(1,boss.elapsed/.49);
    const ease=1-(1-travel)**2;
    player.x=boss.blast.x+(-3.26-boss.blast.x)*ease;
    player.z=boss.blast.z+(1.11-boss.blast.z)*ease;
    player.height=Math.sin(travel*Math.PI)*1.46;
    if(boss.elapsed>=1.43){
      boss.phase='challenge';
      player.height=0;
      dialogue([['Giant Werewolf','You betrayed the clan and you must die for this.']]);
    }
  }else if(boss.phase==='sinking'){
    boss.elapsed+=dt;
    if(boss.elapsed>=1.20)boss.phase='defeated';
  }
}
function advanceSluiceBattle(dt){
  const boss=state.sluiceBoss;
  boss.elapsed+=dt;
  if(boss.elapsed>=boss.spiderAt){
    boss.spiderAt=boss.elapsed+4.20;
    if(boss.spiders.filter(spider=>spider.hp>0).length<3){
      const left=boss.spawned++%2===0;
      const [spider]=createMillSpiders([left?[-4.39,-1.78]:[4.58,1.66]]);
      spider.bank=left?-1:1;
      boss.spiders.push(spider);
    }
    boss.spiders=boss.spiders.filter(spider=>spider.hp>0||turnTime-spider.deadAt<.85);
  }
  if(boss.tell&&boss.elapsed>=boss.tell.release){
    boss.wave={...boss.tell,life:2.45};
    boss.tell=null;
    boss.slashAt=boss.elapsed+2.65+Math.random()*.55;
    sound('blade');
  }
  if(boss.wave){
    const wave=boss.wave;
    wave.x+=wave.dx*dt*6.85;
    wave.z+=wave.dz*dt*6.85;
    wave.life-=dt;
    const dx=player.x-wave.x,dz=player.z-wave.z;
    if(player.height<.64&&turnTime>=state.hurtUntil&&Math.abs(dx*wave.dx+dz*wave.dz)<.37&&
      Math.abs(dx*wave.dz-dz*wave.dx)<.79){
      boss.wave=null;
      if(hurtTraveler(5,restartSluice))return;
    }else if(wave.life<=0||Math.abs(wave.x)>6.1||wave.z<-4.25||wave.z>5.08)boss.wave=null;
  }
  if(!boss.tell&&boss.elapsed>=boss.slashAt){
    const dx=player.x-boss.x,dz=player.z-boss.z,dist=Math.hypot(dx,dz)||1;
    boss.yaw=Math.atan2(dx,dz);
    boss.tell={x:boss.x,z:boss.z,dx:dx/dist,dz:dz/dist,release:boss.elapsed+.70};
    boss.walking=false;
    sound('sluiceTell');
  }
  if(!boss.tell){
    if(boss.elapsed>=boss.motionAt){
      boss.motionAt=boss.elapsed+.81+Math.random()*.54;
      boss.destination=[1.75+Math.random()*2.75,-.89+Math.random()*3.54];
    }
    const [x,z]=boss.destination;
    const dx=x-boss.x,dz=z-boss.z,dist=Math.hypot(dx,dz);
    boss.walking=dist>.11;
    if(boss.walking){
      boss.yaw=Math.atan2(dx,dz);
      const pace=Math.min(dist,dt*1.43);
      boss.x+=dx/dist*pace;
      boss.z+=dz/dist*pace;
    }
  }
  advanceMillSpiders(dt);
}
function advanceMillSluice(dt){
  if(!advanceSluiceRaft(dt))return;
  if(sluiceBossFighting())advanceSluiceBattle(dt);
  if(!player.air&&player.fx<0&&player.x<=-5.48&&Math.abs(player.z-sluiceLayout.west[1])<.57){
    enterRoom('millStorage');
  }else if(!player.air&&player.fz<0&&state.scentUnlocked&&
    Math.abs(player.x-sluiceLayout.shortcut[0])<.66&&Math.abs(player.z-(sluiceLayout.shortcut[1]+.48))<.12){
    state.sluiceEnding=turnTime;
    player.walking=false;
    sound('storageReveal');
  }
}

function scentMark(point,quad){
  for(const offset of [-.092,.092])for(let i=0;i<10;i++){
    const a=i/10,b=(i+1)/10;
    const p=(t,side)=>point((t-.5)*.54+offset+Math.sin(t*2*Math.PI)*.048+side*.021,(t-.5)*.46,0);
    quad(p(a,-1),p(b,-1),p(b,1),p(a,1),i%3===1?0xc3f0db:0x78d2bb);
  }
}

function createMillSluiceArt({block,top,oval,triangle,quad,crystal,chest,random,drawSpiders,wolfLimb,wolfHead}){
  const {riverHalf:half,raftLength,west,shortcut}=sluiceLayout;
  const box=(x,y,z,w,h,d,color,shade=1)=>block(x-w/2,y,z-d/2,w,h,d,color,shade);
  function scenery(){
    for(const side of [-1,1]){
      const x=side<0?-5.98:half,w=5.98-half;
      for(let row=0;row<18;row++){
        const z=-4.22+row*.51;
        top(x,0,z,w,.489,side<0?0x585d60:0x615c61,.75+random()*.30);
        for(let j=0;j<6;j++)top(x+j*.995+row%2*.29,.001,z,.023,.485,0x42454c);
      }
      box(side*(half+.08),-.47,.27,.16,.527,9.10,0x84918c);
      const start=side<0?-6:half+.02,end=side<0?-half-.02:6;
      for(let row=0;row<6;row++)for(let x=start;x<end;x+=.675)
        block(x,row*.415,-4.22,Math.min(.644,end-x),.391,.39,0x59616a,.79+random()*.30);
      const spans=side<0?[[-4.22,west[1]-.78],[west[1]+.78,4.88]]:[[-4.22,4.88]];
      for(const [a,b] of spans)box(side*5.86,0,(a+b)/2,.27,2.07,b-a,0x505663);
      box(side*3.29,.048,5.0,5.44,.22,.25,0x47535a);
      for(const z of [-3.47,-.76,3.49])box(side*5.73,.019,z,.30,2.20,.34,0x6a6567);
      box(side*2.56,1.56,-3.67,.18,.23,.19,side<0?0xbad0a1:0xefd092);
      box(side*2.56,1.49,-3.67,.28,.078,.24,0x615649);
    }
    box(-5.72,.012,west[1],.30,.040,1.46,0x889089);
    for(const z of [west[1]-.78,west[1]+.78])box(-5.79,.014,z,.28,2.03,.17,0x74797e);
    box(-5.79,1.94,west[1],.26,.21,1.72,0x74797e);
    box(0,2.13,-3.99,1.42,.42,.47,0x55616a);
    for(const x of [-.66,.66])box(x,-.25,-3.97,.18,2.55,.35,0x687477);
    box(0,-.68,.36,1.20,.17,11.72,0x242b37);
    for(const x of [shortcut[0]-.90,shortcut[0]+.90])box(x,.032,shortcut[1],.105,.053,1.52,0x8c8376);
  }
  function water(state,t){
    top(-half,-.36,-5.35,2*half,11.21,0x324f64);
    for(let i=0;i<39;i++){
      const x=-half+.04+(i*67%93)/100,z=-5.16+(i*.437+t*(1.7+i%3*.15))%10.5;
      const len=.16+(i%5)*.113,w=.018+(i%3)*.029;
      top(x,-.351+(i%3)*.004,z,w,len,i%3?0x548088:0x9bc3af,.77+i%4*.085);
    }
    if(state.drowningAt!==null){
      const age=state.playTime-state.drowningAt;
      for(let i=0;i<11;i++){
        const a=i*2.4,x=state.player.x+Math.sin(a)*age*.49,z=state.player.z+Math.cos(a)*age*.59;
        const y=-.31+Math.sin(Math.min(1,age*2.1)*Math.PI)*(.20+i%4*.087);
        triangle([x-.05,y,z],[x+.047,y,z],[x,y+.088,z],0xb4d5cd,.95,Math.max(.12,1-age));
      }
    }
    for(let i=0;i<5;i++){
      const x=-half+i*.231;
      box(x+.114,-.212,state.raftZ,.220,.189,raftLength,0x8a674a,.79+i%3*.12);
    }
    for(const z of [state.raftZ-.57,state.raftZ+.56])box(0,-.022,z,2*half,.028,.088,0xb8a384);
    for(const side of [-1,1])for(let i=0;i<5;i++){
      const drift=(t*2.6+i*.20)%1,x=side*(half*.32+drift*.37);
      const z=state.raftZ-raftLength*.49-drift*.88;
      triangle([x,-.332,z],[x+side*.083,-.334,z+.15],[x+side*.034,-.333,z+.30],
        0xb0cebf,1,.84-drift*.72);
    }
  }
  function werewolf(b,t){
    if(['dormant','defeated'].includes(b.phase))return;
    const appearing=b.phase==='emerging',sinking=b.phase==='sinking';
    if(appearing&&b.elapsed<.30)return;
    const rise=appearing?Math.min(1,(b.elapsed-.30)/1.13):1;
    const sink=sinking?Math.min(1,b.elapsed/1.20):0;
    const ethereal=appearing&&rise<.93||sinking;
    const opacity=appearing?Math.min(1,.22+rise*.95):sinking?Math.max(.06,.92-sink*.89):1;
    const gait=b.walking?Math.sin(b.elapsed*10):0,breath=Math.sin(t*3.7)*.033;
    const cos=Math.cos(b.yaw),sin=Math.sin(b.yaw);
    const p=(x,y,z)=>[b.x+x*cos+z*sin,y+breath-(1-rise)*1.68-sink*1.88,b.z-x*sin+z*cos];
    const fur=ethereal?0x86c6cf:0x666571;
    const coat=ethereal?0xa0dccf:0x82808b;
    const dark=ethereal?0x629ba9:0x474653;
    const limb=(a,b,w1,w2,d,color)=>wolfLimb(p(...a),p(...b),w1,w2,d,color,opacity);
    if(!ethereal)oval(b.x,.009,b.z,.68,.39,0x35343e,12);
    for(const side of [-1,1]){
      const kick=gait*side*.24;
      limb([side*.24,.94,-.014],[side*.36,.50,.17+kick],.23,.145,.135,dark);
      limb([side*.36,.50,.17+kick],[side*.37,.15,.03+kick],.151,.10,.09,fur);
      limb([side*.37,.115,.025+kick],[side*.36,.09,.235+kick],.121,.139,.062,fur);
    }
    limb([0,.85,-.045],[0,1.25,-.015],.31,.38,.22,dark);
    limb([0,1.11,-.029],[0,1.71,.13],.35,.59,.28,fur);
    limb([0,1.48,-.092],[0,1.72,.28],.52,.37,.202,coat);
    for(const side of [-1,1]){
      const windup=b.tell&&side===1?1:0,follow=b.wave&&b.wave.life>2.25&&side===1?1:0;
      const elbow=[side*(.69+windup*.19),1.18+windup*.53,.24-windup*.29-gait*side*.13];
      const paw=[side*(.60+windup*.29-follow*.35),.78+windup*.94+follow*.35,.49-windup*.61+follow*.32];
      limb([side*.45,1.64,.07],elbow,.251,.181,.148,fur);
      limb(elbow,paw,.185,.128,.096,coat);
      for(let i=-1;i<=1;i++){
        const x=paw[0]+i*.063,y=paw[1]-.049,z=paw[2]+.074;
        triangle(p(x-.027,y,z),p(x+.024,y,z),p(x+.004,y-.15,z+.065),ethereal?0xd0eee3:0xddceb5,1,opacity);
      }
      for(let i=0;i<3;i++){
        const x=side*(.39+i*.09);
        triangle(p(x,1.72-i*.096,.13),p(x+side*.17,1.70-i*.092,.13),
          p(x+side*.20,1.38-i*.093,.12),dark,.93,opacity);
      }
    }
    const [hx,hy,hz]=p(0,1.90,.25);
    if(!ethereal)wolfHead(hx,hy,hz,b.yaw,true,b.tell?1:.11);
    else {
      limb([0,1.81,.15],[0,1.96,.32],.155,.212,.138,coat);
      limb([0,1.92,.32],[0,1.82,.58],.139,.077,.053,0xc5e7db);
      limb([0,1.77,.30],[0,1.71,.52],.105,.07,.04,fur);
      for(const side of [-1,1]){
        triangle(p(side*.07,2.05,.15),p(side*.218,2.00,.23),p(side*.153,2.31,.13),coat,1,opacity);
        triangle(p(side*.159,1.98,.39),p(side*.062,1.95,.422),p(side*.105,1.915,.441),0xeaf6ce,1.35,opacity);
      }
    }
  }
  function action(state,t){
    const b=state.sluiceBoss;
    water(state,t);
    const [x,z]=sluiceLayout.chest;
    chest(x,z,b.phase==='defeated'||b.phase==='sinking');
    if(b.phase==='defeated'&&!state.scentUnlocked){
      crystal(x,.79+Math.sin(t*5)*.045,z,.11,.26,0xace8bd,t*1.6);
    }
    const [sx,sz]=shortcut;
    if(!state.scentUnlocked){
      box(sx,.012,sz,1.70,.073,1.46,0x81715e);
      for(const v of [-.46,.46])box(sx,.084,sz+v,1.70,.024,.097,0x555465);
      box(sx,.093,sz-.17,.22,.037,.18,0x9c855f);
    }else{
      top(sx-.84,.012,sz-.70,1.68,1.40,0x252731);
      for(let i=0;i<5;i++)top(sx-.79,.016+i*.0007,sz+.55-i*.249,1.58,.102,0x929191,1-i*.148);
    }
    werewolf(b,t);
    if(b.tell){
      const {x,z,dx,dz}=b.tell;
      const glow=.46+.41*Math.sin(t*21)**2;
      for(let i=1;i<9;i++){
        const s=i*.61,px=x+dx*s,pz=z+dz*s;
        if(Math.abs(px)>5.75||pz>4.90||pz<-4.14)break;
        const y=Math.abs(px)<half?-.28:.028;
        triangle([px-dz*.137,y,pz+dx*.137],[px+dz*.137,y,pz-dx*.137],
          [px+dx*.28,y,pz+dz*.28],0xf6ae76,1.06,glow);
      }
    }
    if(b.wave){
      const {x,z,dx,dz}=b.wave;
      for(let i=0;i<7;i++){
        const a=(i/7-.5)*1.8,b=((i+1)/7-.5)*1.8;
        const p=(u,h)=>[x+dx*(.21-u*u*.44)+dz*u,h,z+dz*(.21-u*u*.44)-dx*u];
        quad(p(a,.13),p(b,.13),p(b,.71-Math.abs(b)*.35),p(a,.71-Math.abs(a)*.35),0x9cdef0,1.15,.74);
      }
    }
    if(b.phase==='emerging'&&b.elapsed<.53){
      const v=b.elapsed/.53;
      for(let i=0;i<17;i++){
        const a=i*2.40,px=x+Math.cos(a)*v*(.81+i%5*.63),pz=z+Math.sin(a)*v*(.70+i%4*.69);
        const y=.40+v*(.36+i%5*.21);
        triangle([px-.075,y,pz],[px+.088,y,pz],[px+.024,y+.22,pz],0xcae4cd,1.1,1-v);
      }
    }
    drawSpiders(b.spiders,state.playTime);
    for(const {x,z} of b.potions){
      const y=.13+.036*Math.sin(t*4.9);
      box(x,y,z,.225,.25,.17,0xb35a56);
      box(x,y+.23,z,.115,.08,.10,0xc2a37d);
    }
  }
  return {scenery,action};
}

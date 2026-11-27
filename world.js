'use strict';

// Fixed frontal camera shared by the WebGL and software renderers.
const camera = {
  y: 17.7, z: 23.6, down: .6, forward: .8,
  scaleX: 3.8, scaleY: 5.0667, offsetY: -.045
};

const yardCamera = {
  y: 19.5, z: 26.0, down: .6, forward: .8,
  scaleX: 4.0986, scaleY: 5.4648, offsetY: -.0806
};

const neutralJump=[0,0,0,0,0,0,0,0,0];

// Phase, thigh and shin angles per leg, upper and lower arm angles per side, torso lean.
const jumpFrames=[
  [0,...neutralJump],
  [.09, .60,-.66, .41,-.54, -.62,-.31, -.52,-.26, .30],
  [.28,-.34, .14, .64,-.60, -.59,-.24, 1.12,1.56,-.16],
  [.54,1.12,-.73, .62,-1.22,-.57,.37, .86,1.82, .18],
  [.73, .71,-.58, .31,-.95,-.40,.52, .54,1.49, .12],
  [.90, .30,-.20,-.24,-.51, .21,.92,-.38, .45, .10],
  [1,   .18,-.25, .08,-.19, .37,.19, .34, .58, .15]
];
const landingPose=[.79,-.84,.69,-.77,.42,.99,.30,.88,.33];
function leapPose(p) {
  if(p.air){
    const phase=p.air.fall ? .73+.27*(1-p.height/Math.max(.01,p.air.base)) : p.air.progress??0;
    const next=Math.max(1,jumpFrames.findIndex(([at])=>phase<=at));
    const [start,...from]=jumpFrames[next-1], [end,...to]=jumpFrames[next];
    const ratio=Math.min(1,Math.max(0,(phase-start)/(end-start)));
    return from.map((value,i)=>value+(to[i]-value)*ratio);
  }
  const elapsed=1-p.landing;
  const bend=elapsed<.2 ? .36+elapsed*3.2 : ((1-elapsed)/.8)**1.35;
  return landingPose.map(angle=>angle*bend);
}
// Time, elbow, wrist, blade heading, then hip drop, drive, sway, twist, and pitch.
const daggerFrames=[
  [0,    [.30,.773,.03],[ .31,.640,.077], .64, [0,0,0,0,0]],
  [.064, [.23,.895,.22],[-.195,.919,.264],-1.60, [.113,-.045,.040,.39,-.065]],
  [.115, [.37,.913,.296],[ .120,.963,.547],-.02, [.082,.113,-.015,-.24,.27]],
  [.168, [.465,.866,.16],[ .663,.831,.307], 1.37, [.109,.146,-.035,-.58,.34]],
  [.222, [.394,.798,.03],[ .475,.749,.132], 1.23, [.055,.075,-.017,-.25,.14]],
  [.280, [.30,.773,.03],[ .31,.640,.077], .64, [0,0,0,0,0]]
];
function daggerPose(elapsed){
  const index=daggerFrames.findIndex(([time])=>elapsed<=time);
  const next=index<0?daggerFrames.length-1:Math.max(1,index);
  const [start,elbow,hand,heading,body]=daggerFrames[next-1];
  const [end,nextElbow,nextHand,nextHeading,nextBody]=daggerFrames[next];
  const f=Math.max(0,Math.min(1,(elapsed-start)/(end-start)));
  const blend=(a,b)=>a.map((v,i)=>v+(b[i]-v)*f);
  return {elbow:blend(elbow,nextElbow),hand:blend(hand,nextHand),
    heading:heading+(nextHeading-heading)*f,body:blend(body,nextBody)};
}

// Time, striking elbow and knuckles, guarding elbow and hand, then body and stance.
const punchFrames=[
  [0,    [.27,.76,.01],[.29,.62,.01],[-.27,.76,.01],[-.29,.62,.01],[0,0,0,0,0,.055]],
  [.056, [.34,.82,-.13],[.29,.91,.09],[-.30,.82,.07],[-.20,.98,.24],[.11,-.06,.038,.44,-.08,.15]],
  [.107, [.28,.97,.25],[.22,1.07,.54],[-.28,.82,.01],[-.20,.89,.23],[.072,.145,-.030,-.43,.30,.15]],
  [.133, [.25,.97,.28],[.19,1.07,.58],[-.29,.79,-.04],[-.25,.84,.19],[.068,.160,-.035,-.49,.32,.15]],
  [.198, [.33,.80,.13],[.28,.86,.32],[-.30,.79,.02],[-.24,.83,.20],[.084,.058,-.018,-.14,.12,.13]],
  [.28,  [.27,.76,.01],[.29,.62,.01],[-.27,.76,.01],[-.29,.62,.01],[0,0,0,0,0,.055]]
];
// The striking-side shoulder drives forward while the forearm stays tucked.
const shoulderFrames=[
  [0,    [.27,.76,.01],[.29,.62,.01],[-.27,.76,.01],[-.29,.62,.01],[0,0,0,0,0,.055]],
  [.065, [.30,.80,-.04],[.18,.94,.19],[-.32,.78,.02],[-.26,.91,.18],[.145,-.10,.038,.38,-.14,.15]],
  [.137, [.28,.82,.17],[.11,.96,.30],[-.29,.76,-.13],[-.24,.80,-.03],[.138,.225,-.045,-.46,.46,.19]],
  [.215, [.25,.83,.19],[.09,.98,.33],[-.31,.76,-.14],[-.27,.80,-.04],[.132,.235,-.053,-.58,.50,.20]],
  [.282, [.30,.78,.10],[.22,.84,.18],[-.28,.76,-.04],[-.26,.75,.11],[.088,.097,-.016,-.20,.18,.14]],
  [.34,  [.27,.76,.01],[.29,.62,.01],[-.27,.76,.01],[-.29,.62,.01],[0,0,0,0,0,.055]]
];
// Bring the lead forearm in front of the face and keep the rear fist at the cheek.
const guardFrame=[
  [.203,.970,.262],[-.034,1.329,.308],[-.207,.946,.142],[-.132,1.287,.241],
  [.101,-.026,.005,.155,-.075]
];
function blendArms(from,to,amount){
  const [elbow,hand,guardElbow,guardHand,body]=from.map((values,i)=>
    values.map((value,j)=>value+(to[i][j]-value)*amount));
  return {elbow,hand,guardElbow,guardHand,body};
}
function armPose(frames,elapsed){
  const index=frames.findIndex(([time])=>elapsed<=time);
  const next=index<0?frames.length-1:Math.max(1,index);
  const [start,...from]=frames[next-1], [end,...to]=frames[next];
  const phase=Math.max(0,Math.min(1,(elapsed-start)/(end-start)));
  return blendArms(from,to,phase*phase*(3-2*phase));
}

function sweepPoint(transform,body,air){
  const [drop,drive,sway,turn,pitch]=body;
  const rootWeight=air ? .28 : 1;
  const sin=Math.sin(pitch),cos=Math.cos(pitch);
  return (x,y,z)=>{
    const torso=Math.max(0,Math.min(1,(y-.54)/.35));
    const twist=turn*torso,a=Math.cos(twist),b=Math.sin(twist);
    const h=Math.max(0,y-.53);
    return transform(x*a+z*b+sway*rootWeight,y-drop*rootWeight-h*(1-cos),
      z*a-x*b+drive*rootWeight+h*sin);
  };
}

function bladePoint(point,hand,heading,length,side=0,rise=0){
  const [x,y,z]=hand;
  return point(x+Math.sin(heading)*length+Math.cos(heading)*side,
    y+rise+length*.11,z+Math.cos(heading)*length-Math.sin(heading)*side);
}

function strawSwordSegment(player,swing,time){
  const pose=daggerPose(time);
  const jumping=player.air||player.landing>0;
  const lean=jumping?leapPose(player)[8]:0;
  const point=sweepPoint((x,y,z)=>{
    const depth=z+Math.max(0,y-.526)*lean;
    return [player.x+x*travelerWidth*swing.fz+depth*swing.fx,0,player.z-x*travelerWidth*swing.fx+depth*swing.fz];
  },pose.body,jumping);
  return [
    bladePoint(point,pose.hand,pose.heading,.083),
    bladePoint(point,pose.hand,pose.heading,strawSwordTip,.012,.009)
  ];
}

function createInnRenderer(canvas) {
  const gl = canvas.getContext('webgl', {antialias:true, alpha:false});
  let software = gl ? null : createSoftwareInn(canvas);
  const baseWidth=canvas.width,baseHeight=canvas.height;
  const scaleScene4=canvas.dataset?.highDetail==='scene4';
  const vertexSource = `
    attribute vec3 position, pigment;
    varying vec3 color;
    varying mediump float coverage;
    uniform float ember, outside;
    uniform vec4 view;
    uniform float offsetY;
    void main() {
      float y = position.y - view.x;
      float z = position.z - view.y;
      float d = -${camera.down}*y - ${camera.forward}*z;
      vec2 clip = vec2(position.x*view.z,
                       (${camera.forward}*y - ${camera.down}*z)*view.w + d*offsetY);
      gl_Position = vec4(clip, d - 1., d);
      vec3 fire = position - vec3(0.,.6,-3.32);
      float warmth = 1.0 / (1.0 + dot(fire,fire)*.31);
      float windowLight = max(0.,1.-distance(position,vec3(-3.6,1.3,-3.8))*.33)
                        + max(0.,1.-distance(position,vec3(3.7,1.4,-3.9))*.30);
      float encoded = -pigment.r;
      coverage = pigment.r < 0. ? floor(encoded)/16. : 1.;
      vec3 surface = vec3(pigment.r < 0. ? fract(encoded)*2. : pigment.r,pigment.gb);
      color = surface*(vec3(.78,.82,.95) + warmth*vec3(.91*ember,.36*ember,.035))
        + windowLight*vec3(.024,.063,.105);
      color = mix(color, surface*vec3(.76,.87,1.07), outside);
    }`;
  const fragmentSource = `
    precision mediump float;
    varying vec3 color;
    varying mediump float coverage;
    void main() {
      if (coverage < .999) {
        float threshold = mod(mod(floor(gl_FragCoord.x),16.)*5. + mod(floor(gl_FragCoord.y),16.)*9.,16.);
        if (threshold + .5 >= coverage*16.) discard;
      }
      gl_FragColor = vec4(color,1.);
    }`;
  let position, pigment, ember, view, offsetY, outside, staticBuffer, dynamicBuffer;
  if (gl) {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragmentSource]]) {
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    position=gl.getAttribLocation(program,'position');
    pigment=gl.getAttribLocation(program,'pigment');
    ember=gl.getUniformLocation(program,'ember');
    view=gl.getUniformLocation(program,'view');
    offsetY=gl.getUniformLocation(program,'offsetY');
    outside=gl.getUniformLocation(program,'outside');
    gl.enableVertexAttribArray(position);
    gl.enableVertexAttribArray(pigment);
    staticBuffer=gl.createBuffer();
    dynamicBuffer=gl.createBuffer();
  }
  let vertices=[];
  let seed=42930;
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const palette=new Map();
  function rgb(hex) {
    if (!palette.has(hex)) palette.set(hex,[hex>>16&255,hex>>8&255,hex&255].map(v=>v/255));
    return palette.get(hex);
  }
  function triangle(a,b,c,color,shade=1,opacity=1) {
    const [r,g,bl]=rgb(color).map(v=>v*shade);
    // Translucent meshes pack stipple coverage alongside red without changing the vertex layout.
    const red=opacity<1 ? -(Math.round(opacity*16)+Math.min(1.8,r)*.5) : r;
    for (const [x,y,z] of [a,b,c]) vertices.push(x,y,z,red,g,bl);
  }
  function quad(a,b,c,d,color,s=1,opacity=1) {
    triangle(a,b,c,color,s,opacity);
    triangle(a,c,d,color,s*.971,opacity);
  }
  function top(x,y,z,w,d,color,s=1) {
    quad([x,y,z],[x+w,y,z],[x+w,y,z+d],[x,y,z+d],color,s);
  }
  function block(x,y,z,w,h,d,color,shade=1,angle=0) {
    const cs=Math.cos(angle), sn=Math.sin(angle);
    function point(a,b,c) {
      const dx=a-w/2,dz=c-d/2;
      return [x+w/2+dx*cs+dz*sn,y+b,z+d/2+dz*cs-dx*sn];
    }
    const a=point(0,0,0),b=point(w,0,0),c=point(w,0,d),e=point(0,0,d);
    const A=point(0,h,0),B=point(w,h,0),C=point(w,h,d),E=point(0,h,d);
    quad(A,B,C,E,color,shade*1.14);
    quad(e,c,C,E,color,shade*.89);
    quad(b,c,C,B,color,shade*.71);
    quad(a,e,E,A,color,shade*.76);
    quad(a,b,B,A,color,shade*.60);
    quad(a,b,c,e,color,shade*.52);
  }
  function oval(x,y,z,rx,rz,color,n=12) {
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n,b=(i+1)*2*Math.PI/n;
      triangle([x,y,z],[x+Math.cos(a)*rx,y,z+Math.sin(a)*rz],
        [x+Math.cos(b)*rx,y,z+Math.sin(b)*rz],color);
    }
  }
  function crystal(x,y,z,r,h,color,angle=0) {
    const count=5;
    for(let i=0;i<count;i++) {
      const p=i*2*Math.PI/count+angle,q=(i+1)*2*Math.PI/count+angle;
      const a=[x+Math.cos(p)*r,y+h*.45,z+Math.sin(p)*r];
      const b=[x+Math.cos(q)*r,y+h*.45,z+Math.sin(q)*r];
      triangle(a,b,[x,y+h,z],color,.76+i*.09);
      triangle(a,b,[x,y,z],color,.66+i*.06);
    }
  }
  // Floorboards and their split ends, grooves and burnished grain.
  block(-6.13,-.31,-4.23,12.26,.29,9.5,0x33241c);
  for(let row=0;row<19;row++) {
    const z=-4.2+row*.49;
    for(let i=-1;i<6;i++){
      const left=-6+i*2.63+(row%3)*.86;
      const x=Math.max(-6,left),w=Math.min(6,left+2.60)-x;
      if(w<.05)continue;
      const shade=.71+random()*.43;
      top(x,0,z,w,.465,0x654936,shade);
      top(x,.002,z+.037,w,.019,0x987557,shade*.87);
      for(let j=0;j<5;j++){
        const length=w*(.16+random()*.58),start=x+random()*(w-length);
        top(start,.004,z+.075+random()*.35,length,.012+random()*.014,0x332b2a,.70+random()*.53);
      }
      top(x+.045,.005,z+.26,.044,.05,0x3f302a);
    }
  }
  // Back wall and matching timber-and-plaster side walls.
  function sideWalls(x,y,z,w,h,d,color,shade=1) {
    block(x,y,z,w,h,d,color,shade);
    block(-x-w,y,z,w,h,d,color,shade);
  }
  block(-6,0,-4.43,12,3.35,.22,0x5a5045);
  sideWalls(-6.2,0,-4.43,.24,2.98,9.3,0x49433b);
  // Irregular stone courses and worn faces above the oak wainscot.
  function stoneFace(point,u,v,w,h,color) {
    const cut=.045+random()*.035;
    const a=point(u+cut,v),b=point(u+w-cut,v);
    const c=point(u+w,v+h*.62),d=point(u+w-cut,v+h);
    const e=point(u+cut,v+h),f=point(u,v+h*.66);
    const middle=point(u+w*.48,v+h*.54);
    const shade=.79+random()*.33;
    const rim=[a,b,c,d,e,f];
    for(let i=0;i<rim.length;i++){
      triangle(rim[i],rim[(i+1)%rim.length],middle,color,shade*(i<2?.87:1.02));
    }
    for(let i=0;i<3;i++){
      const start=u+.10+random()*(w-.24),y=v+h*(.29+random()*.43);
      triangle(point(start,y,.006),point(start+.07+random()*.07,y+.014,.006),
        point(start+.03,y+.039,.006),0x887867,shade*.81);
    }
  }
  for(let row=0;row<7;row++){
    const y=1.17+row*.28;
    for(let x=-5.84-(row%2)*.41;x<5.84;x+=.83){
      const left=Math.max(-5.84,x),width=Math.min(5.84,x+.81)-left;
      if(width>.30)stoneFace((u,v,o=0)=>[u,v,-4.196+o],left,y,width,.256,0x6b6258);
    }
    if(row===6)continue;
    for(let z=-4.16+(row%2)*.395;z<4.82;z+=.79){
      const width=Math.min(.765,4.82-z);
      if(width<.30)continue;
      for(const side of [-1,1]){
        stoneFace((u,v,o=0)=>[side*(5.944-o),v,u],z,y,width,.25,0x5a584f);
      }
    }
  }
  for(let i=0;i<9;i++) {
    const z=-4.18+i;
    sideWalls(-5.96,0,z,.036,1.03,.967,0x50382d,.9+random()*.3);
    sideWalls(-5.93,0,z,.10,3.05,.12,0x3d2b25);
  }
  for(let i=0;i<27;i++) {
    block(-5.94+i*.44,.02,-4.215,.416,1.04,.05,0x674637,.72+random()*.35);
  }
  for(const x of [-5.98,-4.73,-2.41,2.31,4.53,5.79]) {
    block(x,0,-4.20,.18,3.35,.17,0x392720);
    block(x+.036,0,-4.02,.027,3.35,.011,0x876347,.82);
  }
  for(const y of [.06,1.035,3.17]) {
    block(-6,y,-4.188,12,.16,.18,0x4a3326);
    sideWalls(-6,y+.16,-4.003,.17,.13,8.88,0x4a3326);
  }
  // Leaded panes with a cold view and stone sills.
  for(const x of [-3.67,3.64]) {
    block(x-.73,1.25,-4.193,1.46,1.67,.19,0x352c2e);
    block(x-.62,1.38,-3.998,1.24,1.39,.023,0x3b5d77);
    for(let j=0;j<4;j++) {
      block(x-.60+j*.302,1.39,-3.969,.292,1.36,.012,[0x3d5e7c,0x507895,0x38566f,0x466482][j]);
    }
    for(const y of [1.42,2.05,2.72]) block(x-.65,y,-3.95,1.30,.045,.027,0x292a35);
    block(x-.04,1.39,-3.94,.08,1.40,.04,0x312e32);
    block(x-.77,1.24,-4.02,1.54,.13,.39,0x887c70);
    for(const side of [-1,1]){
      block(x+side*.78-.056,1.37,-3.98,.112,1.36,.074,0x84796b);
      quad([x+side*.69,2.70,-3.94],[x+side*.87,2.70,-3.94],
        [x,3.10,-3.94],[x,2.99,-3.94],0x928371,.92);
      triangle([x,2.73,-3.961],[x+side*.65,2.73,-3.961],[x,2.99,-3.961],0x435f75);
    }
    for(let row=0;row<4;row++){
      const bottom=1.49+row*.29;
      quad([x-.55,bottom,-3.907],[x-.54,bottom+.025,-3.907],
        [x+.54,bottom+.265,-3.907],[x+.55,bottom+.24,-3.907],0x292f3c,.91);
      quad([x+.55,bottom,-3.906],[x+.54,bottom+.025,-3.906],
        [x-.54,bottom+.265,-3.906],[x-.55,bottom+.24,-3.906],0x292f3c,.91);
    }
  }
  // Masonry surrounds the black hearth.
  block(-1.48,0,-4.19,2.96,2.91,.48,0x393238);
  block(-.99,.08,-3.68,1.98,1.19,.033,0x170f12);
  for(let row=0;row<7;row++){
    const y=row*.394;
    for(let col=0;col<6;col++){
      if(row<3 && col>0 && col<5)continue;
      const x=-1.49+col*.497, offset=row%2===0?.03:0;
      const depth=.26+random()*.09;
      const shade=.68+random()*.34;
      block(x+offset,y,-3.68,.462,.366,depth,0x82716b,shade);
      stoneFace((u,v,o=0)=>[u,v,-3.676+depth+o],x+offset+.02,y+.026,.42,.31,0x80756c);
    }
  }
  for(let i=0;i<11;i++){
    const a=i*Math.PI/11+.019,b=(i+1)*Math.PI/11-.019;
    const arch=(theta,r)=>[Math.cos(theta)*r,.73+Math.sin(theta)*r*.68,-3.245];
    quad(arch(a,1.02),arch(b,1.02),arch(b,1.29),arch(a,1.29),0x9b826e,.84+random()*.21);
  }
  for(const side of [-1,1]){
    block(side*1.14-.13,.14,-3.45,.26,.65,.20,0x8e7868);
    block(side*1.14-.17,.15,-3.44,.34,.094,.23,0x76685e);
  }
  block(-1.54,1.66,-3.69,3.08,.17,.47,0x80736e);
  block(-1.57,.02,-3.83,3.14,.12,1.16,0x827069);
  block(-.73,.145,-3.35,1.44,.11,.40,0x513226,.79,.16);
  block(-.63,.21,-3.29,1.22,.11,.29,0x5d3724,.9,-.22);
  // Woven runner, medallion, individual fringe.
  top(-1.55,.013,-1.38,3.10,4.8,0x48272c);
  top(-1.45,.015,-1.28,2.9,4.6,0xa27a53);
  top(-1.38,.019,-1.21,2.76,4.46,0x642c32);
  top(-1.23,.021,-1.07,2.46,4.18,0x7f3d3e);
  for(let i=0;i<24;i++){
    const x=-1.51+i*.13;
    top(x,.014,3.42,.028,.11+random()*.13,0xb4966a);
    top(x,.014,-1.54,.025,.16,0xaf8e65);
  }
  for(const z of [-.55,1.02,2.59]){
    let y=.027;
    for(const [radius,color] of [[.81,0x44263b],[.70,0xc39359],[.59,0x793636],[.34,0xb79264],[.23,0x563143]]){
      y+=.003;
      quad([0,y,z-radius],[-radius,y,z],[0,y,z+radius],[radius,y,z],color);
    }
  }
  for(const x of [-1.30,1.18]){
    for(let i=0;i<29;i++)top(x,.024,-1.19+i*.154,.09,.06,0xb78350,.75+random()*.28);
  }
  for(let i=0;i<210;i++){
    const x=-1.18+random()*2.35,z=-1.04+random()*4.12;
    if([-.55,1.02,2.59].some(center=>Math.abs(x)+Math.abs(z-center)<.79))continue;
    top(x,.024,z,.027+random()*.08,.012,0x642d34,.94+random()*.23);
  }
  // Tables, benches, crockery and crate-side clutter.
  function table(x,z) {
    oval(x,.009,z,1.31,.64,0x3f2b26);
    for (const dx of [-.76,.68]) for(const dz of [-.35,.29]) {
      block(x+dx,0,z+dz,.14,.74,.14,0x6c4830);
    }
    block(x-1,.70,z-.53,2,.22,1.06,0x725038);
    for(let i=0;i<4;i++)block(x-.98,.915,z-.5+i*.255,1.94,.043,.244,0x8a6345,.79+random()*.28);
    block(x-.58,.959,z-.17,.22,.28,.24,0x8f8171);
    block(x+.38,.958,z+.03,.36,.055,.33,0xada18e);
    block(x+.48,1.009,z+.12,.16,.029,.16,0x594c43);
    block(x+.73,.959,z-.30,.09,.22,.09,0xb89964);
    crystal(x+.773,1.169,z-.253,.061,.12,0xe6984b,1);
  }
  function stool(x,z) {
    oval(x,.008,z,.46,.32,0x3f2b26);
    for(const dx of [-.23,.14])for(const dz of [-.22,.13])
      block(x+dx,0,z+dz,.1,.39,.1,0x795136);
    block(x-.34,.39,z-.31,.68,.15,.62,0x805e40);
  }
  for(const x of [-3.91,3.85]) {
    table(x,-.96);
    stool(x,.17);
  }
  for(const x of [-5.2,4.89]) {
    block(x,0,-3.48,.64,.85,.65,0x684633);
    block(x-.025,.13,-3.50,.69,.09,.69,0x453835);
    block(x-.025,.62,-3.50,.69,.09,.69,0x453835);
    block(x+.045,.846,-3.45,.55,.027,.55,0x886346);
  }
  // Open front wall, with a door and threshold between cutaway ends.
  for (const x of [-6,.87]) block(x,0,4.99,5.13,.46,.24,0x4c392d);
  block(-.88,.015,4.66,1.76,.11,.61,0x868179);
  for(const x of [-.93,.77]) block(x,.05,4.92,.17,1.57,.23,0x715341);
  block(-.76,.11,5.025,1.53,1.40,.1,0x423328);
  for(let i=0;i<6;i++)block(-.73+i*.248,.14,5.0,.222,1.31,.042,0x765940,.81+random()*.20);
  block(.48,.79,4.966,.105,.105,.061,0xca9a55);
  // Dried pool beside the dagger.
  oval(.38,.035,-2.55,.64,.29,0x471921,9);
  oval(.82,.034,-2.48,.49,.22,0x522223,9);
  oval(.46,.036,-2.53,.43,.17,0x622826,11);
  oval(1.13,.035,-2.55,.14,.067,0x491c20,7);
  oval(-.16,.035,-2.36,.11,.055,0x491c20,7);
  function bakeScene(buffer, config, outdoor) {
    const count=vertices.length/6;
    if(gl){
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
    }
    const mesh=software?vertices:null;
    const baked=software?new Map([[baseWidth,software.bake(mesh,config,outdoor)]]):null;
    vertices=[];
    return {buffer,count,mesh,baked,config,outdoor};
  }
  const innScene=bakeScene(staticBuffer,camera,false);
  const yardArt=createYardArt({block,top,oval,triangle,quad,crystal,random});
  yardArt.scenery();
  const yardScene=bakeScene(gl?.createBuffer(),yardCamera,true);
  const ditchArt=createDitchArt({block,top,oval,triangle,quad,crystal,random});
  ditchArt.scenery();
  const ditchScene=bakeScene(gl?.createBuffer(),yardCamera,true);
  const millArt=createMillArt({block,top,oval,triangle,quad,crystal,random});
  millArt.road();
  const millScene=bakeScene(gl?.createBuffer(),yardCamera,true);
  millArt.shopInterior();
  const millShopScene=bakeScene(gl?.createBuffer(),camera,false);
  const millEntryArt=createMillEntryArt({block,top,oval,triangle,quad,random});
  millEntryArt.scenery();
  const millEntryScene=bakeScene(gl?.createBuffer(),camera,false);
  const grainArt=createGrainArt({block,top,oval,triangle,quad,crate,random});
  grainArt.scenery();
  const grainScene=bakeScene(gl?.createBuffer(),camera,false);
  const pressArt=createMillPressArt({block,top,oval,triangle,quad,random,drawSpiders:millEntryArt.drawSpiders});
  pressArt.scenery();
  const pressScene=bakeScene(gl?.createBuffer(),camera,false);
  const vaultArt=createMillVaultArt({block,top,oval,triangle,quad,crystal,chest,random,drawSpiders:millEntryArt.drawSpiders});
  vaultArt.scenery();
  const vaultScene=bakeScene(gl?.createBuffer(),camera,false);
  const storageArt=createMillStorageArt({block,top,oval,triangle,quad,crystal,crate,random});
  storageArt.scenery();
  const storageScene=bakeScene(gl?.createBuffer(),camera,false);
  const sluiceArt=createMillSluiceArt({block,top,oval,triangle,quad,crystal,chest,random,
    drawSpiders:millEntryArt.drawSpiders,wolfLimb:ditchArt.wolfLimb,wolfHead:ditchArt.wolfHead});
  sluiceArt.scenery();
  const sluiceScene=bakeScene(gl?.createBuffer(),camera,false);
  const scenes={inn:innScene,yard:yardScene,ditch:ditchScene,mill:millScene,millShop:millShopScene,
    millEntry:millEntryScene,millGrain:grainScene,millPress:pressScene,millVault:vaultScene,millStorage:storageScene,
    millSluice:sluiceScene};

  function dagger(x,y,z,angle=0) {
    block(x-.24,y,z-.052,.17,.064,.104,0x562926,1,angle);
    block(x-.04,y,z-.098,.09,.07,.196,0xcf9d60,1,angle);
    quad([x+.03,y+.059,z-.048],[x+.30,y+.055,z-.030],
      [x+.42,y+.05,z],[x+.03,y+.059,z],0xbfc5bd,1.16);
    quad([x+.03,y+.059,z],[x+.42,y+.05,z],
      [x+.30,y+.052,z+.040],[x+.03,y+.059,z+.047],0x747981);
  }
  function chest(x,z,open) {
    const y=.025;
    oval(x,.009,z,.94,.61,0x392822);
    block(x-.79,y,z-.39,1.58,.59,.78,0x6e4830);
    block(x-.72,y+.54,z-.31,1.44,.05,.62,0x191613);
    if(open)block(x-.83,y+.60,z-.41,1.66,.61,.13,0x895b3c);
    else block(x-.83,y+.58,z-.43,1.66,.215,.86,0x8b6241);
    for(const i of [-.61,.48]){
      block(x+i,y,z+.393,.13,open ? .57 : .78,.031,0x766559);
      if(!open)block(x+i,y+.798,z-.425,.13,.022,.846,0x9d876b);
    }
    block(x-.10,y+.44,z+.423,.20,.18,.041,0xb68a53);
    block(x-.023,y+.49,z+.465,.046,.065,.011,0x3a2a2c);
  }
  function crate(x,y,z,s,angle=0) {
    block(x-s*.5,y,z-s*.5,s,s*.9,s,0x996747,1,angle);
    if(angle!==0)return;
    for(let i=0;i<4;i++){
      block(x-s*.475,y+.06*s,z+(i*.25-.5)*s,.95*s,.87*s,.024,0x533a2c);
      block(x+(i*.25-.5)*s,y+.90*s,z-s*.47,.023,.014,s*.94,0x69503c);
    }
    block(x-s*.53,y+s*.69,z-s*.53,1.06*s,.108*s,1.06*s,0xaf8357);
    block(x-s*.53,y+s*.092,z-s*.53,1.06*s,.092*s,1.06*s,0xaf8357,.79);
  }
  function faceBox(cx,cy,cz,w,h,d,color,angle,shade=1) {
    block(cx-w/2,cy,cz-d/2,w,h,d,color,shade,angle);
  }
  // Profile rings use local coordinates with +Z facing forward.
  const headSegments=12;
  const headRings=[
    [1.112,.073,.087,.036],
    [1.166,.133,.133,.032],
    [1.255,.178,.166,.025],
    [1.351,.180,.178,.013],
    [1.455,.164,.155,-.004],
    [1.520,.106,.109,-.019]
  ];
  const wolfCutHairline=[1.391,1.375,1.334,1.287,1.278,1.265,1.258,1.265,1.278,1.286,1.313,1.392];
  const wolfCutCrown=[.02,.008,.016,.027,.02,.018,.017,.037,.031,.014,.024,.021];
  // Faceted locks around the temples and longer layers at the nape.
  const wolfCutLocks=[
    [[-.176,1.365,.071],[-.154,1.535,.118],[-.057,1.553,.16],[-.094,1.275,.175],0x333945,0x626c78],
    [[.046,1.43,.177],[.058,1.542,.13],[.143,1.511,.102],[.172,1.292,.119],0x303541,0x505a67],
    [[-.149,1.354,-.117],[-.149,1.465,-.145],[-.074,1.399,-.196],[-.116,1.125,-.186],0x2e333f,0x505a68],
    [[.09,1.307,-.177],[.079,1.415,-.173],[.177,1.373,-.11],[.15,1.143,-.155],0x292f3b,0x444c5a],
    [[-.051,1.352,-.174],[-.051,1.458,-.159],[.081,1.379,-.198],[.024,1.118,-.212],0x383e49,0x545d6b],
  ];
  function drawHead(point,blink,helmet){
    function ringPoint(ring,i){
      const theta=i*Math.PI/6,front=Math.cos(theta);
      const [y,rx,rz,z]=headRings[ring];
      const upper=ring>=4;
      const width=upper?1.10:1;
      const height=ring===3?wolfCutHairline[i%headSegments]:
        y+(upper ? .015+wolfCutCrown[i%headSegments]*(ring===4 ? .40 : 1):0);
      return point(width*rx*Math.sin(theta),height,z+width*rz*front);
    }
    const scalp=point(.013,1.577,-.07);
    const hairColors=[0x2c313d,0x343b48,0x272d3a];
    for(let i=0;i<headSegments;i++){
      const theta=(i+.5)*Math.PI/6,light=.86+.15*Math.cos(theta)-.062*Math.sin(theta);
      for(let ring=0;ring<headRings.length-1;ring++){
        const color=ring>=3?hairColors[i%3]:ring===0?0x8a644f:0xc29576;
        quad(ringPoint(ring,i),ringPoint(ring,i+1),ringPoint(ring+1,i+1),ringPoint(ring+1,i),
          color,light*(ring===2?1.06:1));
      }
      triangle(ringPoint(5,i),ringPoint(5,i+1),scalp,i%3===0?0x515966:0x343b48,light);
    }
    if(!helmet){
      for(const [a,b,c,d,shadow,highlight] of wolfCutLocks){
        triangle(point(...a),point(...b),point(...d),shadow,.95);
        triangle(point(...b),point(...c),point(...d),highlight,.94);
      }
    }
    for(const side of [-1,1]){
      const ear=point(side*.197,1.262,.012);
      triangle(point(side*.174,1.295,.046),point(side*.171,1.231,.048),ear,0xab785e);
      triangle(point(side*.171,1.231,.048),point(side*.173,1.239,-.037),ear,0x845643);
      const edge=point(side*.118,1.314,.154),inner=point(side*.037,1.303,.207);
      const lower=point(side*.068,blink ? 1.302 : 1.288,.193);
      triangle(edge,inner,lower,0x392f32);
      if(!blink)triangle(point(side*.060,1.303,.200),point(side*.087,1.305,.187),
        point(side*.073,1.291,.195),0xd29959);
      quad(point(side*.033,1.331,.205),point(side*.119,1.344,.153),
        point(side*.121,1.329,.158),point(side*.040,1.316,.209),0x3b3236);
    }
    const nose=point(.002,1.263,.242);
    triangle(point(.001,1.310,.216),point(-.030,1.247,.197),nose,0xd6a382);
    triangle(point(.001,1.310,.216),nose,point(.025,1.248,.198),0x98664f);
    quad(point(-.052,1.192,.170),point(.048,1.197,.177),
      point(.044,1.188,.176),point(-.043,1.184,.168),0x65473f);
    // A pale scar continues down the exposed cheek.
    quad(point(.103,1.337,.181),point(.117,1.337,.171),
      point(.095,1.253,.172),point(.082,1.256,.182),0xd5a388);
  }
  function drawCoat(point) {
    const outline=[
      [-.75,1],[.75,1],[1,.60],[1,-.60],
      [.75,-1],[-.75,-1],[-1,-.60],[-1,.60]
    ];
    const profile=[
      [.58,.203,.166],[.72,.184,.145],[.935,.223,.170],[1.05,.149,.126]
    ];
    function corner([y,halfWidth,halfDepth],i) {
      const [x,z]=outline[i%outline.length];
      return point(x*halfWidth,y,z*halfDepth);
    }
    const light=[1,.88,.76,.72,.67,.73,.82,.93];
    for(let i=0;i<outline.length;i++){
      for(let j=0;j<profile.length-1;j++){
        const lower=profile[j],upper=profile[j+1];
        quad(corner(lower,i),corner(lower,i+1),corner(upper,i+1),corner(upper,i),
          0x4b5149,light[i]*(j===2?1.08:1));
      }
      const top=profile[profile.length-1];
      triangle(corner(top,i),corner(top,i+1),point(0,top[0],0),0x4b5149,1.08);
    }
  }
  function drawCoatTails(point,swing,flare) {
    for(const side of [-1,1]){
      const tail=point(side*.165+swing*.034,.184+flare*.23,-.225-flare);
      const split=point(side*.037+swing*.035,.25+flare*.17,-.236-flare);
      const center=point(side*.018,.555,-.189);
      const hip=point(side*.204,.550,-.155);
      quad(hip,center,split,tail,0x343d35,1.02);
      quad(point(side*.220,.543,.004),hip,tail,
        point(side*.232+swing*.034,.281+flare*.16,-.069-flare*.73),0x454c43);
      triangle(hip,tail,point(side*.139+swing*.035,.205+flare*.22,-.228-flare),0x71614d,.87);
    }
  }
  function drawWolfClasp(point) {
    const x=-.116,y=.866,z=.184;
    const pin=(u,v)=>point(x+u,y+v,z);
    quad(pin(-.051,.015),pin(.047,.015),pin(.030,-.037),pin(-.030,-.037),0x2a2934);
    triangle(pin(-.047,.012),pin(-.036,.051),pin(-.014,.021),0xbab8a7);
    triangle(pin(.013,.021),pin(.038,.047),pin(.044,.012),0xc6c3ad);
    quad(pin(-.040,.025),pin(.039,.023),pin(.024,-.008),pin(-.025,-.010),0xb1b2a9);
    triangle(pin(-.026,-.006),pin(.026,-.006),pin(0,-.045),0xd1c6ac);
  }
  function joint(from,length,angle) {
    return [from[0],from[1]-Math.cos(angle)*length,from[2]+Math.sin(angle)*length];
  }
  function limb(point,from,to,width,depth,color) {
    const dy=to[1]-from[1],dz=to[2]-from[2];
    const length=Math.hypot(dy,dz);
    const nz=-dy/length*depth/2,ny=dz/length*depth/2;
    const corners=([x,y,z])=>[
      point(x-width/2,y+ny,z+nz),point(x+width/2,y+ny,z+nz),
      point(x+width/2,y-ny,z-nz),point(x-width/2,y-ny,z-nz)
    ];
    const a=corners(from),b=corners(to);
    for(let i=0;i<4;i++){
      const next=(i+1)%4;
      quad(a[i],a[next],b[next],b[i],color,[.97,.79,.68,.87][i]);
    }
    quad(...b,color,.86);
  }
  function sweepStance(side,drop,drive,sway,stride,step=.092,turn=0){
    const hip=[side*.121*Math.cos(turn)+sway,.526-drop,drive-side*.121*Math.sin(turn)];
    const ankle=[side*.146,.09+Math.max(0,stride*side)*.055,-side*step+stride*side*.10];
    return bentLeg(hip,ankle);
  }

  function bentLeg(hip,ankle,upper=.263,lower=.186){
    const dy=ankle[1]-hip[1],dz=ankle[2]-hip[2];
    const distance=Math.hypot(dy,dz);
    const along=Math.min(upper,(upper*upper-lower*lower+distance*distance)/(2*distance));
    const bend=Math.sqrt(Math.max(0,upper*upper-along*along));
    const knee=[(hip[0]+ankle[0])*.5,hip[1]+(dy*along+dz*bend)/distance,
      hip[2]+(dz*along-dy*bend)/distance];
    return {hip,knee,ankle};
  }

  function easeUnit(t){
    const phase=Math.max(0,Math.min(1,t));
    return phase*phase*(3-2*phase);
  }

  function jogFoot(stride,side,guard){
    const cycle=(stride/(2*Math.PI)+(side===1?0:.5))%1;
    const stance=.40+.13*guard;
    const reach=.325;
    if(cycle<stance){
      const t=cycle/stance;
      const push=easeUnit((t-.54)/.46);
      return {z:reach*(1-2*t),lift:0,pitch:.20*(1-easeUnit(t/.28))-.54*push,
        ankleLift:.051*push};
    }
    const t=(cycle-stance)/(1-stance);
    if(t<.87){
      // The ankle folds behind the runner before the knee carries it forward.
      const pickup=Math.sin(Math.PI*Math.min(1,t/.24));
      const lift=.242*Math.sin(Math.PI*t**.69);
      const transfer=easeUnit((t-.09)/.78);
      return {z:-reach+(2*reach+.052)*transfer-.040*pickup,lift,
        pitch:-.54+.74*easeUnit(t/.66),ankleLift:.051*(1-easeUnit(t/.36))};
    }
    const reachBack=(t-.87)/.13;
    return {z:reach+.052*(1-reachBack*reachBack),lift:.242*Math.sin(Math.PI*t**.69),
      pitch:.20,ankleLift:0};
  }

  function jogArm(shoulder,phase,side){
    const swing=-side*phase;
    const shoulderAngle=-.19+.60*swing;
    const forearmAngle=shoulderAngle+1.46+.23*swing;
    const elbow=joint(shoulder,.192,shoulderAngle);
    const wrist=joint(elbow,.155,forearmAngle);
    const hand=joint(wrist,.088,forearmAngle-.14);
    elbow[0]+=side*.012;
    wrist[0]-=side*(.042+.028*swing);
    hand[0]-=side*(.058+.040*swing);
    return {elbow,wrist,hand};
  }

  function sweepArm(point,from,to,width,depth,color){
    const x=to[0]-from[0],z=to[2]-from[2],length=Math.hypot(x,z);
    const sx=length?z/length*width/2:width/2,sz=length?-x/length*width/2:0;
    const corners=([a,b,c])=>[
      point(a-sx,b+depth/2,c-sz),point(a+sx,b+depth/2,c+sz),
      point(a+sx,b-depth/2,c+sz),point(a-sx,b-depth/2,c-sz)
    ];
    const a=corners(from),b=corners(to);
    quad(a[0],a[1],b[1],b[0],color,1.08);
    quad(a[1],a[2],b[2],b[1],color,.82);
    quad(a[2],a[3],b[3],b[2],color,.70);
    quad(a[3],a[0],b[0],b[3],color,.90);
    quad(...b,color,.90);
  }

  function punchArm(point,side,elbow,knuckles){
    const wrist=knuckles.map((v,i)=>v+(elbow[i]-v)*.31);
    sweepArm(point,[side*.249,.940,.012],elbow,.143,.177,0x4b505d);
    sweepArm(point,elbow,wrist,.115,.139,0x6d5e58);
    sweepArm(point,wrist,knuckles,.141,.145,0xbb8b67);
  }

  function backhand(point,elapsed,pose,transform,air,weapon){
    const {elbow,hand,heading}=pose;
    const wrist=hand.map((v,i)=>v+(elbow[i]-v)*.28);
    sweepArm(point,[.255,.966,.014],elbow,.142,.165,0x4b505d);
    sweepArm(point,elbow,wrist,.113,.133,0x6d5e58);
    sweepArm(point,wrist,hand,.118,.134,0xbb8b67);
    const blade=(distance,side=0,rise=0)=>bladePoint(point,hand,heading,distance,side,rise);
    const sword=weapon==='sword',extension=sword ? .32 : 0;
    if(sword)strawSword(blade,quad,triangle);
    else{
      quad(blade(-.095,-.026),blade(-.095,.026),blade(.055,.030),blade(.055,-.030),0x5c453c);
      quad(blade(.04,-.079),blade(.04,.077),blade(.073,.073),blade(.073,-.073),0xb29c74);
      const tip=blade(.405,.006);
      quad(blade(.075,-.043),blade(.244,-.053),tip,blade(.077,.003,.027),0xcfd1c5);
      quad(blade(.077,.003,.027),tip,blade(.264,.043),blade(.075,.045),0x898e97);
    }
    if(elapsed<strawSwordActiveStart || elapsed>strawSwordActiveEnd)return;
    for(let i=0;i<4;i++){
      const a=daggerPose(Math.max(.069,elapsed-(i+1)*.012));
      const b=daggerPose(Math.max(.069,elapsed-i*.012));
      const trace=(pose,rise,distance)=>bladePoint(sweepPoint(transform,pose.body,air),
        pose.hand,pose.heading,distance+extension,.008,rise);
      quad(trace(a,-.035,.36),trace(b,-.035,.392),trace(b,.011,.385),trace(a,.006,.352),
        sword?0xdabc7c:0xacbdc4,.94-i*.10);
    }
  }

  function traveler(p,t) {
    oval(p.x,.041,p.z,.40,.29,0x392721);
    const s=p.walking?Math.sin(p.stride):0;
    const pose=p.air||p.landing>0 ? leapPose(p) : null;
    const swing=p.knifeSwing;
    const knife=swing?daggerPose(swing.elapsed):null;
    const arms=p.punch?armPose(punchFrames,punchDuration-p.attack):
      p.lunge?armPose(shoulderFrames,p.lunge.elapsed):null;
    const shot=p.bowShot;
    const aim=shot?bowShotPose(shot.elapsed):null;
    const drawTurn=aim?.turn??0;
    const attackPose=knife??arms??(aim?{body:[.058*drawTurn,-.032*drawTurn,-.037*drawTurn,
      -1.02*drawTurn,-.12*drawTurn]}:null);
    const guardPhase=attackPose||p.raise>0?0:p.guard??0;
    const guard=easeUnit(guardPhase);
    const gaitPhase=pose||attackPose?0:p.gait??(p.walking?1:0);
    const jog=easeUnit(gaitPhase);
    const gait=jog*(1-.62*guard);
    const footTravel=jog*(1-.24*guard);
    const stride=p.stride??0;
    const swingPhase=Math.cos(stride);
    const pelvicTurn=-.116*Math.cos(stride-.19)*gait-.25*drawTurn;
    const pelvicTilt=.072*Math.sin(stride-.15)*gait;
    const jogBody=[.026+.038*Math.cos(2*stride-.56*Math.PI),.024,-.043*Math.sin(stride-.20),
      .105*Math.cos(stride-.28),.18];
    const body=attackPose?.body??guardFrame[4].map((value,index)=>value*guard+jogBody[index]*gait);
    const height=p.height+(attackPose&&!aim&&p.walking&&!pose? .018*Math.abs(s):0);
    const attackDirection=swing??p.punch??p.lunge??shot??p;
    const angle=Math.atan2(attackDirection.fx,attackDirection.fz);
    const c=Math.cos(angle),d=Math.sin(angle);
    const lean=pose?.[8]??0;
    const jumpLegs=pose ? [-1,1].map((side,i)=>{
      const hip=[side*.121,.526,.005];
      const knee=joint(hip,.266,pose[i*2]);
      return {hip,knee,ankle:joint(knee,.170,pose[i*2+1])};
    }) : [];
    const crouch=pose ? Math.max(0,Math.min(...jumpLegs.map(leg=>leg.ankle[1]))-.09)*
      (p.air ? .72 : 1) : 0;
    const groundPoint=(x,y,z)=>[p.x+x*travelerWidth*c+z*d,height+y+Math.min(y,.56)*.16,p.z-x*travelerWidth*d+z*c];
    const legPoint=(x,y,z)=>groundPoint(x,y-crouch,z);
    const basePoint=(x,y,z)=>legPoint(x,y,z+Math.max(0,y-.526)*lean);
    const pelvisPoint=(x,y,z)=>{
      const weight=Math.max(0,1-Math.abs(y-.53)/.34);
      const yaw=pelvicTurn*weight,a=Math.cos(yaw),b=Math.sin(yaw);
      return basePoint(x*a+z*b,y+x*pelvicTilt*weight,z*a-x*b);
    };
    const point=attackPose||guard||gait?sweepPoint(pelvisPoint,body,!!pose):basePoint;
    const legs=attackPose&&!pose?[-1,1].map(side=>sweepStance(side,...attackPose.body.slice(0,3),
      arms?s*.32:s*(1-.72*drawTurn),aim ? .092+.041*drawTurn:arms?.body[5],aim?pelvicTurn:0)):jumpLegs;
    function shape(x,y,z,w,h,depth,color,shade) {
      const twist=body[3]*Math.max(0,Math.min(1,(y-.54)/.35))
        +pelvicTurn*Math.max(0,1-Math.abs(y-.53)/.34);
      faceBox(...point(x,y,z),w*travelerWidth,h,depth,color,angle+twist,shade);
    }
    const swinging=p.attack>0&&!attackPose?Math.sin(p.attack*Math.PI/.28):0;
    for(const {hip,knee,ankle} of legs){
      limb(legPoint,hip,knee,.154,.200,0x3d414a);
      limb(legPoint,knee,ankle,.140,.165,0x43343a);
      const [x,y,z]=ankle;
      faceBox(...legPoint(x,Math.max(.004+crouch,y-.09),z+.053),
        .166,.106,.276,0x3e2f34,angle);
    }
    for(const side of pose||attackPose?[]:[-1,1]){
      const foot=jogFoot(stride,side,guard);
      const footX=side*(.129+.031*guard-.026*gait);
      const footZ=foot.z*footTravel-side*.075*guard;
      const footY=.086+(foot.lift+foot.ankleLift)*gait;
      const hip=[side*.121+body[2],.526-body[0]+side*.121*pelvicTilt,
        body[1]-side*.121*Math.sin(pelvicTurn)];
      const {knee,ankle}=bentLeg(hip,[footX,footY,footZ],.260,.205);
      limb(legPoint,hip,knee,.154,.200,0x3d414a);
      limb(legPoint,knee,ankle,.140,.165,0x43343a);
      const pitch=foot.pitch*gait;
      const soleLift=Math.max(pitch*.080,-pitch*.16);
      const bootY=.048+foot.lift*gait+soleLift;
      limb(legPoint,[footX,bootY-pitch*.080,footZ-.087],
        [footX,bootY+pitch*.16,footZ+.179],.160,.096,0x3e2f34);
    }
    shape(0,.45,0,.419,.17,.311,0x413a34);
    const flare=(p.air ? .10+Math.max(0,p.height-p.air.base)*.10 : Math.abs(s)*.079+(p.landing??0)*.08)
      +Math.abs(body[3])*.17;
    drawCoatTails(point,s,flare);
    drawCoat(point);
    // A rough cowl, crossed leather straps, and a belt pouch.
    quad(point(-.152,1.006,.136),point(-.093,1.019,.149),point(.151,.605,.178),
      point(.092,.606,.181),0x765742);
    quad(point(.136,.960,.146),point(.095,.966,.162),point(-.143,.636,.177),
      point(-.101,.636,.185),0x574335);
    quad(point(.048,.815,.181),point(.106,.839,.177),point(.123,.802,.170),
      point(.066,.780,.178),0x888175,.88);
    quad(point(-.167,.997,.129),point(.132,1.049,.134),point(.118,.919,.185),
      point(-.071,.930,.181),0x8d3e43);
    triangle(point(-.168,.996,.145),point(.007,.960,.192),point(-.111,.826,.184),0x632d36);
    triangle(point(.031,1.030,.163),point(.132,1.049,.134),point(.117,.919,.186),0x713038);
    const scarfTip=point(.153+s*.066,.780+flare*.35,-.239-flare*.91);
    quad(point(-.071,1.043,-.127),point(.113,1.040,-.123),scarfTip,
      point(.036+s*.046,.817+flare*.35,-.223-flare),0x833445);
    if(p.armorEquipped)strawVest(point,quad);
    else drawWolfClasp(point);
    shape(0,.516,0,.417,.083,.331,0x514131);
    shape(.02,.542,.171,.081,.043,.020,0xaaa487);
    shape(-.158,.461,.148,.129,.131,.096,0x76614b);
    shape(-.156,.551,.151,.134,.042,.103,0x88745b);
    for(const side of [-1,1]){
      if(knife){
        if(side===1)backhand(point,swing.elapsed,knife,basePoint,!!pose,swing.weapon);
        else{
          const weight=knife.body[0];
          const elbow=[-.29-weight*.48,.767+weight*.49,-.034-knife.body[1]*.85];
          const hand=[-.31-weight*.74,.625+weight*.85,.07-knife.body[1]*1.24];
          sweepArm(point,[-.250,.950,.016],elbow,.141,.163,0x4b505d);
          sweepArm(point,elbow,hand,.116,.136,0x6d5e58);
          faceBox(...point(...hand),.111,.106,.126,0xbb8b67,angle+knife.body[3]);
          if(p.shieldEquipped)grassShield((u,v,w)=>point(hand[0]+u,hand[1]+v+.055,
            hand[2]+w+.095),quad,triangle);
        }
        continue;
      }
      if(arms){
        const guarding=side===-1;
        const hand=guarding?arms.guardHand:arms.hand;
        punchArm(point,side,guarding?arms.guardElbow:arms.elbow,hand);
        if(guarding&&p.shieldEquipped)grassShield((u,v,w)=>point(hand[0]+u,hand[1]+v+.055,
          hand[2]+w+.095),quad,triangle);
        continue;
      }
      if(aim){
        const holding=side===1;
        const hand=holding?aim.grip:aim.draw;
        const shoulder=point(side*.250,.95,.012);
        const elbow=holding?[.194-.035*drawTurn,.901+.135*drawTurn,.294*drawTurn]:
          [-.27-.078*drawTurn,.755+.362*drawTurn,-.157*drawTurn];
        const wrist=hand.map((v,i)=>v+(elbow[i]-v)*.32);
        limb((x,y,z)=>[x,y,z],shoulder,groundPoint(...elbow),.114,.162,0x50584e);
        limb(groundPoint,elbow,wrist,.105,.133,0x6d5e58);
        limb(groundPoint,wrist,hand,.115,.128,0xbb8b67);
        if(holding){
          const bow=(u,v,w)=>groundPoint(hand[0]+w+v*.22,hand[1]+v,hand[2]+u-.108);
          grassBow(bow,quad,aim.nock+.108);
          if(shot.elapsed>=.055&&shot.elapsed<bowReleaseTime){
            const tail=groundPoint(hand[0],hand[1]+.060,hand[2]+aim.nock);
            arrowModel(tail,groundPoint(...bowArrowTip(aim)),shot.fx,shot.fz,quad,triangle);
          }
        }else if(p.shieldEquipped)grassShield((u,v,w)=>groundPoint(
          elbow[0]+u,elbow[1]+v,elbow[2]+w+.12),quad,triangle);
        continue;
      }
      const armDrive=side===1?swinging*.55:0;
      const reach=armDrive;
      const lift=side===1 && p.raise>0 ? .84 : 0;
      const guarding=side===-1;
      const shoulder=[side*(.261-.025*guard),.935+.037*guard,.013+.025*guard];
      const i=guarding?4:6;
      const leapArms=pose&&!lift&&!armDrive;
      const elbow=leapArms?joint(shoulder,.185,pose[i]):[side*.270,.750+lift*.52,reach*.52];
      const wrist=leapArms?joint(elbow,.16,pose[i+1]):
        [side*.292,.642+armDrive*.57+lift,reach];
      if(leapArms){
        const spread=.045*Math.min(1,Math.abs(pose[i])+.4*Math.abs(pose[i+1]));
        elbow[0]+=side*spread;
        wrist[0]+=side*spread*1.5;
      }
      const hand=leapArms?joint(wrist,.092,pose[i+1]):
        [side*.292,.549+armDrive*.57+lift,reach+.007];
      const blend=(from,to,weight)=>from.map((value,index)=>value+(to[index]-value)*weight);
      const running=jogArm(shoulder,swingPhase,side);
      const runWeight=lift||armDrive?0:gait;
      const guardElbow=guardFrame[guarding?2:0],guardHand=guardFrame[guarding?3:1];
      const guardWrist=guardHand.map((value,index)=>value+(guardElbow[index]-value)*.25);
      const posedElbow=blend(blend(elbow,running.elbow,runWeight),guardElbow,guard);
      const posedWrist=blend(blend(wrist,running.wrist,runWeight),guardWrist,guard);
      const posedHand=blend(blend(hand,running.hand,runWeight),guardHand,guard);
      limb(point,shoulder,posedElbow,.114,.161,0x50584e);
      limb(point,posedElbow,posedWrist,.105,.133,0x6d5e58);
      limb(point,posedWrist,posedHand,.115,.128,0xbb8b67);
      if(guarding&&p.shieldEquipped)grassShield((u,v,w)=>point(
        posedWrist[0]+u,posedWrist[1]+v+.068,posedWrist[2]+w+.162),quad,triangle);
      if(!guarding&&p.bowEquipped)grassBow((u,v,w)=>point(
        posedWrist[0]+u,posedWrist[1]+v+.138,w+.165+reach*.47+(posedWrist[2]-wrist[2])),quad);

    }
    shape(0,1.00,.011,.189,.19,.174,0x9d6952);
    let headPoint;
    if(aim){
      const [shiftX,shiftY,shiftZ,yaw,pitch,roll]=aim.head;
      const neckY=1.065;
      const neck=point(0,neckY,0),anchor=basePoint(0,neckY,0);
      const yawCos=Math.cos(yaw),yawSin=Math.sin(yaw),pitchCos=Math.cos(pitch),pitchSin=Math.sin(pitch);
      const rollCos=Math.cos(roll),rollSin=Math.sin(roll);
      headPoint=(x,y,z)=>{
        const side=x*yawCos+z*yawSin,depth=z*yawCos-x*yawSin,high=y-neckY;
        const tilt=high*pitchCos-depth*pitchSin;
        return basePoint(side*rollCos-tilt*rollSin+shiftX,neckY+side*rollSin+tilt*rollCos+shiftY,
          depth*pitchCos+high*pitchSin+shiftZ).map((v,i)=>v+neck[i]-anchor[i]);
      };
    }else{
      const headPitch=.18*guard-.075*gait;
      const cos=Math.cos(headPitch),sin=Math.sin(headPitch);
      headPoint=(x,y,z)=>point(x,1.02+(y-1.02)*cos-z*sin-.059*guard,
        z*cos+(y-1.02)*sin+.008*guard);
    }
    drawHead(headPoint,t%3.4>3.28,p.helmetEquipped);
    if(p.helmetEquipped)strawHelmet(headPoint,quad,triangle);
    if(p.raise>0){
      const [x,y,z]=point(.322,1.86,.08);
      if(p.raisingArmor){
        const drift=.054*Math.sin(t*11);
        strawVest((u,v,w)=>[x+u*1.42,y+(v-.8)*1.42+drift,z+w],quad);
      }else if(p.raisingItem==='sword'){
        strawSword((u,v,w=0)=>[x-v,y+u-.18,z+.12+w],quad,triangle);
      }else if(p.raisingItem==='bow'){
        grassBow((u,v,w)=>[x+u,y+v,z+w+.12],quad);
      }else if(p.raisingItem==='shield'){
        grassShield((u,v,w)=>[x+u,y+v,z+w+.12],quad,triangle);
      }else if(p.raisingItem==='note'){
        emperorNoteArt((u,v,w)=>[x+u,y+v,z+w+.12],quad,triangle);
      }else if(p.raisingItem==='helmet'){
        strawHelmet((u,v,w)=>[x+u,y+(v-1.44)*1.28,z+w+.12],quad,triangle);
      }else if(p.raisingItem==='scent'){
        scentMark((u,v,w)=>[x+u,y+v+.065*Math.sin(t*7),z+w+.15],quad);
      }else if(p.raisingItem==='potion'){
        block(x-.105,y-.11,z-.081,.20,.21,.17,0xaf524e);
        block(x-.057,y+.094,z-.046,.109,.080,.093,0xae9b76);
      }else dagger(x,y+.054*Math.sin(t*11),z);
      crystal(x+.05,y+.01,z+.20,.045,.14,0xe9c87f,t*2);
    }
  }
  function drawInnObjects(frame,time) {
    const {broken,daggerTaken,gemOnFloor,chestOpen,shards}=frame;
    for(let i=0;i<8;i++) {
      const x=(i%4-1.5)*.30+Math.sin(time*9+i)*.08;
      const z=-3.185+(i%3)*.09;
      const height=.36+.71*(.5+.5*Math.sin(time*9+i*1.98));
      triangle([x-.18,.19,z],[x+.18,.20,z],[x+Math.sin(time*4+i)*.17,.22+height,z],0xf47d34,1.16);
      triangle([x-.10,.21,z+.025],[x+.13,.20,z+.026],[x,.23+height*.59,z+.028],0xffd471,1.17);
    }
    for(let i=0;i<11;i++){
      const cycle=(time*(.53+i*.011)+i*.191)%1;
      const x=Math.sin(i*22+cycle*2.6)*(.63+cycle*.14);
      const y=.34+cycle*1.33;
      const z=-3.00+Math.cos(i)*.22;
      const r=.012+(1-cycle)*.015;
      triangle([x-r,y,z],[x+r,y,z],[x,y+r*2,z],0xfbbc63,1.15-cycle*.26);
    }
    for(const x of [-3.67,3.64]){
      for(let i=0;i<11;i++){
        const y=1.45+((i*.317-time*1.1)%1.23+1.23)%1.23;
        const sx=x-.56+i*.111;
        quad([sx,y,-3.929],[sx+.01,y,-3.929],[sx+.035,y+.19,-3.929],[sx+.027,y+.19,-3.929],0x81a5b7,.66);
      }
    }
    if(!daggerTaken){
      dagger(1.54,.040,-2.25);
      if(Math.sin(time*4)>.48)crystal(1.69,.16,-2.25,.068,.17,0xd7e3d2,time*1.5);
    }
    chest(-3.77,3.15,chestOpen);
    if(!broken){
      oval(3.62,.01,2.83,.61,.51,0x392521);
      crate(3.62,.02,2.8,.89);
    }
    for(const shard of shards)
      block(shard.x-.105,shard.y,shard.z-.065,.21,.07,.13,0xb47f53,.88,shard.angle);
    if(gemOnFloor){
      oval(3.65,.012,2.8,.34,.24,0x4a3129);
      crystal(3.65,.14+Math.sin(time*4)*.07,2.8,.22,.46,0x62c5a4,time*1.9);
    }
  }
  function sizeForScene(scene){
    const mill=scene===millScene||scene===millShopScene||scene===millEntryScene||scene===grainScene||scene===pressScene||scene===vaultScene||scene===storageScene||scene===sluiceScene;
    const scale=scaleScene4&&mill?(gl?1.5:1.25):1;
    const width=Math.round(baseWidth*scale),height=Math.round(baseHeight*scale);
    if(canvas.width!==width||canvas.height!==height){
      canvas.width=width;
      canvas.height=height;
      if(gl)gl.viewport(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight);
      else software=createSoftwareInn(canvas);
    }
    if(software&&!scene.baked.has(width))scene.baked.set(width,software.bake(scene.mesh,scene.config,scene.outdoor));
  }
  function draw(frame,time) {
    vertices=[];
    const scene=scenes[frame.room]??innScene;
    sizeForScene(scene);
    if(scene===yardScene)yardArt.action(frame,time);
    else if(scene===ditchScene)ditchArt.action(frame,time);
    else if(scene===millScene||scene===millShopScene)millArt.action(frame,time);
    else if(scene===millEntryScene)millEntryArt.action(frame,time);
    else if(scene===grainScene)grainArt.action(frame,time);
    else if(scene===pressScene)pressArt.action(frame,time);
    else if(scene===vaultScene)vaultArt.action(frame,time);
    else if(scene===storageScene)storageArt.action(frame,time);
    else if(scene===sluiceScene)sluiceArt.action(frame,time);
    else drawInnObjects(frame,time);
    if(frame.arrow)millArt.drawArrow(frame.arrow);
    const hurt=frame.hurtUntil>frame.playTime;
    if(!hurt || Math.floor((frame.hurtUntil-frame.playTime)*18)%2===0)traveler(frame.player,time);
    const flicker = .96 + Math.sin(time*16)*.056 + Math.sin(time*9)*.082;
    if (software) {
      software.draw(vertices,flicker,scene,scene.baked.get(canvas.width));
      return;
    }
    if(scene.outdoor)gl.clearColor(.060,.070,.093,1);
    else gl.clearColor(.057,.052,.061,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(ember,flicker);
    const config=scene.config;
    gl.uniform4f(view,config.y,config.z,config.scaleX,config.scaleY);
    gl.uniform1f(offsetY,config.offsetY);
    gl.uniform1f(outside,Number(scene.outdoor));
    function use(buffer,count) {
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.vertexAttribPointer(position,3,gl.FLOAT,false,24,0);
      gl.vertexAttribPointer(pigment,3,gl.FLOAT,false,24,12);
      gl.drawArrays(gl.TRIANGLES,0,count);
    }
    use(scene.buffer,scene.count);
    gl.bindBuffer(gl.ARRAY_BUFFER,dynamicBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.DYNAMIC_DRAW);
    use(dynamicBuffer,vertices.length/6);
  }
  return draw;
}

// The same perspective meshes and per-pixel depth work on browsers without WebGL.
function createSoftwareInn(canvas) {
  const context = canvas.getContext('2d', {alpha:false});
  const {width, height} = canvas;
  const image = context.createImageData(width,height);
  const pixels = new Uint32Array(image.data.buffer);
  const depth = new Float32Array(width*height);
  const toByte = value => Math.round(Math.min(1,Math.max(0,value))*255);

  function projected(mesh,i,ember,config,outdoor) {
    const x = mesh[i], y = mesh[i+1], z = mesh[i+2];
    const dy=y-config.y,dz=z-config.z;
    const inverse=1/(-config.down*dy-config.forward*dz);
    const cx=(x*config.scaleX*inverse+1)*width/2;
    const cy=(1-(config.forward*dy-config.down*dz)*config.scaleY*inverse-config.offsetY)*height/2;
    const pigment=mesh[i+3],bits=pigment<0?Math.floor(-pigment):16;
    const red=pigment<0?(-pigment-bits)*2:pigment;
    if(outdoor)return [cx,cy,inverse,red*.76,mesh[i+4]*.87,mesh[i+5]*1.07,bits];
    const warmth=1/(1+(.31*(x*x+(y-.6)**2+(z+3.32)**2)));
    const windowLight=Math.max(0,1-Math.hypot(x+3.6,y-1.3,z+3.8)*.33)
      +Math.max(0,1-Math.hypot(x-3.7,y-1.4,z+3.9)*.30);
    return [cx,cy,inverse,
      red*(.78+warmth*.91*ember)+windowLight*.024,
      mesh[i+4]*(.82+warmth*.36*ember)+windowLight*.063,
      mesh[i+5]*(.95+warmth*.035)+windowLight*.105,bits];
  }
  function raster(mesh,ember,config,outdoor) {
    for (let j=0;j<mesh.length;j+=18) {
      const a=projected(mesh,j,ember,config,outdoor), b=projected(mesh,j+6,ember,config,outdoor), c=projected(mesh,j+12,ember,config,outdoor);
      const dx1=b[0]-a[0],dy1=b[1]-a[1],dx2=c[0]-a[0],dy2=c[1]-a[1];
      const area=dx1*dy2-dx2*dy1;
      if(Math.abs(area)<.02)continue;
      const l=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));
      const r=Math.min(width-1,Math.ceil(Math.max(a[0],b[0],c[0])));
      const t=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));
      const d=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],c[1])));
      for(let y=t;y<=d;y++)for(let x=l;x<=r;x++){
        const dx=x+.5-a[0],dy=y+.5-a[1];
        const u=(dy2*dx-dx2*dy)/area,v=(dx1*dy-dy1*dx)/area,w=1-u-v;
        if(Math.min(u,v,w)<-.00001)continue;
        const z=a[2]*w+b[2]*u+c[2]*v,index=y*width+x;
        if(z<=depth[index] || (a[6]<16 && ((x*5+(height-1-y)*9)&15)>=a[6]))continue;
        depth[index]=z;
        const red=toByte(a[3]*w+b[3]*u+c[3]*v);
        const green=toByte(a[4]*w+b[4]*u+c[4]*v);
        const blue=toByte(a[5]*w+b[5]*u+c[5]*v);
        pixels[index]=(255<<24)|(blue<<16)|(green<<8)|red;
      }
    }
  }
  return {
    bake(mesh,config,outdoor) {
      pixels.fill(outdoor?0xff18120f:0xff100d0e);
      depth.fill(0);
      raster(mesh,.96,config,outdoor);
      return {pixels:pixels.slice(),depth:depth.slice()};
    },
    draw(mesh,ember,scene,baked=scene.baked) {
      pixels.set(baked.pixels);
      depth.set(baked.depth);
      raster(mesh,ember,scene.config,scene.outdoor);
      context.putImageData(image,0,0);
    }
  };
}

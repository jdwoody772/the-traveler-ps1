'use strict';

const $ = id => document.getElementById(id);
const canvas = $('view');
let renderRoom;
try { renderRoom = createInnRenderer(canvas); }
catch (error) { console.error(error); }

const vectors = {up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const locationOf = {
  dagger:[1.54,-2.25], chest:[-3.77,3.15], crate:[3.62,2.8], door:[0,4.67]
};
const object = (x,z,w,d,h,standable=false) => ({x,z,w,d,h,standable});
const crate = object(3.62,2.8,.89,.89,.82,true);
const solids = [
  object(0,-3.62,3.22,1.35,1.68),
  object(-3.91,-.96,2,1.06,1),object(3.85,-.96,2,1.06,1),
  object(-3.91,.17,.68,.62,.54,true),object(3.85,.17,.68,.62,.54,true),
  object(-3.77,3.15,1.66,.86,.82),
  object(-4.88,-3.15,.69,.69,.87),object(5.21,-3.15,.69,.69,.87)
];
const yardFences=yardLayout.fences.map(([left,right,z,height])=>
  object((left+right)/2,z,right-left,.22,height));
const yardGates=yardLayout.gates.map(z=>object(0,z,yardLayout.gateWidth,.22,1.62));
const yardObstacles=[...yardFences,object(3.75,-2.70,.93,.85,.44,true),
  object(...yardLayout.switch,.46,.39,.70)];
const innBounds={left:-5.68,right:5.73,near:-3.91,far:4.77};
const innThought='Where am I? What is this place?';
const yardThought='I have to find a way to get to that switch';
const gateTravelTime=.55;
const shoulderLunge={duration:.34,driveStart:.065,driveEnd:.215,distance:.90};
const wolfRevealTime=.84,wolfRevealExit=.52;
const punchDuration=.28;
const punchImpact=.107;
const knifeImpact=.115;
const knifeImpactEnd=.169;
const roadBounds=millLayout.bounds,shopBounds=millLayout.shopBounds;
const roadObstacles=[object(...millLayout.building),object(...millLayout.flowerVillager,.49,.43,1.24),
  object(-5.72,millLayout.leftGate,.25,1.34,1.55),object(...millLayout.serviceGate,1.96,.27,1.55)];
const shopObstacles=millLayout.counter.map(surface=>object(...surface));
const millEntryObstacles=[
  ...millEntryLayout.containers.map(dimensions=>object(...dimensions,true)),
  object(...millEntryLayout.wheel,1.50,.45,1.64),
  object(-3.28,-3.83,4.70,.54,2.4),object(3.28,-3.83,4.70,.54,2.4)
];
const millEntryGrate=object(...millEntryLayout.grate,1.56,.18,2.25);
const grainObstacles=[object(...grainLayout.stone),object(...grainLayout.sacks),
  object(-1.36,-3.83,8.31,.54,2.40),object(5.14,-3.83,1.62,.54,2.40)];
const millCrateSurfaces=Object.fromEntries(Object.entries({millGrain:grainLayout.crates,millStorage:storageLayout.crates})
  .map(([room,crates])=>[room,crates.map(([x,z,size])=>object(x,z,size,size,size*.90+.02,true))]));
const sluiceObstacles=[object(...sluiceLayout.chest,1.66,.86,.83)];
const storageObstacles=[object(...storageLayout.sacks),object(...storageLayout.shelf)];
const storageOpening=object(storageLayout.stairs.x,storageLayout.stairs.z,
  storageLayout.stairs.w,storageLayout.stairs.d,2);
const pressObstacles=[
  ...pressLayout.belts.map(([x,z,w,d,h])=>object(x,z,w,d,h,true)),
  object(-1.28,-.23,.39,.38,2.8),object(1.28,-.23,.39,.38,2.8),
  object(-3.31,-3.83,4.85,.54,2.4),object(3.31,-3.83,4.85,.54,2.4)
];
const pressPlate=object(...pressLayout.plate,0);
const vaultWalls=[object(-3.45,vaultLayout.fenceZ,4.80,.42,1.96),
  object(3.45,vaultLayout.fenceZ,4.80,.42,1.96),object(...vaultLayout.chest,1.66,.86,.83)];
const vaultGrate=object(0,vaultLayout.fenceZ,vaultLayout.grateWidth,.24,2.16);
const indoorRooms=['inn','millShop','millEntry','millGrain','millPress','millVault','millStorage','millSluice'];
const noteItem={id:'note',name:'Emperor’s Note',detail:'Read it again from Inventory.'};
const gear={
  dagger:{name:'Dagger',bonus:1,flag:'equipped',slot:'weapon'},
  helmet:{name:strawHelmetItem.name,bonus:1,flag:'helmetEquipped',slot:'head'},
  armor:{name:'Straw Armor',bonus:1,flag:'armorEquipped',slot:'body'},
  bow:{name:'Grass Bow',bonus:1,flag:'bowEquipped',trait:'Ranged attacks',slot:'weapon'},
  shield:{name:'Grass Shield',bonus:1,flag:'shieldEquipped',slot:'shield'},
  sword:{name:'Straw Sword',bonus:2,flag:'swordEquipped',trait:'Longer melee reach',slot:'weapon'}
};
const ditchCart=object(ditchLayout.cart.x,ditchLayout.cart.z,ditchLayout.cart.w,ditchLayout.cart.d,ditchLayout.cart.h);
const pinnedWolf=object(ditchLayout.wolf.x-.15,ditchLayout.wolf.z,.78,.55,.55);
// Use the exposed parts of the model for damage, keeping movement collision separate.
const wolfTargets=[
  [-.36,.43,.24], // muzzle
  [-.29,.16,.28], // head
  [.11,.02,.31], // shoulder
  [-.38,-.21,.16] // braced forepaw
].map(([x,z,radius])=>({x:ditchLayout.wolf.x+x,z:ditchLayout.wolf.z+z,radius}));
const wolfLines=[
  ['Werewolf','You would have been here with me if you wouldn’t have betrayed us.'],
  ['Traveler','What do you mean? Who are you?'],
  ['Werewolf','Don’t lie to me, you know what happened.'],
  ['Traveler','Tell me who you are… tell me who I am.'],
  ['Werewolf','They really messed you up, didn’t they…']
];
let player, state;
let turnTime = 0;
let thoughtStart = 0;
let lastFrame;
const gameAudio=typeof createTravelerAudio==='function'?createTravelerAudio($('ps1-score')):null;
const heldKeys = new Map();
const touchDirections = new Map();
const guardInputs = new Set();
const gamepadInput={index:null,buttons:new Set(),repeatAt:Infinity,waitForRelease:false,blurred:false,unavailable:false,menuChoice:null};
let serial = 0;
const talkCamera={amount:0,x:.5,y:.5,room:null,pan:null,villagerLook:0,villagerYaw:0};
function cameraEase(t){return t*t*t*(t*(6*t-15)+10);}

function createMillSpiders(positions){
  return positions.map(([x,z],index)=>({x,z,hp:10,yaw:0,moving:false,steps:0,
    decision:.24+index*.31,deadAt:null}));
}
function reset(mode) {
  player = {x:0,z:1.8,fx:0,fz:1,height:0,stride:0,gait:0,walking:false,attack:0,bowShot:null,punch:null,knifeSwing:null,guard:0,lunge:null,raise:0,landing:0,air:null,platform:null,equipped:false,swordEquipped:false,armorEquipped:false,helmetEquipped:false,bowEquipped:false,shieldEquipped:false,raisingArmor:false,raisingItem:null};
  state = {mode,room:'inn',yardVisited:false,gateOpen:false,gateOpenedAt:0,yardGemsFound:false,
    inspectedWolf:null, dismissedWolf:null,broken:false,brokenAt:-1,gemOnFloor:false,gems:0,daggerTaken:false,
    dagger:'floor',armor:'cart',helmet:null,sword:'hidden',bow:null,shield:null,potion:0,arrow:null,shopStage:'hello',shopGreeting:null,shopCursor:0,shopNotice:'',returnToShop:false,
    grass:millLayout.grass.map(()=>({cutAt:null,gem:false})),hasPlank:false,bridgeBuilt:false,riverThought:false,packChoice:'dagger',
    hp:10,lifeStars:1,hurtUntil:0,wolfHp:ditchLayout.wolf.hp,wolfGreeted:false,wolfIntro:null,wolfSwipe:null,wolfRest:0,
    wolfGrowlAt:0,wolfHitUntil:0,wolfFinalAt:null,wolfFinalDialogue:false,ghostAt:null,
    chestOpen:false,shards:[],dialogue:[],notice:null,stepAt:0,
    grainCrates:grainLayout.crates.map(()=>null),note:null,noteReading:null,
    millGrateAt:null,millPotion:null,millPotionDropped:false,millWheelAt:0,
    millSpiders:createMillSpiders(millEntryLayout.spiders),pressSpiders:createMillSpiders(pressLayout.spiders),
    pressTimer:0,pressHit:false,
    storageCrates:storageLayout.crates.map(()=>null),storageRewards:shuffleStorageRewards(),
    storageDrops:[],storageStairsAt:null,
    sluiceBoss:newSluiceBoss(),raftZ:sluiceLayout.raftStart,drowningAt:null,scentUnlocked:false,sluiceEnding:null,
    vaultSpiders:createMillSpiders(vaultLayout.spiders),vaultPotion:null,vaultGem:null,
    vaultProgress:0,vaultGateAt:null,vaultChestOpen:false,
    vaultLeverMotion:vaultLayout.levers.map(()=>({from:-.46,to:-.46,at:0}))};
  turnTime=0;
  talkCamera.room=null;
  thoughtStart=1;
  setRain(false);
  syncScene();
  showPanel();
  syncHud();
}
function button(label, action) {
  const symbol=action==='circle'?'○ ':action==='cross'?'× ':'';
  return '<button class="menu-button" data-menu="'+action+'">'+symbol+label+'</button>';
}
function box(title, content, extra='') {
  return '<div class="panelbox '+extra+'"><h2>'+title+'</h2>'+content+'</div>';
}
function equippedIn(slot,loadout=player){
  return Object.keys(gear).find(id=>gear[id].slot===slot&&loadout[gear[id].flag]);
}
function statName(id){return gear[id].slot==='weapon'?'STR':'DEF';}
function baseBonus(id){return statName(id)+' +'+gear[id].bonus;}
function equipmentPatch(id,enabling){
  const {flag,slot}=gear[id];
  if(!enabling)return {[flag]:false};
  return Object.fromEntries(Object.entries(gear).filter(([,item])=>item.slot===slot)
    .map(([other,item])=>[item.flag,other===id]));
}
function defense(loadout=player){
  return 10+Object.entries(gear).reduce((total,[id,item])=>
    total+(statName(id)==='DEF'&&loadout[item.flag]?item.bonus:0),0);
}
function maxHP(loadout=player){return state.lifeStars*defense(loadout);}
function equipmentChoices(){return Object.keys(gear).filter(item=>state[item]==='pack');}
function packChoices(){return [...equipmentChoices(),...(state.potion?['potion']:[]),...(state.note==='pack'?['note']:[])];}
function maxStrength(loadout=player){return 10+(gear[equippedIn('weapon',loadout)]?.bonus??0);}
function usePackItem(item){
  if(item==='note'&&state.note==='pack'){
    openEmperorNote('inventory');
    return;
  }
  if(item==='potion'){
    if(!state.potion)return;
    if(state.hp>=maxHP()){
      state.packMessage='Health is already full';
      showPanel();
      return;
    }
    state.potion--;
    state.hp=Math.min(maxHP(),state.hp+10);
    state.packMessage='Potion used';
  }else{
    if(!gear[item]||state[item]!=='pack')return;
    Object.assign(player,equipmentPatch(item,!player[gear[item].flag]));
    state.hp=Math.min(state.hp,maxHP());
    state.packMessage='';
  }
  state.packChoice=item;
  tone([392,523]);
  showPanel();
  syncHud();
}
function selectMenu(direction,stopAtEnds=false){
  const delta=direction==='up'||direction==='left'?-1:1;
  if(state.mode==='inventory'){
    const choices=packChoices();
    if(!choices.length)return false;
    const current=choices.indexOf(state.packChoice);
    if(stopAtEnds&&(current+delta<0||current+delta>=choices.length))return false;
    state.packChoice=choices[current<0?0:(current+delta+choices.length)%choices.length];
    state.packMessage='';
  }else if(state.mode==='shop'){
    const count=state.shopStage==='choice'?2:state.shopStage==='buy'||state.shopStage==='sell'?millStockItems().length:0;
    if(!count||stopAtEnds&&(state.shopCursor+delta<0||state.shopCursor+delta>=count))return false;
    state.shopCursor=(state.shopCursor+delta+count)%count;
    state.shopNotice='';
  }else return false;
  sound('menu');
  showPanel();
  return true;
}
function revealMenuItem(list,item){
  if(!list||!item)return;
  const top=item.offsetTop,bottom=top+item.offsetHeight;
  if(top<list.scrollTop)list.scrollTop=top;
  else if(bottom>list.scrollTop+list.clientHeight)list.scrollTop=bottom-list.clientHeight;
}
function highlightControllerChoice(panel){
  const box=panel.querySelector?.('.panelbox');
  if(!box)return;
  for(const item of box.querySelectorAll('[data-menu]')){
    const selected=item.dataset.menu===gamepadInput.menuChoice;
    item.classList.toggle('controller-choice',selected);
    if(selected)revealMenuItem(box,item);
  }
}
function millStockItems(){
  return state.shopStage==='sell'?millResale.filter(({id})=>
    id==='potion'?state.potion>0:id==='plank'?state.hasPlank:state[id]==='pack'):millStock;
}
function selectButton(label, action, selected){
  return button(label,action).replace('class="menu-button"','class="menu-button'+(selected?' menu-selected':'')+'"');
}
function dialogueCaption(speaker,lines,actions,layout=''){
  const theme=speaker==='Traveler'?'traveler':(speaker==='Werewolf'||speaker==='Giant Werewolf')?'werewolf':'';
  return '<div class="conversation-caption '+layout+'" data-speaker="'+theme+'">'+
    '<div class="caption-text"><h2>'+speaker+'</h2>'+
    lines.map(line=>'<p>'+line+'</p>').join('')+'</div>'+
    '<div class="caption-actions">'+actions+'</div></div>';
}
function drawMillMenu(){
  if(state.shopStage==='hello')return dialogueCaption('Shopkeeper',['Hello!'],
    button('Continue','circle')+button('Back','cross'),'caption-wide-actions');
  if(state.shopStage==='choice')return dialogueCaption('Shopkeeper',['What can I get for you?'],
    selectButton('Buy','buy',state.shopCursor===0)+selectButton('Sell','sell',state.shopCursor===1)+
    button('Back','cross'),'caption-wide-actions');
  const buying=state.shopStage==='buy';
  const stock=millStockItems(),selected=stock[state.shopCursor];
  const rows=stock.map(({name,price,id},index)=>itemRow(id,name,
    '<span class="ledger-price">◆ '+(buying?price:resalePrice(price))+'</span>',index===state.shopCursor)).join('');
  const detail=selected?
    itemMark(selected.id,true)+'<h3>'+selected.name+'</h3>'+
      (gear[selected.id]?'<p>Base bonus '+baseBonus(selected.id)+'</p>'+equipmentPreview(selected.id,buying?'buy':'sell'):
        '<p>'+selected.detail+'</p>')+'<p class="ledger-hint">'+(buying?'○ Buy':'○ Sell')+'</p>':'<p>You have nothing to sell.</p>';
  const notice=state.shopNotice?'<p class="ledger-notice" role="status">'+state.shopNotice+'</p>':'';
  return ledger(buying?'Buy':'Sell','<div class="ledger-columns">'+
    '<div class="ledger-list">'+rows+'</div><aside class="ledger-detail">'+detail+notice+'</aside></div>',
    '<span class="ledger-hint">D-pad Move</span>'+button('Back','cross'));
}
const itemViews=['dagger','sword','armor','bow','shield','potion','plank','note','helmet'];
function itemMark(id,preview=false){
  const tile=itemViews.indexOf(id);
  if(tile<0)return '';
  return '<span class="item-mark'+(preview?' item-preview':'')+'" style="--item-tile:'+
    tile*100/(itemViews.length-1)+'%" aria-hidden="true"></span>';
}
function itemRow(id,name,tail,selected){
  return selectButton(itemMark(id)+'<span class="ledger-name">'+name+'</span>'+tail,id,selected);
}
function ledger(title,content,footer){
  return '<section class="ledger"><div class="ledger-heading"><h2>'+title+
    '</h2><span class="ledger-balance" aria-label="'+state.gems+' gems"><i>◆</i> '+state.gems+'</span></div>'+
    '<div class="ledger-content">'+content+'</div><div class="ledger-footer">'+footer+'</div></section>';
}
function equipmentComparison(id,enabling){
  const item=gear[id],current=equippedIn(item.slot);
  const stat=statName(id);
  const value=stat==='STR'?maxStrength:defense;
  return {stat,before:value(),after:value({...player,...equipmentPatch(id,enabling)}),
    replaces:enabling&&current!==id?current:null};
}
function equipmentPreview(id,mode='inventory'){
  const item=gear[id],equipped=player[item.flag];
  if(mode==='sell'&&!equipped)return '';
  const enabling=mode==='buy'||mode==='inventory'&&!equipped;
  const {stat,before,after,replaces}=equipmentComparison(id,enabling);
  const action=mode==='buy'?'If equipped':mode==='sell'?'Selling unequips this item':enabling?'○ Equip':'○ Unequip';
  const details=[replaces?'Replaces '+gear[replaces].name:'',enabling?item.trait:''].filter(Boolean).join(' · ');
  return '<p class="ledger-change"><span>'+stat+'</span><strong>'+before+' → '+after+'</strong></p>'+
    (details?'<p>'+details+'</p>':'')+'<p class="ledger-hint">'+action+'</p>';
}
function inventoryPanel(){
  const choices=packChoices();
  if(!choices.includes(state.packChoice))state.packChoice=choices[0];
  const selected=state.packChoice,item=gear[selected];
  const rows=choices.map(id=>{
    if(id==='potion')return itemRow(id,'Potion','<span class="ledger-quantity">×'+state.potion+'</span>',selected===id);
    if(id==='note')return itemRow(id,noteItem.name,'',selected===id);
    const {name,flag}=gear[id];
    if(player[flag])return itemRow(id,name,'<span class="ledger-equipped" aria-label="Equipped">✓</span>',selected===id);
    const {stat,before,after}=equipmentComparison(id,true);
    const delta=after-before;
    const change=delta>0?'+'+delta:delta<0?'−'+Math.abs(delta):'±0';
    return itemRow(id,name,'<span class="ledger-quantity" data-change="'+Math.sign(delta)+'">'+
      stat+' '+change+'</span>',selected===id);
  }).join('')+(state.hasPlank?'<div class="ledger-passive">'+itemMark('plank')+
    '<span class="ledger-name">Wooden Plank</span></div>':'');
  const detail=item?itemMark(selected,true)+'<h3>'+item.name+'</h3><p>Base bonus '+baseBonus(selected)+
    ' · '+item.slot[0].toUpperCase()+item.slot.slice(1)+'</p>'+equipmentPreview(selected):
    selected==='potion'?itemMark('potion',true)+'<h3>Potion</h3><p>Restores up to 10 HP.</p><p class="ledger-hint">○ Use</p>':
    selected==='note'?itemMark('note',true)+'<h3>'+noteItem.name+'</h3><p class="ledger-hint">○ Read</p>':
    state.hasPlank?itemMark('plank',true)+'<h3>Wooden Plank</h3><p>For the washout.</p>':'<p>Your pack is empty.</p>';
  const notice=state.packMessage?'<p class="ledger-notice" role="status">'+state.packMessage+'</p>':'';
  return ledger('Inventory','<div class="ledger-columns"><div class="ledger-list">'+rows+
    '</div><aside class="ledger-detail">'+detail+notice+'</aside></div>',
    '<span class="ledger-hint">D-pad Move</span>'+button('Status','stats')+button('Back','cross'));
}
function statusPanel(){
  const slots=['head','body','shield','weapon','accessory'].map(slot=>{
    const id=equippedIn(slot);
    return '<div class="equipment-slot"><dt>'+slot+'</dt><dd>'+
      (id?itemMark(id)+'<span>'+gear[id].name+'</span><small>('+baseBonus(id)+')</small>':
      '<span class="slot-empty">Empty</span>')+'</dd></div>';
  }).join('');
  return ledger('Equipment &amp; Status','<div class="status-stats"><div><span>HP</span><strong>'+
    state.hp+'<small> / '+maxHP()+'</small></strong><div class="status-health"><i style="width:'+100*state.hp/maxHP()+
    '%"></i></div></div><div><span>STR</span><strong>'+maxStrength()+'</strong></div><div><span>DEF</span><strong>'+
    defense()+'</strong></div></div><dl class="equipment-list">'+slots+'</dl>'+
    (state.scentUnlocked?'<section class="scent-skill"><h3>Skills</h3><strong><i aria-hidden="true"></i>Scent</strong><p>'+
      sluiceDescription+'</p></section>':''),
    button('Inventory','inventory')+button('Back','cross'));
}
function showPanel() {
  let html='';
  switch(state.mode){
    case 'title':
      html='<div class="title-panel"><small>PLAYSTATION-ERA EDITION</small><h1>The Traveler</h1><p>The Inn</p>'+button('Begin','circle')+'</div>';
      break;
    case 'cutscene': {
      const reveal=state.wolfIntro.stage;
      if(reveal==='line')html=dialogueCaption('Werewolf',['You came back.'],
        button('Continue','circle')+button('Skip','cross'),'caption-wide-actions');
      else if(reveal==='approach')html=button('Skip','cross');
      break;
    }
    case 'dialogue': {
      const [line,...description]=state.dialogue[0];
      html=dialogueCaption(line,description,button('Continue','circle'));
      break;
    }
    case 'paused':
      html=box('Paused',button('Resume','start')+(gameAudio?
        button('Music '+(gameAudio.musicEnabled?'on':'off'),'music')+
        button('Sound effects '+(gameAudio.effectsEnabled?'on':'off'),'effects')+
        button('Rain '+(gameAudio.rainEnabled?'on':'off'),'rain'):''));
      break;
    case 'inventory':
      html=inventoryPanel();
      break;
    case 'stats':
      html=statusPanel();
      break;
    case 'shop':
      html=drawMillMenu();
      break;
    case 'chest': {
      const available=[...Object.keys(gear),'note'].filter(item=>['pack','chest'].includes(state[item]));
      const label=item=>item==='note'?noteItem.name:gear[item].name;
      const list=place=>available.filter(item=>state[item]===place).map(label).join(', ')||'Empty';
      html=box('Storage Chest','<div class="pair"><div><b>Inventory</b><p>'+list('pack')+
        '</p></div><div><b>Chest</b><p>'+list('chest')+'</p></div></div>'+
        available.map(item=>button((state[item]==='pack'?'Store ':'Take ')+label(item),item)).join('')+button('Back','cross'));
      break;
    }
    case 'chapterEnd':
      html='<div class="chapter-message">…the journey continues soon…</div>';
      break;
    case 'end':
      html=box('The Mill','<p>The mill entrance is ahead.</p>'+button('Back to the road','circle'));
      break;
  }
  const panel=$('panel');
  const scrollTop=panel.querySelector?.('.ledger-list')?.scrollTop??0;
  panel.innerHTML=html;
  const list=panel.querySelector?.('.ledger-list');
  if(list){
    list.scrollTop=scrollTop;
    revealMenuItem(list,list.querySelector('.menu-selected'));
  }
  if(gamepadInput.menuChoice)highlightControllerChoice(panel);
}
function syncHud() {
  $('hud').hidden = state.mode==='title'||state.mode==='end'||state.mode==='cutscene'||state.mode==='chapterEnd';
  $('gems').value=state.gems;
  const life=$('life');
  const hpPerStar=defense();
  life.innerHTML=Array.from({length:state.lifeStars},(_,i)=>{
    const filled=Math.max(0,Math.min(1,state.hp/hpPerStar-i))*100;
    return '<span style="--life:'+filled+'%" aria-hidden="true">✶</span>';
  }).join('');
  life.setAttribute('aria-label','Life '+state.hp+' out of '+maxHP());
}
function setMode(mode) {
  if(state.mode!==mode)gamepadInput.menuChoice=null;
  state.mode=mode;
  showPanel();
  syncHud();
}
function dialogue(lines) {
  state.dialogue=lines;
  setMode('dialogue');
}
function near(point,r) {
  return Math.hypot(point[0]-player.x, point[1]-player.z)<=r;
}
function syncScene() {
  const labels={inn:'A low-poly medieval inn viewed from above',
    yard:'Rainy inn yard with two wooden gates',ditch:'A flooded forest ditch with an overturned cart',
    mill:'A rainy mill road with a grass field and timber shop',millShop:'A candlelit shop with shelves and a wooden counter',
    millEntry:'An old grain mill entry with a turning wheel and an iron grate',
    millGrain:'A granary with a turning millstone, sacks of grain, and wooden crates',
    millPress:'A mill press with a falling iron plate and two moving conveyor belts',
    millVault:'A stone vault with three numbered levers and an iron grate',
    millStorage:'A mill storeroom with ten breakable crates and a recessed stairway',
    millSluice:'A narrow mill sluice with a moving raft and a chest across the water'};
  canvas.setAttribute('aria-label',labels[state.room]);
  $('thought').textContent=state.room==='ditch'?'The crossing is washed out. I need to find a way across.':
    state.room==='yard'?yardThought:innThought;
}
function enterRoom(room) {
  const previous=state.room,isYard=room==='yard';
  state.room=room;
  const entry={
    inn:[0,3.76,-1],yard:previous==='ditch'?[0,5.92,-1]:[0,-4.58,1],
    ditch:previous==='mill'?[0,5.72,-1]:[0,-4.82,1],
    mill:previous==='millShop'?[millLayout.door[0],-.84,1]:
      previous==='millEntry'?[5.02,millLayout.rightExit,1]:[0,-4.90,1],
    millShop:[0,3.71,-1],
    millEntry:previous==='millGrain'?[0,-3.03,1]:[0,4.15,-1],
    millGrain:previous==='millPress'?[grainLayout.exit[0],-2.94,1]:[0,4.15,-1],
    millPress:previous==='millVault'?[0,-2.94,1]:
      previous==='millStorage'?[4.90,pressLayout.east[1],0,-1]:[0,4.15,-1],
    millVault:[0,4.15,-1],
    millStorage:previous==='millSluice'?[0,storageLayout.stairs.z+storageLayout.stairs.d/2+.43,1]:
      [-4.89,storageLayout.west[1],0,1],
    millSluice:[-4.89,sluiceLayout.west[1],0,1]
  }[room];
  const [x,z,fz,fx=0]=entry;
  Object.assign(player,{x,z,fx,fz,height:0,landing:0,air:null,platform:null,
    stride:0,gait:0,walking:false,attack:0,bowShot:null,punch:null,knifeSwing:null,guard:0,lunge:null,raise:0,raisingArmor:false,raisingItem:null});
  state.arrow=null;
  state.notice=null;
  state.wolfSwipe=null;
  state.wolfRest=turnTime+.60;
  state.wolfGrowlAt=turnTime+1.25;
  thoughtStart=isYard&&!state.yardVisited ? turnTime+1 : Infinity;
  if(isYard)state.yardVisited=true;
  setRain(!indoorRooms.includes(room));
  syncScene();
  syncHud();
}
function gatesPassable() {
  return state.gateOpen && turnTime-state.gateOpenedAt>=gateTravelTime;
}
function yardInteraction() {
  if(near([0,-5.04],.78) && Math.abs(player.x)<.80)return ['inn','Inn Door · Enter'];
  if(!state.gateOpen && player.z>-.53 && near(yardLayout.switch,1.01))return ['switch','Gate switch · Pull'];
  const wolf=yardLayout.wolves.findIndex(({x,z})=>near([x,z],.85));
  if(wolf>=0 && wolf!==state.dismissedWolf)return ['wolf','Dead Werewolf · Examine',wolf];
  if(!gatesPassable() && Math.abs(player.x)<1.01 && yardLayout.gates.some(z=>Math.abs(z-player.z)<.79))
    return ['info','The gates are locked'];
  if(!state.gateOpen && player.x>yardLayout.brokenLeft+.10 && player.x<yardLayout.brokenRight-.10 &&
    player.z<-.91 && player.z>-2.35)return ['jump','Broken fence · Jump'];
  return [];
}
function interaction() {
  if(state.room==='yard')return yardInteraction();
  if(state.room==='ditch')return ditchInteraction();
  if(state.room==='mill'||state.room==='millShop')return millInteraction();
  if(state.room==='millEntry')return millEntryInteraction();
  if(state.room==='millGrain')return grainInteraction();
  if(state.room==='millPress')return pressInteraction();
  if(state.room==='millVault')return vaultInteraction();
  if(state.room==='millStorage')return storageInteraction();
  if(state.room==='millSluice')return sluiceInteraction();
  if (!state.daggerTaken && near(locationOf.dagger,.98)) return ['dagger','Dagger · Pick up'];
  if (near(locationOf.chest,1.16)) return ['chest','Storage Chest · Open'];
  if (near(locationOf.door,1.12) && Math.abs(player.x)<.98) return ['door','Inn Door · Open'];
  if (!state.broken && near(locationOf.crate,1.31)) return ['crate','Wooden Crate · Strike'];
  return [];
}
function tone(notes,type='triangle',volume=.053){gameAudio?.tone(notes,type,volume);}
function sound(name){gameAudio?.play(name);}
function setRain(active){gameAudio?.setRain(active);}
function updateMusic(){
  if(!gameAudio)return;
  let cue='inn';
  if(state.room==='millShop')cue='shop';
  else if(state.room==='mill'||indoorRooms.includes(state.room)&&state.room!=='inn')cue='mill';
  else if(state.room==='yard'||state.room==='ditch')cue='woods';
  if(sluiceBossFighting())cue='werewolf';
  if(state.room==='ditch'&&state.wolfGreeted&&state.mode!=='cutscene'&&state.wolfHp>0)cue='werewolf';
  const speaking=state.mode==='dialogue'||state.mode==='cutscene';
  const level=document.hidden?0:state.mode==='paused'?.12:speaking?.25:.46;
  gameAudio.mix(cue,level);
}
function syncMusicToggle(){
  if(!gameAudio)return;
  const button=$('music-toggle'),status=gameAudio.musicStatus;
  const text=status==='waiting'?'Tap for music':status==='loading'?'Music loading':
    status==='unavailable'?'Retry music':status==='playing'?'Music playing':'Music off';
  if(button.textContent!==text){
    button.textContent=text;
    button.setAttribute('aria-pressed',String(gameAudio.musicEnabled));
  }
}
function unlockGameAudio(){
  if(!gameAudio)return;
  updateMusic();
  gameAudio.unlock();
  syncMusicToggle();
}
function yardAction(target,wolf) {
  if(target==='inn')enterRoom('inn');
  else if(target==='switch'){
    state.gateOpen=true;
    state.gateOpenedAt=turnTime;
    state.notice={text:'Both gates opened',until:turnTime+2.5};
    tone([126,170,202],'triangle',.052);
  }else if(target==='wolf'){
    state.inspectedWolf=wolf;
    dialogue([['Dead Werewolf']]);
  }else if(!target)strike(false);
}
function millInteraction(){
  if(state.room==='millShop'){
    if(player.z>-.79&&player.z<.18&&Math.abs(player.x+.26)<1.92)return ['clerk','Shopkeeper · Talk'];
    if(player.z>3.78&&Math.abs(player.x)<.85)return ['shopExit','Mill Road · Leave'];
    return [];
  }
  if(state.sword==='hidden'&&near(millLayout.hiddenSword,.55))return ['strawSword','Straw Sword · Pick up'];
  if(near(millLayout.flowerVillager,.97))return ['flowerVillager','Villager · Talk'];
  const [x,z]=millLayout.door;
  if(near([x,z],.78)&&Math.abs(player.x-x)<.70)return ['shopDoor','Mill Shop · Enter'];
  if(near([-5.05,millLayout.leftGate],.75))return ['info','The village gate is locked'];
  if(near(millLayout.serviceGate,1.12))return ['info','Latched from the mill side'];
  if(near([5.28,millLayout.rightExit],.85))return ['info','Road to the mill'];
  return [];
}
function millAction(target){
  if(target==='strawSword'){
    state.sword='pack';
    awardMillItem({id:'sword',name:'Straw Sword',detail:'Braided straw over a hardwood core. STR +2 when equipped.'},false);
  }else if(target==='flowerVillager')dialogue([['Villager','Hi.']]);
  else if(target==='shopDoor')enterRoom('millShop');
  else if(target==='shopExit')enterRoom('mill');
  else if(target==='clerk'){
    state.shopStage='hello';
    state.shopGreeting=0;
    setMode('shop');
    tone([260,390]);
  }else if(!target)strike(false);
}
function transact(item){
  if(state.shopStage==='sell'){
    if(item.id==='potion')state.potion--;
    else if(item.id==='plank')state.hasPlank=false;
    else if(item.id==='note')state.note=null;
    else{
      state[item.id]=null;
      Object.assign(player,equipmentPatch(item.id,false));
      state.hp=Math.min(state.hp,maxHP());
    }
    state.gems+=resalePrice(item.price);
    state.shopCursor=Math.max(0,Math.min(state.shopCursor,millStockItems().length-1));
    state.shopNotice=item.name+' sold';
    tone([300,370]);
    showPanel();
    syncHud();
    return;
  }
  if(item.id!=='potion'&&state[item.id])state.shopNotice='You already own this.';
  else if(state.gems<item.price)state.shopNotice='Not enough gems.';
  else{
    state.gems-=item.price;
    if(item.id==='potion')state.potion++;
    else state[item.id]='pack';
    awardMillItem(item,true);
    return;
  }
  showPanel();
}
function awardMillItem(item,bought){
  player.raise=1.35;
  player.raisingArmor=false;
  player.raisingItem=item.id;
  player.fx=0;
  player.fz=1;
  sound('item');
  state.returnToShop=bought;
  state.shopNotice='';
  dialogue([[item.name+(bought?' bought':' obtained'),item.detail]]);
}
function useShop(action){
  if(action==='cross'||action==='start'){
    if(['buy','sell'].includes(state.shopStage)){
      state.shopStage='choice';
      state.shopCursor=0;
      showPanel();
    }else setMode('play');
    return;
  }
  if(state.shopStage==='hello'&&action==='circle'){
    state.shopStage='choice';
    state.shopCursor=0;
    showPanel();
  }else if(state.shopStage==='choice'&&['circle','buy','sell'].includes(action)){
    state.shopStage=action==='circle'?(state.shopCursor?'sell':'buy'):action;
    state.shopCursor=0;
    state.shopNotice='';
    showPanel();
  }else if(['buy','sell'].includes(state.shopStage)){
    const items=millStockItems();
    const item=action==='circle'?items[state.shopCursor]:items.find(entry=>entry.id===action);
    if(item)transact(item);
  }
}

function cutGrass(x,z,dx,dz,reach){
  let nearest=-1,score=Infinity;
  for(const [i,patch] of millLayout.grass.entries()){
    if(state.grass[i].cutAt!==null)continue;
    const px=patch.x-x,pz=patch.z-z;
    const ahead=px*dx+pz*dz,side=Math.abs(px*dz-pz*dx);
    if(ahead<-.20 || ahead>reach || side>.39)continue;
    const distance=Math.hypot(px,pz);
    if(distance<score){nearest=i;score=distance;}
  }
  return cutGrassPatch(nearest);
}
function cutGrassPatch(index){
  if(index<0)return false;
  state.grass[index]={cutAt:turnTime,gem:millLayout.grass[index].gem};
  sound('blade');
  return true;
}
function advanceArrow(dt){
  const arrow=state.arrow;
  if(!arrow)return;
  const step=Math.min(arrow.remaining,dt*11.8);
  if(step<=0){state.arrow=null;return;}
  const nextX=arrow.x+arrow.dx*step,nextZ=arrow.z+arrow.dz*step;
  // Keep the established hit envelope for low targets while the shaft visually leaves the bow.
  const hitHeight=arrow.hitHeight??arrow.y;
  if(state.room==='mill'&&hitHeight<.96&&cutGrass(arrow.x,arrow.z,arrow.dx,arrow.dz,step+.19)){
    state.arrow=null;
    return;
  }
  const crates=millCrateSurfaces[state.room];
  if(crates){
    const times=millCrateTimes();
    const index=crates.findIndex((box,i)=>times[i]===null&&
      hitHeight<=box.h+.09&&overlaps(box,nextX,nextZ,.18));
    if(index>=0){breakMillCrate(index);state.arrow=null;return;}
  }
  if(sluiceBossFighting()&&hitHeight<1.95){
    const boss=state.sluiceBoss;
    if(swordTouches([[arrow.x,0,arrow.z],[nextX,0,nextZ]],boss.x,boss.z,.66)){
      state.arrow=null;
      sluiceBossHit(maxStrength());
      return;
    }
  }
  if(hitHeight<1.05&&millCombatSpiders()&&movable(nextX,nextZ,hitHeight)){
    const line=[[arrow.x,hitHeight,arrow.z],[nextX,hitHeight,nextZ]];
    const spider=millCombatSpiders().find(target=>target.hp>0&&swordTouches(line,target.x,target.z,millSpiderRadius));
    if(spider){hitMillSpider(spider,maxStrength());state.arrow=null;return;}
  }
  if(state.room==='ditch'&&state.wolfHp>0&&hitHeight<1.05&&overlaps(pinnedWolf,nextX,nextZ,.12)){
    damageWolf(11);
    state.arrow=null;
    return;
  }
  if(state.room==='inn'&&!state.broken&&hitHeight<=crate.h+.09&&overlaps(crate,nextX,nextZ,.03)){
    breakInnCrate();
    state.arrow=null;
    return;
  }
  if(!movable(nextX,nextZ,hitHeight)){state.arrow=null;return;}
  arrow.x=nextX;
  arrow.z=nextZ;
  arrow.remaining-=step;
  arrow.travel=(arrow.travel??0)+step;
}
function grainInteraction(){
  if(state.note==='floor'&&near(grainNoteDrop,1.12))return ['emperorNote','Emperor’s Note · Read'];
  if(near(grainLayout.exit,1.10))return ['info','Press room ahead'];
  return [];
}
function openEmperorNote(from){
  state.noteReading=from;
  sound('menu');
  dialogue([[noteItem.name,emperorNoteText]]);
}
function closeEmperorNote(){
  const from=state.noteReading;
  state.noteReading=null;
  if(from==='floor'){
    state.note='pack';
    awardMillItem(noteItem,false);
  }else setMode('inventory');
}
function millCrateTimes(){
  return state.room==='millStorage'?state.storageCrates:state.grainCrates;
}
function breakMillCrate(index){
  const times=millCrateTimes();
  if(times[index]!==null)return false;
  times[index]=turnTime;
  sound('crate');
  if(state.room==='millGrain'&&index===1)state.note='floor';
  if(state.room==='millStorage'){
    const reward=state.storageRewards[index];
    if(reward!==null){
      const {x,z}=millCrateSurfaces.millStorage[index];
      state.storageDrops.push({x,z,reward});
    }
    if(times.every(time=>time!==null)){
      state.storageStairsAt=turnTime;
      state.notice={text:'A stairway opens in the floor',until:turnTime+2.8};
      sound('storageReveal');
    }
    syncHud();
  }
  if(player.platform===millCrateSurfaces[state.room][index]){
    player.platform=null;
    player.air={elapsed:0,base:player.height,dir:null,fall:true};
  }
  return true;
}
function strikeMillCrate(fx,fz,reach){
  const crates=millCrateSurfaces[state.room];
  if(!crates||player.height>=1.04)return false;
  const times=millCrateTimes();
  let nearest=-1,distance=Infinity;
  for(const [i,box] of crates.entries()){
    if(times[i]!==null)continue;
    const dx=box.x-player.x,dz=box.z-player.z,along=dx*fx+dz*fz;
    const gap=Math.hypot(dx,dz);
    if(player.platform!==box&&(along<-.13||along>reach||Math.abs(dx*fz-dz*fx)>.62))continue;
    if(gap<distance){nearest=i;distance=gap;}
  }
  return nearest>=0&&breakMillCrate(nearest);
}
function millEntryGrateOpen(){
  return state.millGrateAt!==null&&turnTime-state.millGrateAt>=millGrateLift;
}
function millEntryInteraction(){
  const potion=state.millPotion;
  if(potion&&near([potion.x,potion.z],.82))return ['millPotion','Potion · Pick up'];
  if(state.millGrateAt===null&&near(millEntryLayout.lever,1.16))return ['millLever','Gate lever · Pull'];
  if(near(millEntryLayout.grate,1.1))return ['info',millEntryGrateOpen()?'Grain room ahead':'Iron grate'];
  return [];
}
function useMillEntry(target){
  if(target==='millPotion'){
    state.millPotion=null;
    state.potion++;
    awardMillItem({id:'potion',name:'Potion',detail:'Restores up to 10 HP.'},false);
  }else if(target==='millLever'){
    state.millGrateAt=turnTime;
    state.notice={text:'The iron grate rises',until:turnTime+2.4};
    sound('millGrate');
  }else strike(false);
}
function hitMillSpider(spider,damage){
  spider.hp=Math.max(0,spider.hp-damage);
  sound('wolfHit');
  if(spider.hp===0){
    spider.deadAt=turnTime;
    spider.moving=false;
    if(state.room==='millEntry'&&!state.millPotionDropped){
      state.millPotion={x:spider.x,z:spider.z};
      state.millPotionDropped=true;
    }else if(state.room==='millVault'){
      const defeated=state.vaultSpiders.filter(target=>target.hp===0).length;
      if(defeated===2)state.vaultPotion={x:spider.x,z:spider.z};
      if(defeated===state.vaultSpiders.length)state.vaultGem={x:spider.x,z:spider.z};
    }else if(state.room==='millSluice'){
      const boss=state.sluiceBoss;
      if(++boss.spidersDefeated%2===0)boss.potions.push({x:spider.x,z:spider.z});
    }
  }
  return true;
}
function millCombatSpiders(){
  switch(state.room){
    case 'millEntry':return state.millSpiders;
    case 'millPress':return state.pressSpiders;
    case 'millVault':return state.vaultSpiders;
    case 'millSluice':return state.sluiceBoss.spiders;
    default:return null;
  }
}
function spiderInReach(spider){
  return [.33,.67].every(t=>movable(player.x+(spider.x-player.x)*t,
    player.z+(spider.z-player.z)*t,player.height+.42));
}
function strikeMillSpider(fx,fz,reach,damage){
  const spiders=millCombatSpiders();
  if(!spiders||player.height>.73)return false;
  let closest=null,range=Infinity;
  for(const spider of spiders){
    if(spider.hp<=0)continue;
    const dx=spider.x-player.x,dz=spider.z-player.z;
    const along=dx*fx+dz*fz,across=Math.abs(dx*fz-dz*fx);
    const distance=Math.hypot(dx,dz);
    if(along<-.12||along>reach+.37||across>.69||distance>=range)continue;
    if(!spiderInReach(spider))continue;
    closest=spider;
    range=distance;
  }
  return closest?hitMillSpider(closest,damage):false;
}
function advanceMillSpiders(dt){
  for(const spider of millCombatSpiders()){
    if(spider.hp<=0)continue;
    spider.decision-=dt;
    if(spider.decision<=0){
      spider.moving=!spider.moving;
      spider.decision=(spider.moving?.40:.22)+Math.random()*.57;
      if(spider.moving)spider.yaw=Math.random()*Math.PI*2;
    }
    if(spider.moving){
      const pace=dt*1.44,x=spider.x+Math.sin(spider.yaw)*pace,z=spider.z+Math.cos(spider.yaw)*pace;
      const staysOnBank=!spider.bank||x*spider.bank>sluiceLayout.riverHalf+.25;
      if(staysOnBank&&Math.abs(x)<5.22&&z>-3.18&&z<4.09&&movable(x,z,0)){
        spider.x=x;
        spider.z=z;
        spider.steps+=dt;
      }else{
        spider.moving=false;
        spider.decision=.22;
      }
    }
    if(player.height<.38&&turnTime>=state.hurtUntil&&near([spider.x,spider.z],.55)){
      if(hurtTraveler(3,()=>{
        if(state.room==='millSluice')restartSluice();
        else enterRoom(state.room);
        state.hurtUntil=turnTime+.85;
        state.notice={text:'The spiders drove you back',until:turnTime+2.8};
      }))return true;
    }
  }
}
function vaultGateOpen(){
  return state.vaultGateAt!==null&&turnTime-state.vaultGateAt>=vaultGateLift;
}
function vaultInteraction(){
  const potion=state.vaultPotion;
  if(potion&&near([potion.x,potion.z],.68))return ['vaultPotion','Potion · Pick up'];
  if(vaultGateOpen()&&!state.vaultChestOpen&&player.z<vaultLayout.fenceZ&&near(vaultLayout.chest,1.24))
    return ['vaultChest','Treasure Chest · Open'];
  if(state.vaultGateAt===null){
    const lever=vaultLayout.levers.findIndex(spot=>near(spot,.98));
    if(lever!==-1)return ['vaultLever','Lever '+vaultMarks[lever]+' · Pull',lever];
    if(near(vaultLayout.clue,.82))return ['vaultClue','Maintenance Plate · Read'];
    if(near([0,vaultLayout.fenceZ],1.02))return ['info','The iron grate is locked'];
  }
  return [];
}
function pullVaultLever(index){
  const correct=index===vaultOrder[state.vaultProgress];
  state.vaultProgress=correct?state.vaultProgress+1:0;
  const pulled=vaultOrder.slice(0,state.vaultProgress);
  for(const [i,lever] of state.vaultLeverMotion.entries()){
    const target=pulled.includes(i)?.52:-.46;
    if(lever.to===target)continue;
    const fraction=Math.min(1,(turnTime-lever.at)/.22);
    const from=lever.from+(lever.to-lever.from)*fraction*fraction*(3-2*fraction);
    Object.assign(lever,{from,to:target,at:turnTime});
  }
  if(state.vaultProgress===vaultOrder.length){
    state.vaultGateAt=turnTime;
    state.notice={text:'The vault grate rises',until:turnTime+2.3};
    sound('millGrate');
  }else{
    state.notice={text:correct?'Gears engaged · '+state.vaultProgress+'/3':'The levers reset',until:turnTime+1.20};
    tone(correct?[196,262]:[147,110],'triangle',.042);
  }
}
function useMillVault(target,index){
  if(target==='vaultLever')pullVaultLever(index);
  else if(target==='vaultClue')dialogue([['Maintenance Plate','The three markings read '+vaultOrder.map(i=>vaultMarks[i]).join(' · ')+'.']]);
  else if(target==='vaultChest'){
    state.vaultChestOpen=true;
    state.helmet='pack';
    awardMillItem(strawHelmetItem,false);
  }else if(target==='vaultPotion'){
    state.vaultPotion=null;
    state.potion++;
    awardMillItem({id:'potion',name:'Potion',detail:'Restores up to 10 HP.'},false);
  }else strike(false);
}
function pressInteraction(){
  if(near(pressLayout.north,1.04))return ['info','Lever room ahead'];
  if(near(pressLayout.east,1.04))return ['info','Storage room ahead'];
  return [];
}
function storageInteraction(){
  const {x,z,d}=storageLayout.stairs;
  if(state.storageStairsAt!==null&&near([x,z+d/2+.28],.92))return ['info','Stairs to the sluice'];
  return [];
}
function collectStorageDrop(){
  if(player.height>=.32)return;
  const index=state.storageDrops.findIndex(({x,z})=>near([x,z],.57));
  if(index<0)return;
  const [{reward}]=state.storageDrops.splice(index,1);
  if(reward==='star'){
    const extraHP=defense();
    state.lifeStars++;
    state.hp+=extraHP;
    state.notice={text:'Life Star acquired · Max HP +'+extraHP,until:turnTime+3};
    sound('item');
  }else{
    state.gems+=reward;
    state.notice={text:'Found '+reward+' gems',until:turnTime+2.5};
    sound('gem');
  }
  syncHud();
}
function advanceMillPress(dt){
  const before=pressPhase(state.pressTimer);
  state.pressTimer=(state.pressTimer+dt)%pressTiming.cycle;
  const phase=pressPhase(state.pressTimer);
  if(phase==='warning'&&before!==phase)sound('pressWarning');
  if(phase==='down'&&before!==phase)sound('pressImpact');
  if(phase!=='down')state.pressHit=false;
  if(advanceMillSpiders(dt))return;
  if(phase==='down'&&!state.pressHit&&turnTime>=state.hurtUntil&&overlaps(pressPlate,player.x,player.z,.09)){
    state.pressHit=true;
    hurtTraveler(3,()=>{
      enterRoom('millPress');
      state.pressTimer=0;
      state.pressHit=false;
      state.hurtUntil=turnTime+.85;
      state.notice={text:'The press drove you back',until:turnTime+2.8};
    },false);
  }
}
function ditchInteraction(){
  const {cart,plank,crossing}=ditchLayout;
  if(!state.bridgeBuilt&&!state.hasPlank&&near(plank,.76))return ['plank','Wooden Plank · Pick up'];
  if(state.armor==='cart'&&near([cart.x+1.11,cart.z+.34],1.02))return ['armor','Overturned Cart · Search'];
  if(!state.bridgeBuilt && player.z>crossing.start-.93 && player.z<crossing.start && Math.abs(player.x)<1.03)
    return state.hasPlank?['bridge','Wooden Plank · Lay']:['info','Washed-out crossing'];
  return [];
}
function ditchAction(target){
  if(target==='armor'){
    state.armor='pack';
    player.raise=1.35;
    player.raisingArmor=true;
    player.raisingItem=null;
    player.fx=0;
    player.fz=1;
    sound('item');
    dialogue([['Straw Armor obtained','Woven straw tied with cord.','DEF +1 when equipped.']]);
  }else if(target==='plank'){
    state.hasPlank=true;
    state.notice={text:'Wooden Plank obtained',until:turnTime+2.6};
    sound('item');
  }else if(target==='bridge'){
    state.hasPlank=false;
    state.bridgeBuilt=true;
    thoughtStart=Infinity;
    state.notice={text:'Crossing repaired',until:turnTime+2.6};
    tone([196,294,392]);
  }else if(!target)strike(false);
}

function exposedWolfTarget(fx,fz,reach,width){
  if(state.room!=='ditch'||state.wolfHp<=0||player.height>.80)return null;
  let nearest=null,nearestDistance=Infinity;
  for(const target of wolfTargets){
    const dx=target.x-player.x,dz=target.z-player.z;
    const ahead=dx*fx+dz*fz,side=Math.abs(dx*fz-dz*fx);
    const distance=Math.hypot(dx,dz);
    if(distance>=nearestDistance || distance>reach+target.radius || ahead<-.12 ||
      side>width+target.radius)continue;
    // The cart must not shield a target on the player's side of its bed.
    if([.25,.50,.75].some(f=>overlaps(ditchCart,player.x+dx*f,player.z+dz*f)))continue;
    nearest=target;
    nearestDistance=distance;
  }
  return nearest;
}
function hitPinnedWolf(weapon,fx,fz,reach=1.15){
  const blade=blades[weapon];
  if(!exposedWolfTarget(fx,fz,blade?.wolfReach??reach,blade?.width??.43))return false;
  damageWolf(blade?.damage??10);
  return true;
}
function damageWolf(damage){
  state.wolfHp=Math.max(0,state.wolfHp-damage);
  state.wolfHitUntil=turnTime+.16;
  sound('wolfHit');
  if(state.wolfHp===0){
    state.wolfSwipe=null;
    state.wolfFinalAt=turnTime+.75;
  }
}

function beginWolfReveal(){
  state.wolfGreeted=true;
  state.wolfIntro={stage:'approach',elapsed:0,zoom:0};
  const {x,z}=ditchLayout.wolf;
  const dx=x-player.x,dz=z-player.z,dist=Math.hypot(dx,dz)||1;
  Object.assign(player,{fx:dx/dist,fz:dz/dist,walking:false,gait:0,guard:0,
    attack:0,bowShot:null,punch:null,knifeSwing:null,lunge:null});
  state.arrow=null;
  state.wolfSwipe=null;
  clearInput();
  setMode('cutscene');
  tone([56,42],'sine',.032);
}
function finishWolfReveal(){
  const intro=state.wolfIntro;
  if(intro.stage==='exit')return;
  Object.assign(intro,{stage:'exit',elapsed:0,initialZoom:intro.zoom});
  showPanel();
}
function advanceWolfReveal(dt){
  const intro=state.wolfIntro;
  intro.elapsed+=dt;
  if(intro.stage==='approach'){
    const t=Math.min(1,intro.elapsed/wolfRevealTime);
    intro.zoom=cameraEase(t);
    if(t===1){
      intro.stage='line';
      showPanel();
    }
  }else if(intro.stage==='exit'){
    const t=Math.min(1,intro.elapsed/wolfRevealExit);
    intro.zoom=intro.initialZoom*(1-cameraEase(t));
    if(t===1){
      state.wolfIntro=null;
      state.wolfRest=turnTime+.75;
      state.wolfGrowlAt=turnTime+1.25;
      setMode('play');
    }
  }
}

function hurtTraveler(damage,respawn,blockable=true){
  const blocked=blockable&&isGuarding();
  state.hp=Math.max(0,state.hp-damage*(blocked?.5:1));
  if(blocked){
    sound('guard');
    state.notice={text:'Blocked',until:turnTime+.55};
  }
  const defeated=state.hp===0;
  if(defeated){
    state.hp=maxHP();
    respawn();
  }else state.hurtUntil=turnTime+.65;
  syncHud();
  return defeated;
}
function advanceWolf(){
  if(state.wolfFinalAt!==null){
    if(turnTime>=state.wolfFinalAt){
      state.wolfFinalAt=null;
      state.wolfFinalDialogue=true;
      dialogue([...wolfLines]);
    }
    return;
  }
  if(state.wolfHp<=0)return;
  const dx=player.x-pinnedWolf.x,dz=player.z-pinnedWolf.z,distance=Math.hypot(dx,dz);
  if(turnTime>=state.wolfGrowlAt){
    sound('growl');
    state.wolfGrowlAt=turnTime+4.8;
  }
  if(!state.wolfGreeted&&!player.air&&distance<2.06){
    beginWolfReveal();
    return;
  }
  const swipe=state.wolfSwipe;
  if(swipe){
    const elapsed=turnTime-swipe.start;
    if(!swipe.resolved && elapsed>=.31){
      swipe.resolved=true;
      sound('claws');
      const ahead=dx*swipe.dx+dz*swipe.dz,side=dx*swipe.dz-dz*swipe.dx;
      if(player.height<.46 && turnTime>=state.hurtUntil && ahead>=0 && ahead<=1.37 && Math.abs(side)<.54){
        hurtTraveler(3,()=>{
          state.wolfHp=ditchLayout.wolf.hp;
          state.wolfHitUntil=0;
          state.wolfGreeted=false;
          state.hurtUntil=0;
          enterRoom('ditch');
          state.notice={text:'The werewolf drove you back',until:turnTime+2.8};
        });
      }
    }
    if(elapsed>=.57){
      state.wolfSwipe=null;
      state.wolfRest=turnTime+.58;
    }
  }else if(distance<=1.25 && distance>0 && turnTime>=state.wolfRest){
    state.wolfSwipe={start:turnTime,dx:dx/distance,dz:dz/distance,resolved:false};
  }
}
function takeDagger(){
  state.daggerTaken=true;
  state.dagger='pack';
  player.fx=0;player.fz=1;
  player.raise=1.1;
  player.raisingArmor=false;
  player.raisingItem=null;
  sound('item');
  dialogue([['Dagger obtained'],['(Press SELECT to view inventory and add equipment)']]);
}
function breakInnCrate(){
  state.broken=true;
  state.brokenAt=turnTime;
  state.gemOnFloor=true;
  if(player.platform===crate){
    player.platform=null;
    player.air={elapsed:0,base:player.height,dir:null,fall:true};
  }
  sound('crate');
}
const blades={
  dagger:{damage:11,wolfReach:1.44,width:.66,grassReach:1.37,crateReach:1.66},
  sword:{damage:12,wolfReach:1.76,width:.73}
};
function advanceBowShot(dt){
  const shot=player.bowShot;
  if(!shot)return;
  const before=shot.elapsed;
  shot.elapsed+=dt;
  if(before<bowReleaseTime&&shot.elapsed>=bowReleaseTime){
    const [x,y,z]=bowArrowTip(bowShotPose(bowReleaseTime));
    const {fx:dx,fz:dz}=shot;
    state.arrow={x:player.x+x*travelerWidth*dz+z*dx,y:player.height+y+.56*.16,
      z:player.z-x*travelerWidth*dx+z*dz,dx,dz,remaining:9.2,travel:0,drop:.12,
      hitHeight:player.height+.69};
    sound('bowRelease');
  }
  if(shot.elapsed>=bowShotDuration)player.bowShot=null;
}
function strike(autoAim) {
  if(player.attack>0)return;
  if(player.bowEquipped){
    if(state.arrow)return;
    player.attack=bowShotDuration;
    player.bowShot={fx:player.fx,fz:player.fz,elapsed:0};
    sound('bowDraw');
    return;
  }
  if(autoAim && !player.air && player.platform!==crate) {
    const dx=crate.x-player.x,dz=crate.z-player.z,dist=Math.hypot(dx,dz);
    if(dist>.01){player.fx=dx/dist;player.fz=dz/dist;}
  }
  let {fx,fz}=player;
  const weapon=player.swordEquipped?'sword':player.equipped?'dagger':null;
  if(weapon){
    player.attack=.28;
    const {wolfReach,width}=blades[weapon];
    const target=exposedWolfTarget(fx,fz,wolfReach,width);
    if(target){
      const facing=Math.atan2(fx,fz),toward=Math.atan2(target.x-player.x,target.z-player.z);
      const delta=Math.atan2(Math.sin(toward-facing),Math.cos(toward-facing));
      const angle=facing+Math.max(-.43,Math.min(.43,delta));
      fx=Math.sin(angle);
      fz=Math.cos(angle);
    }
    player.knifeSwing={fx,fz,weapon,elapsed:0,hit:false};
    return;
  }
  player.attack=punchDuration;
  player.punch={fx,fz};
}
function impactMelee(weapon,fx,fz,shoulder=false){
  const blade=blades[weapon];
  if(sluiceBossFighting()&&player.height<1.5){
    const boss=state.sluiceBoss,dx=boss.x-player.x,dz=boss.z-player.z;
    const along=dx*fx+dz*fz,across=Math.abs(dx*fz-dz*fx);
    if(along>=-.25&&along<=(blade?.wolfReach??(shoulder?1.06:1.16))+.37&&across<.82)
      return sluiceBossHit(blade?.damage??10);
  }
  if(!blade && hitPinnedWolf(null,fx,fz,shoulder ? .82:1.15))return true;
  if(strikeMillCrate(fx,fz,blade?.crateReach??(shoulder ? .94:1.35)))return true;
  if(strikeMillSpider(fx,fz,blade?.grassReach??(shoulder ? .80:1.04),blade?.damage??10))return true;
  if(state.room==='mill'&&player.height<.73&&cutGrass(player.x,player.z,fx,fz,blade?.grassReach??(shoulder ? .80:1.04)))return true;
  const dx=crate.x-player.x,dz=crate.z-player.z;
  const forward=dx*fx+dz*fz;
  const range=blade?.crateReach??(shoulder ? .94:1.35);
  const side=Math.abs(dx*fz-dz*fx);
  if(state.room==='inn' && !state.broken && player.height<1.1 &&
     ((forward>=-.10 && forward<range && side<.55)||player.platform===crate)){
    breakInnCrate();
    return true;
  }
  if(!shoulder)sound(blade?'blade':'punch');
  return false;
}
// Test the drawn blade through the active sweep, including the tip and lateral follow-through.
function swordTouches([[ax,,az],[bx,,bz]],x,z,radius){
  const dx=bx-ax,dz=bz-az;
  const lengthSquared=dx*dx+dz*dz;
  const along=lengthSquared>0?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/lengthSquared)):0;
  return Math.hypot(x-ax-along*dx,z-az-along*dz)<=radius+.06;
}
function swordImpact(swing,time){
  const blade=strawSwordSegment(player,swing,time);
  if(state.room==='ditch'&&state.wolfHp>0&&player.height<=.80){
    for(const target of wolfTargets){
      if(!swordTouches(blade,target.x,target.z,target.radius))continue;
      if([.25,.50,.75].some(f=>overlaps(ditchCart,
        player.x+(target.x-player.x)*f,player.z+(target.z-player.z)*f)))continue;
      damageWolf(blades.sword.damage);
      return true;
    }
  }else if(sluiceBossFighting()&&player.height<1.5&&
    swordTouches(blade,state.sluiceBoss.x,state.sluiceBoss.z,.75)){
    return sluiceBossHit(blades.sword.damage);
  }else if(millCrateSurfaces[state.room]&&player.height<1.04){
    const times=millCrateTimes();
    const index=millCrateSurfaces[state.room].findIndex((box,i)=>times[i]===null&&
      (player.platform===box||swordTouches(blade,box.x,box.z,box.w*.54)));
    return index>=0&&breakMillCrate(index);
  }else if(player.height<.73&&millCombatSpiders()){
    const spider=millCombatSpiders().find(target=>target.hp>0&&
      swordTouches(blade,target.x,target.z,millSpiderRadius)&&spiderInReach(target));
    return spider?hitMillSpider(spider,blades.sword.damage):false;
  }else if(state.room==='mill'&&player.height<.73){
    const index=millLayout.grass.findIndex(({x,z},i)=>
      state.grass[i].cutAt===null&&swordTouches(blade,x,z,.25));
    return cutGrassPatch(index);
  }else if(state.room==='inn'&&!state.broken&&player.height<1.1&&
    (player.platform===crate||swordTouches(blade,crate.x,crate.z,.48))){
    breakInnCrate();
    return true;
  }
  return false;
}
function advanceStrawSword(swing,previous){
  if(previous<strawSwordActiveStart&&swing.elapsed>=strawSwordActiveStart)
    sound('sword');
  if(swing.hit)return;
  const start=Math.max(strawSwordActiveStart,previous);
  const end=Math.min(strawSwordActiveEnd,swing.elapsed);
  if(start>end)return;
  const steps=Math.max(1,Math.ceil((end-start)/.008));
  for(let i=0;i<=steps&&!swing.hit;i++)swing.hit=swordImpact(swing,start+(end-start)*i/steps);
}

function advanceKnifeSwing(dt){
  const swing=player.knifeSwing;
  if(!swing)return;
  const previous=swing.elapsed;
  swing.elapsed+=dt;
  if(swing.weapon==='sword')advanceStrawSword(swing,previous);
  else{
    if(swing.elapsed>=knifeImpact && previous<=knifeImpactEnd && !swing.hit){
      swing.hit=hitPinnedWolf(swing.weapon,swing.fx,swing.fz);
    }
    if(previous<knifeImpact && swing.elapsed>=knifeImpact && !swing.hit){
      impactMelee(swing.weapon,swing.fx,swing.fz);
    }
  }
  if(player.attack===0)player.knifeSwing=null;
}
function isGuarding(){
  return state.mode==='play'&&guardInputs.size>0&&player.attack===0&&!player.lunge;
}
function startShoulderLunge(){
  if(player.air||player.attack>0||player.lunge||isGuarding())return;
  player.lunge={fx:player.fx,fz:player.fz,elapsed:0,hit:false,stopped:false};
  player.walking=false;
  sound('shoulder');
}
function advanceShoulderLunge(dt){
  const lunge=player.lunge;
  const {duration,driveStart,driveEnd,distance}=shoulderLunge;
  const before=lunge.elapsed;
  lunge.elapsed=Math.min(duration,before+dt);
  const travelAt=time=>distance*Math.max(0,Math.min(1,(time-driveStart)/(driveEnd-driveStart)));
  const travel=travelAt(lunge.elapsed)-travelAt(before);
  if(travel>0&&!lunge.stopped&&state.wolfFinalAt===null){
    const steps=Math.ceil(travel/.09);
    for(let i=0;i<steps;i++){
      if(!lunge.hit)lunge.hit=impactMelee(null,lunge.fx,lunge.fz,true);
      if(state.mode!=='play')return;
      if(state.wolfFinalAt!==null)break;
      if(!moveToward(lunge.fx,lunge.fz,travel/steps)){
        lunge.stopped=true;
        break;
      }
      if(!lunge.hit)lunge.hit=impactMelee(null,lunge.fx,lunge.fz,true);
      if(state.mode!=='play')return;
      if(state.wolfFinalAt!==null)break;
    }
  }
  if(lunge.elapsed>=duration)player.lunge=null;
}

function direction() {
  let latest=[null,-1];
  for (const input of [...heldKeys.values(),...touchDirections.values()]) {
    if(input[1]>latest[1])latest=input;
  }
  return latest[0];
}
function jump() {
  if (player.air) return;
  player.air={elapsed:0,base:player.height,dir:direction(),fall:false};
  player.landing=0;
  player.platform=null;
  sound('jump');
}
function stopAirDirection() {
  if(player.air?.dir && direction()!==player.air.dir)player.air.dir=null;
}
function press(action) {
  unlockGameAudio();
  switch(state.mode) {
    case 'title':
      if(action==='circle'||action==='start') {reset('play');tone([174,261],'sine',.035);}
      return;
    case 'end':
      if(action==='circle'||action==='cross'||action==='start'){
        player.x=5.05;
        player.fx=-1;
        player.fz=0;
        setRain(true);
        setMode('play');
      }
      return;
    case 'chapterEnd':return;
    case 'cutscene':
      if(action==='cross'||action==='circle'&&state.wolfIntro.stage==='line')finishWolfReveal();
      return;
    case 'dialogue':
      if(state.noteReading&&(action==='circle'||action==='cross')){
        closeEmperorNote();
        return;
      }
      if(action==='circle'){
        state.dialogue.shift();
        advanceSluiceDialogue();
        if(state.inspectedWolf!==null){
          const wolf=state.inspectedWolf;
          state.dismissedWolf=wolf;
          state.inspectedWolf=null;
          if(wolf===0 && !state.yardGemsFound){
            state.yardGemsFound=true;
            state.gems+=5;
            sound('gem');
            dialogue([['Found 5 gems']]);
            return;
          }
        }
        if(!state.dialogue.length && state.wolfFinalDialogue){
          state.wolfFinalDialogue=false;
          state.ghostAt=turnTime;
          tone([392,294,196]);
        }
        const nextMode=state.dialogue.length?'dialogue':state.returnToShop?'shop':'play';
        if(nextMode==='shop')state.returnToShop=false;
        setMode(nextMode);
      }
      return;
    case 'shop':
      useShop(action);
      return;
    case 'paused':
      if(gameAudio&&['music','effects','rain'].includes(action)){
        if(action==='music'){
          gameAudio.setMusicEnabled(!gameAudio.musicEnabled);
          updateMusic();
          syncMusicToggle();
        }else if(action==='rain')gameAudio.setRainEnabled(!gameAudio.rainEnabled);
        else gameAudio.setEffectsEnabled(!gameAudio.effectsEnabled);
        showPanel();
        return;
      }
      if(action==='start'||action==='cross'||action==='circle')setMode('play');
      return;
    case 'chest':
      if(action==='cross'){
        state.chestOpen=false;
        setMode('play');
      }else{
        const item=action==='circle'?[...Object.keys(gear),'note'].find(id=>['pack','chest'].includes(state[id])):action;
        if((item!=='note'&&!gear[item])||!['pack','chest'].includes(state[item]))return;
        state[item]=state[item]==='pack'?'chest':'pack';
        if(state[item]==='chest'&&gear[item]){
          player[gear[item].flag]=false;
          state.hp=Math.min(state.hp,maxHP());
        }
        showPanel();
        syncHud();
        tone([300,370]);
      }
      return;
    case 'inventory':
    case 'stats':
      if(action==='stats'||action==='inventory'){
        setMode(action);
        return;
      }
      if(action==='cross')setMode('play');
      if(action==='select')setMode(state.mode==='inventory'?'stats':'play');
      if(state.mode==='inventory'){
        if(action==='circle')usePackItem(state.packChoice);
        else if(packChoices().includes(action))usePackItem(action);
      }
      return;
    case 'play':
      if(state.wolfFinalAt!==null||sluiceLocksControls())return;
      if(action==='start')setMode('paused');
      if(action==='select'){state.packMessage='';setMode('inventory');}
      if(action==='cross'&&!player.lunge)jump();
      if(action==='square')startShoulderLunge();
      if(action==='circle'&&!player.lunge&&!isGuarding()){
        const [target,,wolf]=player.air?[]:interaction();
        if(state.room==='yard')yardAction(target,wolf);
        else if(state.room==='ditch')ditchAction(target);
        else if(state.room==='mill'||state.room==='millShop')millAction(target);
        else if(state.room==='millEntry')useMillEntry(target);
        else if(state.room==='millGrain'){
          if(target==='emperorNote')openEmperorNote('floor');
          else strike(false);
        }
        else if(state.room==='millPress'||state.room==='millStorage')strike(false);
        else if(state.room==='millVault')useMillVault(target,wolf);
        else if(state.room==='millSluice')sluiceAction(target,wolf);
        else if(target==='dagger')takeDagger();
        else if(target==='chest'){
          state.chestOpen=true;
          sound('chest');
          setMode('chest');
        }else if(target==='door'){
          enterRoom('yard');
        }else strike(target==='crate');
      }
  }
}
function overlaps(surface,x,z,extra=0) {
  return Math.abs(surface.x-x)<surface.w/2+extra && Math.abs(surface.z-z)<surface.d/2+extra;
}
function movementSurfaces() {
  if(state.room==='yard')return gatesPassable()?yardObstacles:[...yardObstacles,...yardGates];
  if(state.room==='ditch')return state.wolfHp>0?[ditchCart,pinnedWolf]:[ditchCart];
  if(state.room==='mill')return roadObstacles;
  if(state.room==='millShop')return shopObstacles;
  if(state.room==='millPress')return pressObstacles;
  if(state.room==='millSluice')return sluiceObstacles;
  if(state.room==='millVault')return vaultGateOpen()?vaultWalls:[...vaultWalls,vaultGrate];
  if(state.room==='millGrain')return [...grainObstacles,...millCrateSurfaces.millGrain.filter((_,i)=>state.grainCrates[i]===null)];
  if(state.room==='millStorage'){
    const intact=millCrateSurfaces.millStorage.filter((_,i)=>state.storageCrates[i]===null);
    return [...storageObstacles,...intact,...(state.storageStairsAt!==null?[storageOpening]:[])];
  }
  if(state.room==='millEntry')return millEntryGrateOpen()?millEntryObstacles:[...millEntryObstacles,millEntryGrate];
  return state.broken?solids:[...solids,crate];
}
function movable(x,z,height) {
  const {start,end,half}=ditchLayout.crossing;
  if(state.room==='ditch' && z>=start && z<=end && (!state.bridgeBuilt || Math.abs(x)>=half-.12))return false;
  return !movementSurfaces().some(s=>height<s.h-.035 && overlaps(s,x,z,.18));
}
function moveToward(dx,dz,distance){
  const bounds={inn:innBounds,yard:yardLayout.bounds,ditch:ditchLayout.bounds,mill:roadBounds,millShop:shopBounds,millEntry:millEntryLayout.bounds,millGrain:grainLayout.bounds,millPress:pressLayout.bounds,millVault:vaultLayout.bounds,millStorage:storageLayout.bounds,millSluice:sluiceLayout.bounds}[state.room];
  const x=Math.min(bounds.right,Math.max(bounds.left,player.x+dx*distance));
  const z=Math.min(bounds.far,Math.max(bounds.near,player.z+dz*distance));
  if((x===player.x&&z===player.z)||!movable(x,z,player.height))return false;
  player.x=x;
  player.z=z;
  return true;
}
function move(dt,dir) {
  player.walking=false;
  if(!dir)return;
  const [dx,dz]=vectors[dir];
  player.fx=dx;player.fz=dz;
  const jumpingAcrossSluice=state.room==='millSluice'&&player.air&&dx!==0&&Math.abs(player.x)<1.75;
  const pace=dt*(player.air?(jumpingAcrossSluice?1.98:3.36):isGuarding()?1.48:3.12);
  player.walking=moveToward(dx,dz,pace)&&!player.air;
  if(player.walking){
    player.stride=(player.stride+dt*(isGuarding()?7.4:11.5))%(2*Math.PI);
    if(turnTime-state.stepAt>.25){
      sound(indoorRooms.includes(state.room)?'stepIndoor':'stepOutdoor');
      state.stepAt=turnTime;
    }
  }
}
function advancePlay(dt) {
  turnTime+=dt;
  if(sluiceLocksControls()){
    advanceSluiceSpecial(dt);
    return;
  }
  const attackBefore=player.attack;
  player.attack=Math.max(0,attackBefore-dt);
  if(player.punch){
    const contact=punchDuration-punchImpact;
    if(attackBefore>contact&&player.attack<=contact)impactMelee(null,player.punch.fx,player.punch.fz);
    if(player.attack===0)player.punch=null;
  }
  player.guard=isGuarding()?Math.min(1,player.guard+dt/.19):Math.max(0,player.guard-dt/.23);
  player.landing=Math.max(0,player.landing-dt/.14);
  advanceArrow(dt);
  advanceKnifeSwing(dt);
  if(state.mode!=='play')return;
  if(state.room==='ditch' && state.wolfFinalAt!==null){
    if(player.lunge)advanceShoulderLunge(dt);
    player.walking=false;
    player.gait=Math.max(0,player.gait-dt/.15);
    advanceWolf();
    return;
  }
  const air=player.air;
  if(air){
    const prior=player.height;
    air.elapsed+=dt;
    const t=air.elapsed/.53;
    air.progress=Math.min(1,t);
    player.height=air.fall?Math.max(0,air.base-air.elapsed*3.8):
      Math.max(0,air.base*(1-t)+5.15*t*(1-t));
    move(dt,air.dir);
    if(player.height<prior){
      const surfaces=movementSurfaces();
      const landing=surfaces.find(s=>s.standable&&overlaps(s,player.x,player.z,.05)&&prior>=s.h&&player.height<=s.h);
      if(landing){
        player.height=landing.h;
        player.platform=landing;
        player.air=null;
        player.landing=1;
        sound('land');
      }
    }
    if(player.air && player.height<=0){
      player.air=null;
      player.landing=1;
    }
  }else{
    if(player.lunge)advanceShoulderLunge(dt);
    else move(dt,direction());
    if(player.platform&&!overlaps(player.platform,player.x,player.z,.05)){
      player.lunge=null;
      player.platform=null;
      player.air={elapsed:0,base:player.height,dir:direction(),fall:true};
    }
  }
  if(player.bowShot)advanceBowShot(dt);
  player.gait=player.walking&&!player.air&&!player.lunge?
    Math.min(1,player.gait+dt/.16):Math.max(0,player.gait-dt/.15);
  if(state.room==='inn' && state.gemOnFloor && player.height<.24 && near(locationOf.crate,.58)){
    state.gemOnFloor=false;
    state.gems+=5;
    state.notice={text:'Found 5 gems',until:turnTime+3};
    syncHud();
    sound('gem');
  }
  if(state.room==='yard'){
    if(state.dismissedWolf!==null){
      const {x,z}=yardLayout.wolves[state.dismissedWolf];
      if(!near([x,z],1.02))state.dismissedWolf=null;
    }
    if(!player.air && Math.abs(player.x)<.76){
      if(player.fz<0 && player.z<=-5.02)enterRoom('inn');
      else if(player.z>=6.60 && gatesPassable())enterRoom('ditch');
    }
  }else if(state.room==='ditch'){
    const {start}=ditchLayout.crossing;
    if(!state.bridgeBuilt&&!state.riverThought&&Math.abs(player.x)<1.40&&player.z>start-1.10&&player.z<start){
      state.riverThought=true;
      thoughtStart=turnTime;
    }
    if(!player.air && Math.abs(player.x)<.75 && player.fz<0 && player.z<=-5.43)enterRoom('yard');
    else if(!player.air && state.bridgeBuilt && Math.abs(player.x)<1.12 && player.z>=6.38){
      enterRoom('mill');
    }else advanceWolf();
  }else if(state.room==='mill'){
    if(player.height<.24){
      const gem=millLayout.grass.findIndex(({x,z},i)=>state.grass[i].gem&&near([x,z],.42));
      if(gem>=0){
        state.grass[gem].gem=false;
        state.gems++;
        state.notice={text:'Found a gem',until:turnTime+1.8};
        syncHud();
        sound('gem');
      }
    }
    if(!player.air){
      if(player.fz<0&&player.z<=-5.38&&Math.abs(player.x)<.80)enterRoom('ditch');
      else if(player.fz<0&&player.z<=millLayout.door[1]&&Math.abs(player.x-millLayout.door[0])<.44)enterRoom('millShop');
      else if(player.fx>0&&player.x>=5.65&&Math.abs(player.z-millLayout.rightExit)<.75){
        enterRoom('millEntry');
      }
    }
  }else if(state.room==='millEntry'){
    if(!player.air&&player.fz>0&&player.z>=4.69&&Math.abs(player.x)<.78){
      enterRoom('mill');
    }else if(!player.air&&player.fz<0&&player.z<=-3.64&&Math.abs(player.x)<.66&&millEntryGrateOpen()){
      enterRoom('millGrain');
    }else{
      advanceMillSpiders(dt);
      if(turnTime>=state.millWheelAt&&near(millEntryLayout.wheel,3.6)){
        state.millWheelAt=turnTime+1.63;
        sound('millWheel');
      }
    }
  }else if(state.room==='millGrain'){
    if(!player.air&&player.fz>0&&player.z>=4.69&&Math.abs(player.x)<.74)enterRoom('millEntry');
    else if(!player.air&&player.fz<0&&player.z<=-3.64&&Math.abs(player.x-grainLayout.exit[0])<.55)enterRoom('millPress');
  }else if(state.room==='millPress'){
    if(!player.air&&player.fz>0&&player.z>=4.69&&Math.abs(player.x)<.74)enterRoom('millGrain');
    else if(!player.air&&player.fz<0&&player.z<=-3.64&&Math.abs(player.x-pressLayout.north[0])<.62)enterRoom('millVault');
    else if(!player.air&&player.fx>0&&player.x>=5.48&&Math.abs(player.z-pressLayout.east[1])<.55)enterRoom('millStorage');
    else advanceMillPress(dt);
  }else if(state.room==='millStorage'){
    if(!player.air&&player.fx<0&&player.x<=-5.48&&Math.abs(player.z-storageLayout.west[1])<.55)enterRoom('millPress');
    else if(!player.air&&player.fz<0&&state.storageStairsAt!==null&&
      turnTime-state.storageStairsAt>=storageHatchTime&&Math.abs(player.x-storageLayout.stairs.x)<.72&&
      player.z>=storageLayout.stairs.z+storageLayout.stairs.d/2&&
      player.z<storageLayout.stairs.z+storageLayout.stairs.d/2+.24)enterRoom('millSluice');
    else collectStorageDrop();
  }else if(state.room==='millSluice'){
    advanceMillSluice(dt);
  }else if(state.room==='millVault'){
    if(!player.air&&player.fz>0&&player.z>=4.69&&Math.abs(player.x)<.74)enterRoom('millPress');
    else if(!advanceMillSpiders(dt)&&state.vaultGem&&player.height<.24&&near([state.vaultGem.x,state.vaultGem.z],.60)){
      state.vaultGem=null;
      state.gems+=5;
      state.notice={text:'Found 5 gems',until:turnTime+2.5};
      syncHud();
      sound('gem');
    }
  }else if(state.room==='millShop'){
    if(!player.air&&player.fz>0&&player.z>=4.72&&Math.abs(player.x)<.74)enterRoom('mill');
  }else if(Math.abs(player.x)<.66 && player.z>=4.72 && !player.air)enterRoom('yard');
}
function shards() {
  const t=turnTime-state.brokenAt;
  if(!state.broken||t>1.53||(t>1.16&&Math.floor((t-1.16)*18)%2))return [];
  return Array.from({length:11},(_,i)=>{
    const angle=i*2.399+1;
    const spread=.22+(i%5)*.17;
    const travel=Math.min(t/.30,1);
    return {x:crate.x+Math.cos(angle)*spread*travel,z:crate.z+Math.sin(angle)*spread*travel,
      y:.035+Math.max(0,1-travel)*(.14+(i%4)*.16),angle:angle+travel*1.9};
  });
}
function updateWolfGauge(){
  const gauge=$('wolf-health');
  const engaged=state.wolfGreeted||state.wolfHitUntil>turnTime;
  const show=state.room==='ditch'&&state.mode==='play'&&engaged&&
    (state.wolfHp>0||state.wolfFinalAt!==null);
  const boss=state.mode==='play'&&sluiceBossFighting()?state.sluiceBoss:null;
  gauge.hidden=!show&&!boss;
  if(boss){
    const dy=2.43-camera.y,dz=boss.z-camera.z,depth=-camera.down*dy-camera.forward*dz;
    gauge.style.left=(1+boss.x*camera.scaleX/depth)*50+'%';
    gauge.style.top=Math.max(9,(1-(camera.forward*dy-camera.down*dz)*camera.scaleY/depth-camera.offsetY)*50)+'%';
    gauge.classList.toggle('hit',boss.hitUntil>turnTime);
    $('wolf-meter').setAttribute('aria-label','Giant Werewolf health');
    $('wolf-meter').setAttribute('aria-valuemax',sluiceBossHP);
    $('wolf-meter').setAttribute('aria-valuenow',boss.hp);
    $('wolf-fill').style.width=boss.hp/sluiceBossHP*100+'%';
    $('wolf-hp').textContent=boss.hp+' / '+sluiceBossHP;
    return;
  }
  if(!show)return;
  const {x,z,hp}=ditchLayout.wolf;
  const {y,z:cameraZ,down,forward,scaleX,scaleY,offsetY}=yardCamera;
  const dy=1.10-y,dz=z+.12-cameraZ,depth=-down*dy-forward*dz;
  gauge.style.left=(1+(x-.27)*scaleX/depth)*50+'%';
  gauge.style.top=(1-(forward*dy-down*dz)*scaleY/depth-offsetY)*50+'%';
  gauge.classList.toggle('hit',state.wolfHitUntil>turnTime);
  $('wolf-meter').setAttribute('aria-label','Werewolf health');
  $('wolf-meter').setAttribute('aria-valuemax',hp);
  $('wolf-meter').setAttribute('aria-valuenow',state.wolfHp);
  $('wolf-fill').style.width=state.wolfHp/hp*100+'%';
  $('wolf-hp').textContent=state.wolfHp+' / '+hp;
}
function conversationSubject(){
  if(state.mode==='shop'&&['hello','choice'].includes(state.shopStage))
    return {x:-.26,y:1.24,z:-1.78};
  if(state.mode!=='dialogue')return null;
  const speaker=state.dialogue[0]?.[0];
  if(speaker==='Villager'){
    const [x,z]=millLayout.flowerVillager;
    return {x,y:1.15,z,villager:true};
  }
  if(speaker==='Dead Werewolf'&&state.inspectedWolf!==null){
    const {x,z}=yardLayout.wolves[state.inspectedWolf];
    return {x,y:.36,z};
  }
  if(speaker==='Werewolf'&&state.room==='ditch'){
    const {x,z}=ditchLayout.wolf;
    return {x:x-.27,y:.68,z:z+.33};
  }
  if(speaker==='Giant Werewolf'&&state.room==='millSluice'){
    const {x,z}=state.sluiceBoss;
    return {x,y:1.55,z};
  }
  if(speaker==='Traveler')return {x:player.x,y:player.height+1.23,z:player.z};
  return null;
}
function cameraOrigin(target,config,zoom){
  const dy=target.y-config.y,dz=target.z-config.z;
  const depth=-config.down*dy-config.forward*dz;
  const x=(1+target.x*config.scaleX/depth)*.5;
  const y=(1-(config.forward*dy-config.down*dz)*config.scaleY/depth-config.offsetY)*.5;
  const limit=value=>Math.max(0,Math.min(1,value));
  return [limit((zoom*x-.50)/(zoom-1)),limit((zoom*y-.41)/(zoom-1))];
}
function updateConversationCamera(dt,screen){
  if(talkCamera.room!==state.room){
    talkCamera.room=state.room;
    talkCamera.amount=0;
    talkCamera.pan=null;
    talkCamera.villagerLook=0;
  }
  const subject=conversationSubject();
  const clamp=value=>Math.max(0,Math.min(1,value));
  const before=talkCamera.amount;
  talkCamera.amount=clamp(before+dt*(subject?1/.56:-1/.50));
  talkCamera.villagerLook=clamp(talkCamera.villagerLook+dt*(subject?.villager?4.2:-4.6));
  if(subject?.villager)talkCamera.villagerYaw=Math.atan2(player.x-subject.x,player.z-subject.z);
  if(subject){
    const config=indoorRooms.includes(state.room)?camera:yardCamera;
    const [x,y]=cameraOrigin(subject,config,1.62);
    if(before===0){
      Object.assign(talkCamera,{x,y,pan:null});
    }else if(!talkCamera.pan||talkCamera.pan.x!==x||talkCamera.pan.y!==y){
      talkCamera.pan={x,y,fromX:talkCamera.x,fromY:talkCamera.y,elapsed:0};
    }
  }
  const pan=talkCamera.pan;
  if(pan){
    pan.elapsed+=dt;
    const blend=cameraEase(Math.min(1,pan.elapsed/.46));
    talkCamera.x=pan.fromX+(pan.x-pan.fromX)*blend;
    talkCamera.y=pan.fromY+(pan.y-pan.fromY)*blend;
  }
  const amount=talkCamera.amount;
  screen.classList.toggle('conversing',amount>0);
  if(amount>0){
    screen.style.setProperty('--talk-zoom',String(1+.62*cameraEase(amount)));
    screen.style.setProperty('--talk-origin',`${100*talkCamera.x}% ${100*talkCamera.y}%`);
  }
}
function frame(timestamp) {
  const dt=lastFrame===undefined?0:Math.min((timestamp-lastFrame)/1000,.12);
  lastFrame=timestamp;
  pollGamepad(timestamp);
  if(state.mode==='play') {
    const steps=Math.max(1,Math.ceil(dt/.025));
    for(let i=0;i<steps && state.mode==='play';i++)advancePlay(dt/steps);
  }
  if(state.mode==='cutscene')advanceWolfReveal(dt);
  if(state.shopGreeting!==null){
    state.shopGreeting+=dt;
    if(state.shopGreeting>=.68||state.mode!=='shop')state.shopGreeting=null;
  }
  const screen=$('screen');
  const intro=state.wolfIntro;
  screen.classList.toggle('cinematic',Boolean(intro));
  if(intro){
    const {x,z}=ditchLayout.wolf;
    const [u,v]=cameraOrigin({x:x-.23,y:.69,z:z+.30},yardCamera,1.85);
    screen.style.setProperty('--film-origin',`${100*u}% ${100*v}%`);
    screen.style.setProperty('--film-progress',intro.zoom);
  }
  updateConversationCamera(dt,screen);
  const sluice=state.room==='millSluice';
  const shake=sluice&&state.sluiceBoss.phase==='emerging'?Math.max(0,1-state.sluiceBoss.elapsed/.52):0;
  screen.classList.toggle('sluice-shake',shake>0);
  if(shake>0){
    screen.style.setProperty('--shake-x',Math.sin(turnTime*87)*shake*5+'px');
    screen.style.setProperty('--shake-y',Math.cos(turnTime*67)*shake*3+'px');
  }
  const white=sluice&&state.sluiceEnding!==null?Math.min(1,(turnTime-state.sluiceEnding)/1.12):0;
  screen.style.setProperty('--sluice-white',white);
  screen.classList.toggle('sluice-fade',white>0);
  if(state.mode==='play'||state.mode==='dialogue')player.raise=Math.max(0,player.raise-dt);
  updateWolfGauge();
  const play=state.mode==='play';
  const [target,label]=play&&!player.air?interaction():[];
  const layout=matchMedia('(pointer:coarse)').matches;
  const input=target==='jump'?(layout?'×':'× X'):(layout?'○':'○ Z');
  const hint=target?(target==='info'?label:label+' ['+input+']'):'';
  const notifying=play&&state.notice?.until>turnTime;
  const message=notifying?state.notice.text:hint;
  const prompt=$('prompt');
  prompt.hidden=!message;
  if(prompt.textContent!==message)prompt.textContent=message;
  prompt.setAttribute('data-kind',notifying?'notice':'prompt');
  const age=turnTime-thoughtStart;
  const thought=$('thought');
  thought.hidden=!play||age<0||age>=4.2;
  thought.style.opacity=String(Math.max(0,Math.min(1,age/.6,(4.2-age)/.6)));
  renderRoom?.({...state,player,playTime:turnTime,shards:shards(),
    villagerLook:talkCamera.villagerLook,villagerYaw:talkCamera.villagerYaw},state.mode==='paused'?turnTime:timestamp/1000);
  updateMusic();
  syncMusicToggle();
  requestAnimationFrame(frame);
}
const keyboardDirections={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',
  ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
const keyboardActions={KeyZ:'circle',KeyX:'cross',KeyC:'triangle',KeyV:'square',Enter:'start',ShiftLeft:'select',ShiftRight:'select',Escape:'cross'};
const gamepadDirections={12:'up',13:'down',14:'left',15:'right'};
const gamepadActions=[[0,'cross'],[1,'circle'],[2,'square'],[8,'select'],[9,'start']];
function scrollControllerMenu(panel,dir){
  if(dir!=='up'&&dir!=='down')return;
  const delta=dir==='up'?-1:1;
  for(const selector of ['.ledger-list','.ledger-detail','.ledger-content','.panelbox','.caption-text']){
    const pane=panel.querySelector?.(selector);
    if(!pane)continue;
    const step=Math.max(30,Math.round(pane.clientHeight*.27));
    const target=Math.max(0,Math.min(pane.scrollHeight-pane.clientHeight,pane.scrollTop+delta*step));
    if(Math.abs(target-pane.scrollTop)<1)continue;
    pane.scrollTop=target;
    return;
  }
}
function moveControllerMenu(dir){
  const panel=$('panel');
  if(selectMenu(dir,true))return;
  if(state.mode==='chest'||state.mode==='paused'){
    const buttons=[...(panel.querySelector?.('.panelbox')?.querySelectorAll('[data-menu]')??[])];
    const current=buttons.findIndex(button=>button.dataset.menu===gamepadInput.menuChoice);
    const next=current===-1?0:current+(dir==='up'||dir==='left'?-1:1);
    if(buttons[next]){
      gamepadInput.menuChoice=buttons[next].dataset.menu;
      highlightControllerChoice(panel);
      sound('menu');
      return;
    }
  }
  scrollControllerMenu(panel,dir);
}
function releaseGamepad(){
  heldKeys.delete('controller');
  guardInputs.delete('controller');
  gamepadInput.index=null;
  gamepadInput.buttons.clear();
  gamepadInput.direction=undefined;
  gamepadInput.repeatAt=Infinity;
  stopAirDirection();
}
function pollGamepad(time){
  if(document.hidden||gamepadInput.blurred||gamepadInput.unavailable||!globalThis.navigator?.getGamepads)return;
  let pads;
  try{pads=globalThis.navigator.getGamepads();}
  catch{
    gamepadInput.unavailable=true;
    releaseGamepad();
    return;
  }
  const pad=Array.from(pads).find(pad=>pad?.connected&&pad.mapping==='standard');
  if(!pad){
    if(gamepadInput.index!==null)releaseGamepad();
    return;
  }
  if(gamepadInput.index!==pad.index){
    releaseGamepad();
    gamepadInput.index=pad.index;
  }
  const buttons=new Set();
  for(let i=0;i<16;i++)if(pad.buttons[i]?.pressed)buttons.add(i);
  if(gamepadInput.waitForRelease){
    if(buttons.size===0)gamepadInput.waitForRelease=false;
    return;
  }
  const previous=gamepadInput.buttons;
  const directions=[12,13,14,15];
  const pressed=directions.find(i=>buttons.has(i)&&!previous.has(i));
  const active=pressed??(buttons.has(gamepadInput.direction)?gamepadInput.direction:directions.find(i=>buttons.has(i)));
  const changed=active!==gamepadInput.direction;
  const dir=gamepadDirections[active];
  gamepadInput.direction=active;
  gamepadInput.buttons=buttons;
  if(state.mode==='play'&&dir){
    if(changed||!heldKeys.has('controller'))heldKeys.set('controller',[dir,++serial]);
  }else heldKeys.delete('controller');
  stopAirDirection();
  if(state.mode==='play'&&buttons.has(3))guardInputs.add('controller');
  else guardInputs.delete('controller');
  if(dir&&state.mode!=='play'&&(changed||time>=gamepadInput.repeatAt)){
    moveControllerMenu(dir);
    gamepadInput.repeatAt=time+(changed?340:125);
  }else if(changed)gamepadInput.repeatAt=Infinity;
  for(const [index,action] of gamepadActions){
    if(!buttons.has(index)||previous.has(index))continue;
    const choice=action==='circle'?gamepadInput.menuChoice:null;
    press(choice??action);
  }
}
function clearInput(){
  heldKeys.clear();touchDirections.clear();guardInputs.clear();stopAirDirection();
  if(gamepadInput.index!==null){
    releaseGamepad();
    gamepadInput.waitForRelease=true;
  }
  document.querySelectorAll('.pressed').forEach(el=>el.classList.remove('pressed'));
}
window.addEventListener('keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey)return;
  const guardKey=(event.code==='Space'||event.code==='Enter')&&event.target.closest?.('[data-action=triangle]');
  if(event.code==='Enter'&&!guardKey&&event.target.closest?.('button'))return;
  const dir=keyboardDirections[event.code],action=guardKey?'triangle':keyboardActions[event.code];
  if(!dir&&!action)return;
  event.preventDefault();
  if(event.repeat)return;
  unlockGameAudio();
  if(state.mode==='cutscene'&&(dir||action==='triangle'))return;
  if(dir && ['inventory','shop'].includes(state.mode)){
    selectMenu(dir);
    return;
  }
  if(dir) {
    heldKeys.set(event.code,[dir,++serial]);
    stopAirDirection();
  }else if(action==='triangle')guardInputs.add(event.code);
  else press(action);
});
window.addEventListener('keyup',event=>{
  heldKeys.delete(event.code);
  guardInputs.delete(event.code);
  stopAirDirection();
});
window.addEventListener('blur',()=>{
  gamepadInput.blurred=true;
  clearInput();
});
window.addEventListener('focus',()=>{gamepadInput.blurred=false;});
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
const pad=document.querySelector('.dpad');
const controls=$('controls');
function setPadInput(event){
  const b=pad.getBoundingClientRect(), dx=(event.clientX-b.left)/b.width-.5, dz=(event.clientY-b.top)/b.height-.5;
  let dir=null;
  if(Math.abs(dx)<.71&&Math.abs(dz)<.71&&Math.max(Math.abs(dx),Math.abs(dz))>.095){
    dir=Math.abs(dx)>Math.abs(dz)?(dx<0?'left':'right'):(dz<0?'up':'down');
  }
  if(dir && touchDirections.get(event.pointerId)?.[0]!==dir)touchDirections.set(event.pointerId,[dir,++serial]);
  if(!dir)touchDirections.delete(event.pointerId);
  updatePad();
}
function updatePad(){
  stopAirDirection();
  for(const button of pad.querySelectorAll('button')){
    button.classList.toggle('pressed',[...touchDirections.values()].some(([dir])=>dir===button.dataset.dir));
  }
}
function pressPad(event){
  if(event.button!==0)return;
  event.preventDefault();
  unlockGameAudio();
  if(state.mode==='cutscene')return;
  if(['inventory','shop'].includes(state.mode)){
    const bounds=pad.getBoundingClientRect();
    const x=event.clientX-bounds.left-bounds.width*.5,y=event.clientY-bounds.top-bounds.height*.5;
    if(Math.max(Math.abs(x),Math.abs(y))>bounds.width*.1){
      selectMenu(Math.abs(x)>Math.abs(y)?(x<0?'left':'right'):(y<0?'up':'down'));
    }
    return;
  }
  pad.setPointerCapture(event.pointerId);
  setPadInput(event);
}
pad.addEventListener('pointerdown',pressPad);
pad.addEventListener('pointermove',event=>{if(pad.hasPointerCapture(event.pointerId))setPadInput(event);});
for(const type of ['pointerup','pointercancel','lostpointercapture']){
  pad.addEventListener(type,event=>{touchDirections.delete(event.pointerId);updatePad();});
}
function pressFace(event,item){
  if(event.button!==0)return;
  event.preventDefault();
  item.setPointerCapture(event.pointerId);
  item.classList.add('pressed');
  if(item.dataset.action==='triangle'&&state.mode!=='cutscene')guardInputs.add(event.pointerId);
  else press(item.dataset.action);
}
function nearestControl(x,y,buttons){
  let nearest=null,distance=18;
  for(const button of buttons){
    const {left,right,top,bottom}=button.getBoundingClientRect();
    const gap=Math.hypot(Math.max(left-x,0,x-right),Math.max(top-y,0,y-bottom));
    if(gap>=distance)continue;
    nearest=button;
    distance=gap;
  }
  return nearest;
}
controls.addEventListener('pointerdown',event=>{
  if(event.pointerType==='mouse'||event.target.closest('.dpad,[data-action]'))return;
  const item=nearestControl(event.clientX,event.clientY,controls.querySelectorAll('button'));
  if(!item)return;
  if(item.dataset.dir)pressPad(event);
  else pressFace(event,item);
});
for(const item of document.querySelectorAll('[data-action]')){
  item.addEventListener('pointerdown',event=>pressFace(event,item));
  for(const type of ['pointerup','pointercancel','lostpointercapture'])item.addEventListener(type,event=>{
    guardInputs.delete(event.pointerId);
    item.classList.remove('pressed');
  });
  item.addEventListener('click',event=>{if(event.detail===0)press(item.dataset.action);});
}
$('panel').addEventListener('click',event=>{
  const action=event.target.closest('[data-menu]')?.dataset.menu;
  if(action)press(action);
});
$('lock').addEventListener('click',()=>{
  const active=document.documentElement.classList.toggle('locked');
  $('lock').setAttribute('aria-pressed',String(active));
});
document.querySelector('main').addEventListener('contextmenu',event=>event.preventDefault());
$('music-toggle').addEventListener('click',()=>{
  if(!gameAudio)return;
  const status=gameAudio.musicStatus;
  if(status==='off'||status==='playing')gameAudio.setMusicEnabled(!gameAudio.musicEnabled);
  unlockGameAudio();
  updateMusic();
  syncMusicToggle();
});
function unlockFromPointer(event){
  if(!event.target.closest?.('#music-toggle'))unlockGameAudio();
}
document.addEventListener('pointerup',unlockFromPointer);
document.addEventListener('touchend',unlockFromPointer,{passive:true});

document.addEventListener('visibilitychange',updateMusic);
syncMusicToggle();
const requestedStart=new URLSearchParams(window.location.search).get('start');
const testStart=['ditch','mill','millEntry','millGrain','millPress','millVault','millStorage','millSluice'].includes(requestedStart)?requestedStart:null;
reset(testStart?'play':'title');
if(testStart){
  state.yardVisited=true;
  state.gateOpen=true;
  state.gateOpenedAt=-gateTravelTime;
  state.daggerTaken=true;
  state.dagger='pack';
  player.equipped=true;
  if(['mill','millEntry','millGrain','millPress','millVault','millStorage','millSluice'].includes(testStart)){
    state.bridgeBuilt=true;
    state.armor='pack';
    player.armorEquipped=true;
    state.wolfHp=0;
    state.gems=23;
    state.hp=maxHP();
    syncHud();
  }
  if(['millEntry','millGrain','millPress','millVault','millStorage','millSluice'].includes(testStart)){
    state.bow='pack';
    player.equipped=false;
    player.bowEquipped=true;
  }
  if(['millGrain','millPress','millVault','millStorage','millSluice'].includes(testStart))state.millGrateAt=-millGrateLift;
  if(testStart==='millSluice') {
    state.lifeStars=2;
    state.hp=maxHP();
    state.storageCrates.fill(-2);
    state.storageStairsAt=-storageHatchTime;
  }
  enterRoom(testStart);
}
if(renderRoom)requestAnimationFrame(frame);
else $('panel').innerHTML=box('3D display unavailable','<p>Open this game in a browser with WebGL enabled.</p>');

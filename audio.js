'use strict';

function createTravelerAudio(media){
  const preferences='traveler.ps1.music';
  const cueTempos={inn:72,woods:79,mill:96,shop:86,werewolf:119};
  const tracks=new Map();
  let context,music,effects,weather,noise,rain;
  let song=null,requested=null,rainWanted=false,resumePoint=null;
  let musicLevel=-1,musicEnabled=true,effectsEnabled=true,rainEnabled=true;
  const platform=window.navigator;
  let native=Boolean(media&&(/iPhone|iPad|iPod/i.test(platform?.userAgent??'')||
    /Mac/i.test(platform?.platform??'')&&platform?.maxTouchPoints>1));
  let activated=false,wanted=null,wantedLevel=.46,mediaCue=null,mediaAttempt=0;
  let mediaPending=false,needsTap=false,mediaFailed=false;
  media?.addEventListener('error',()=>{
    if(native&&mediaCue){mediaFailed=true;mediaPending=false;}
  });
  try {
    musicEnabled=window.localStorage.getItem(preferences)!=='off';
    effectsEnabled=window.localStorage.getItem('traveler.ps1.effects')!=='off';
    rainEnabled=window.localStorage.getItem('traveler.ps1.rain')!=='off';
  } catch {}

  function bus(volume){
    const node=context.createGain();
    node.gain.value=volume;
    node.connect(context.destination);
    return node;
  }
  function playMedia(retry=false){
    if(!activated||!media||!musicEnabled||!wanted||wantedLevel===0)return;
    if(mediaCue!==wanted){
      mediaCue=wanted;
      media.src='audio/'+wanted+'.wav?v=hush';
      mediaPending=false;
      needsTap=false;
      mediaFailed=false;
      mediaAttempt++;
    }
    if(retry&&mediaFailed){media.load();mediaFailed=false;}
    media.volume=Math.min(1,wantedLevel*1.7);
    if(!media.paused||mediaPending||!retry&&(needsTap||mediaFailed))return;
    mediaPending=true;
    const attempt=++mediaAttempt;
    const complete=error=>{
      if(attempt!==mediaAttempt)return;
      mediaPending=false;
      needsTap=error?.name==='NotAllowedError';
      mediaFailed=Boolean(error&&!needsTap&&error.name!=='AbortError');
    };
    try {Promise.resolve(media.play()).then(()=>complete(),complete);}
    catch(error){complete(error);}
  }
  function pauseMedia(){
    if(!media||media.paused&&!mediaPending)return;
    mediaAttempt++;
    mediaPending=false;
    media.pause();
  }
  function unlock(){
    activated=true;
    try {
      if(platform?.audioSession&&platform.audioSession.type!=='playback')
        platform.audioSession.type='playback';
    } catch {}
    // Start the native player during the actual tap before doing any decoding.
    if(native)playMedia(true);
    try {
      if(!context){
        const Audio=window.AudioContext||window.webkitAudioContext;
        if(!Audio){native=Boolean(media);if(native)playMedia(true);return;}
        context=new Audio();
        music=bus(0);
        effects=bus(effectsEnabled ? .88:0);
        weather=bus(.0216);
        const count=context.sampleRate*2;
        noise=context.createBuffer(1,count,context.sampleRate);
        const samples=noise.getChannelData(0);
        for(let i=0;i<count;i++)samples[i]=Math.random()*2-1;
      }
      if(context.state==='suspended'||context.state==='interrupted')context.resume().catch(()=>{});
      setRain(rainWanted);
    }catch(error){
      if(media){native=true;playMedia(true);}
      console.debug('Audio unavailable',error);
    }
  }
  function setMusicEnabled(enabled){
    musicEnabled=enabled;
    try {window.localStorage.setItem(preferences,enabled?'on':'off');} catch {}
  }
  function setEffectsEnabled(enabled){
    effectsEnabled=enabled;
    if(effects)effects.gain.setTargetAtTime(enabled ? .88 : 0,context.currentTime,.025);
    try {window.localStorage.setItem('traveler.ps1.effects',enabled?'on':'off');} catch {}
  }
  function loadCue(name){
    if(!tracks.has(name))tracks.set(name,fetch('audio/'+name+'.m4a')
      .then(response=>{
        if(!response.ok)throw new Error('Music cue unavailable');
        return response.arrayBuffer();
      })
      .then(data=>context.decodeAudioData(data)));
    return tracks.get(name);
  }
  function fadeSong(remember=false){
    if(!song)return;
    const t=context.currentTime;
    if(remember)resumePoint={cue:song.cue,
      offset:(song.offset+Math.max(0,t-song.startedAt))%song.source.loopEnd};
    song.gain.gain.cancelAndHoldAtTime?.(t);
    if(!song.gain.gain.cancelAndHoldAtTime)song.gain.gain.cancelScheduledValues(t);
    song.gain.gain.linearRampToValueAtTime(0,t+.65);
    song.source.stop(t+.73);
    song=null;
  }
  function mix(name,level){
    wanted=Object.hasOwn(cueTempos,name)?name:null;
    wantedLevel=level;
    if(native){
      if(!musicEnabled||!wanted||level===0)pauseMedia();
      else playMedia();
      return;
    }
    if(!context||!music)return;
    const volume=musicEnabled?level*.0625:0;
    if(volume!==musicLevel){
      musicLevel=volume;
      music.gain.setTargetAtTime(volume,context.currentTime,.085);
    }
    const target=musicEnabled&&Object.hasOwn(cueTempos,name)?name:null;
    if(target===requested)return;
    requested=target;
    if(!target){fadeSong(!musicEnabled);return;}
    loadCue(target).then(buffer=>{
      if(requested!==target||song?.cue===target)return;
      fadeSong();
      const t=context.currentTime;
      const source=context.createBufferSource(),gain=context.createGain();
      source.buffer=buffer;
      source.loop=true;
      source.loopEnd=Math.min(buffer.duration,32*60/cueTempos[target]);
      gain.gain.setValueAtTime(0,t);
      gain.gain.linearRampToValueAtTime(1,t+.65);
      source.connect(gain).connect(music);
      const offset=resumePoint?.cue===target?resumePoint.offset%source.loopEnd:0;
      resumePoint=null;
      source.start(t,offset);
      song={source,gain,cue:target,offset,startedAt:t};
    }).catch(error=>{
      console.debug('Music unavailable',error);
      tracks.delete(target);
      if(requested===target&&media){
        fadeSong();
        native=true;
        playMedia();
      }
    });
  }
  function setRain(active){
    rainWanted=active;
    if(!active||!rainEnabled){
      if(rain){
        const t=context.currentTime;
        const volume=rain.gain.gain;
        if(volume.cancelAndHoldAtTime)volume.cancelAndHoldAtTime(t);
        else{
          const current=volume.value;
          volume.cancelScheduledValues(t);
          volume.setValueAtTime(current,t);
        }
        volume.linearRampToValueAtTime(0,t+.22);
        rain.source.stop(t+.23);
        rain=null;
      }
      return;
    }
    if(!context||!noise||rain)return;
    const filter=context.createBiquadFilter(),source=context.createBufferSource(),gain=context.createGain();
    const t=context.currentTime;
    filter.type='lowpass';
    filter.frequency.value=1040;
    filter.Q.value=.26;
    source.buffer=noise;
    source.loop=true;
    gain.gain.setValueAtTime(0,t);
    gain.gain.linearRampToValueAtTime(1,t+.24);
    source.connect(filter).connect(gain).connect(weather);
    source.start(t);
    rain={source,gain};
  }

  function setRainEnabled(enabled){
    rainEnabled=enabled;
    setRain(rainWanted);
    try {window.localStorage.setItem('traveler.ps1.rain',enabled?'on':'off');} catch {}
  }

  function toneLayer(startHz,endHz,duration,volume,type='triangle',delay=0){
    const t=context.currentTime+delay;
    const source=context.createOscillator(),envelope=context.createGain();
    source.type=type;
    source.frequency.setValueAtTime(startHz,t);
    source.frequency.exponentialRampToValueAtTime(endHz,t+duration);
    envelope.gain.setValueAtTime(.0001,t);
    envelope.gain.linearRampToValueAtTime(volume,t+Math.min(.012,duration*.30));
    envelope.gain.exponentialRampToValueAtTime(.0001,t+duration);
    source.connect(envelope).connect(effects);
    source.start(t);source.stop(t+duration+.004);
  }
  function noiseLayer(startHz,endHz,duration,volume,delay=0){
    const t=context.currentTime+delay;
    const source=context.createBufferSource(),filter=context.createBiquadFilter(),envelope=context.createGain();
    source.buffer=noise;
    filter.type='bandpass';filter.Q.value=.65;
    filter.frequency.setValueAtTime(startHz,t);
    filter.frequency.exponentialRampToValueAtTime(endHz,t+duration);
    envelope.gain.setValueAtTime(.0001,t);
    envelope.gain.linearRampToValueAtTime(volume,t+Math.min(.009,duration*.26));
    envelope.gain.exponentialRampToValueAtTime(.0001,t+duration);
    source.connect(filter).connect(envelope).connect(effects);
    source.start(t,Math.random()*.7);source.stop(t+duration+.004);
  }
  function tone(notes,type='triangle',volume=.053){
    if(!context||!effects)return;
    notes.forEach((hz,i)=>toneLayer(hz,hz*.88,.13,volume,type,i*.069));
  }

  function play(name){
    if(!context||!effects)return;
    switch(name){
      case 'stepIndoor':
      case 'stepOutdoor': {
        const pitch=.94+Math.random()*.12;
        if(name==='stepIndoor'){
          noiseLayer(560*pitch,250*pitch,.085,.0345);
          toneLayer(97*pitch,62*pitch,.062,.011,'sine');
        }else{
          noiseLayer(340*pitch,140*pitch,.126,.0345);
          noiseLayer(1100*pitch,420*pitch,.06,.0135);
        }
        break;
      }
      case 'land':
        noiseLayer(440,125,.15,.11);toneLayer(99,49,.095,.089,'sine');break;
      case 'jump':
        noiseLayer(330,940,.105,.049);toneLayer(109,159,.092,.021,'sine');break;
      case 'punch':
        noiseLayer(610,185,.095,.14);toneLayer(127,53,.084,.105,'sine');break;
      case 'blade':
        noiseLayer(1370,450,.115,.135);noiseLayer(2680,1200,.057,.043,.017);break;
      case 'sword':
        noiseLayer(1020,275,.147,.16);toneLayer(381,232,.093,.029);break;
      case 'bowDraw':
        noiseLayer(402,1310,.179,.060);toneLayer(158,187,.135,.019);break;
      case 'bowRelease':
        toneLayer(570,259,.096,.082);toneLayer(1071,573,.062,.030,'sine');
        noiseLayer(1090,550,.083,.073);break;
      case 'crate':
        noiseLayer(2120,440,.18,.23);noiseLayer(1640,370,.08,.090,.055);
        toneLayer(128,59,.14,.090,'sine');break;
      case 'shoulder':
        noiseLayer(600,172,.19,.13);toneLayer(144,58,.13,.076,'sine');break;
      case 'claws':
        noiseLayer(1770,287,.22,.158);toneLayer(93,43,.18,.066);break;
      case 'growl':
        noiseLayer(288,89,.46,.15);toneLayer(74,47,.37,.033,'sawtooth');break;
      case 'guard':
        noiseLayer(1380,365,.105,.145);toneLayer(216,97,.14,.063);break;
      case 'wolfHit':
        noiseLayer(883,207,.16,.146);toneLayer(105,57,.19,.078);break;
      case 'gem':
        [659,987,1318].forEach((hz,i)=>toneLayer(hz,hz*.992,.15,.062-i*.010,'sine',i*.045));break;
      case 'item':
        [330,440,554,659].forEach((hz,i)=>toneLayer(hz,hz*.998,.20,.063-i*.008,'triangle',i*.059));break;
      case 'millWheel':
        noiseLayer(318,122,.28,.045);toneLayer(67,51,.19,.040,'sine');break;
      case 'pressWarning':
        toneLayer(315,247,.13,.066,'triangle');
        toneLayer(292,221,.16,.055,'triangle',.17);break;
      case 'pressImpact':
        noiseLayer(1180,133,.29,.19);toneLayer(98,41,.24,.12,'sine');break;
      case 'millGrate':
        noiseLayer(1210,477,.37,.128);noiseLayer(720,312,.16,.090,.25);
        toneLayer(228,155,.22,.054,'triangle',.20);break;
      case 'storageReveal':
        noiseLayer(480,110,.48,.17);
        [196,261,392].forEach((hz,i)=>toneLayer(hz,hz*.994,.21,.068-i*.007,'triangle',.12+i*.13));break;
      case 'sluiceBlast':
        noiseLayer(1850,110,.37,.22);toneLayer(95,32,.52,.12,'sine');break;
      case 'sluiceSplash':
        noiseLayer(2110,366,.32,.14);noiseLayer(800,230,.32,.095,.13);break;
      case 'sluiceTell':
        noiseLayer(313,115,.38,.09);toneLayer(156,265,.44,.054,'triangle');break;
      case 'menu':
        toneLayer(552,477,.044,.025,'triangle');break;
      case 'chest':
        noiseLayer(716,220,.16,.076);toneLayer(171,128,.12,.039,'triangle',.025);break;
    }
  }
  return {unlock,mix,setRain,tone,play,setMusicEnabled,setEffectsEnabled,setRainEnabled,
    get musicEnabled(){return musicEnabled;},get effectsEnabled(){return effectsEnabled;},get rainEnabled(){return rainEnabled;},
    get musicStatus(){
      if(!musicEnabled)return 'off';
      if(!activated||needsTap)return 'waiting';
      if(mediaFailed)return 'unavailable';
      if(native)return media&&!media.paused&&media.readyState>=2?'playing':'loading';
      if(context?.state==='suspended'||context?.state==='interrupted')return 'waiting';
      return song?'playing':'loading';
    }};
}

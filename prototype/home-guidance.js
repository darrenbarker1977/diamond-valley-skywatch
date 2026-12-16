import {mountingGuide} from './mounting-guide.js?v=handheld-1';
import {objectPhoto} from './object-cards.js?v=photos-1';
// A view of the existing checked pointing session, never a second sensor engine.
export function homeGuideView(state,id){
 const same=state?.targetId===id,aligned=!!state?.alignment?.calibrated,approximate=state?.mode==='handheld'&&state.approximate===true;
 const ready=same&&(!state.practice||aligned)&&(aligned||approximate)&&state.ready===true&&state.map?.ready===true&&['error','azDelta','altDelta'].every(k=>Number.isFinite(state[k]));
 if(!ready)return {ready:false,message:!same?'Your selected destination is ready. Start or resume its pointing setup.':state?.practice?'Home guidance uses the real sky. Return to real time and align after dusk.':state?.message||'Phone tilt moves the map. Direction arrows need sensors and one known object recorded for alignment.',action:!same?'Resume this target':aligned?'Resume pointing':'Set up pointing'};
 const close=state.error<=3,x=state.azDelta*Math.cos((state.current?.alt||0)*Math.PI/180),y=state.altDelta;
 return {ready:true,practice:!!state.practice,turn:Math.atan2(x,y)*180/Math.PI,close,horizontal:Math.abs(state.azDelta)<2?'↔ Direction close':`${state.azDelta>0?'→ Right':'← Left'} ${Math.abs(state.azDelta).toFixed(1)}°`,vertical:Math.abs(state.altDelta)<2?'↕ Height close':`${state.altDelta>0?'↑ Raise':'↓ Lower'} ${Math.abs(state.altDelta).toFixed(1)}°`,message:approximate?`${Math.round(state.error)}° from phone estimate · approximate handheld; compass accuracy unverified. Alignment optional.${state.daylight?' Daylight: calculated position; the object may be invisible.':''}`:close?'Within the coarse 3° estimate · confirm in your finder.':`${state.error.toFixed(1)}° away · ${state.alignment.quality==='basic'?'one-target estimate; accuracy unverified':'aligned phone estimate'} · confirm in the finder.`,action:approximate?'Refine aim · optional':'Alignment & sensors'};
}
export function createHomeGuidance({stage,getPose,onResume,onSetup,onMode=()=>{},onChange=()=>{}}){
 const root=document.createElement('section');root.id='home-guidance';root.hidden=true;root.setAttribute('aria-label','Target guidance on this sky');
 root.innerHTML='<div id="home-guide-arrows" hidden><span id="home-guide-reticle" aria-hidden="true">⊕</span><span id="home-guide-arrow" aria-hidden="true"><svg viewBox="0 0 48 48" width="64" height="64" fill="none" stroke="currentColor" stroke-width="3"><path d="M24 40V8M10 22 24 8l14 14"/></svg></span></div><div class="home-guide-panel"><header><span id="home-guide-photo"></span><strong id="home-guide-name"></strong><button type="button" id="home-guide-close" aria-label="Stop guiding and explore this sky">×</button></header><div id="home-guide-movement" hidden><strong id="home-guide-horizontal"></strong><strong id="home-guide-vertical"></strong></div><p id="home-guide-status" role="status"></p><div class="home-guide-modes" role="group" aria-label="Pointing mode"><button type="button" data-home-guide-mode="handheld">Handheld</button><button type="button" data-home-guide-mode="mounted">On telescope</button></div><div class="home-guide-actions"><button type="button" id="home-guide-next">Set up pointing</button><button type="button" id="home-guide-pulses" aria-pressed="false">Pulses off</button></div><p id="home-guide-pulse-status"></p></div>';
 const mountHelp=mountingGuide();mountHelp.id='home-mounting-guide';mountHelp.hidden=true;root.querySelector('.home-guide-modes').after(mountHelp);stage.append(root);let target=null,lastTarget=null;
 const $=id=>root.querySelector('#'+id),set=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text;};
 function paint(){
  if(!target)return;const state=getPose(),view=homeGuideView(state,target.id);mountHelp.hidden=state?.mode!=='mounted';root.dataset.state=view.ready?'live':'setup';root.dataset.target=target.id;
  for(const button of root.querySelectorAll('[data-home-guide-mode]')){button.setAttribute('aria-pressed',String(button.dataset.homeGuideMode===state?.mode));button.disabled=!!state?.practice&&button.dataset.homeGuideMode==='mounted';}
  set('home-guide-name',(state?.practice?'Practice · ':'Guide · ')+target.name);set('home-guide-status',(state?.practice?'PRACTICE · assumed alignment; not real telescope pointing. ':'')+view.message);set('home-guide-next',view.action);
  $('home-guide-arrows').hidden=!view.ready;$('home-guide-movement').hidden=!view.ready;
  $('home-guide-arrow').hidden=!view.ready||view.close;
  if(view.ready){$('home-guide-arrow').style.transform=`rotate(${view.turn}deg)`;set('home-guide-horizontal',view.horizontal);set('home-guide-vertical',view.vertical);}else{set('home-guide-horizontal','');set('home-guide-vertical','');}
  const shared=document.getElementById('finder-vibration-quick');$('home-guide-pulses').disabled=!shared||shared.disabled;const enabled=shared?.getAttribute('aria-pressed')==='true';$('home-guide-pulses').setAttribute('aria-pressed',String(enabled));set('home-guide-pulses',shared?.disabled?'Pulses unavailable':enabled?'Pulses on':'Pulses off');set('home-guide-pulse-status',enabled?document.getElementById('vibration-window-status')?.textContent||'':'');
 }
 for(const button of root.querySelectorAll('[data-home-guide-mode]'))button.addEventListener('click',()=>{if(target)onMode(button.dataset.homeGuideMode,target.id);paint();});
 function stop(){target=null;root.hidden=true;stage.classList.remove('home-is-guiding');onChange();}
 $('home-guide-close').addEventListener('click',stop);
 $('home-guide-next').addEventListener('click',()=>{if(!target)return;if(getPose()?.targetId!==target.id)onResume(target.id);else onSetup();paint();});
 $('home-guide-pulses').addEventListener('click',()=>{document.getElementById('finder-vibration-quick')?.click();paint();});
 new MutationObserver(paint).observe(document.getElementById('finder-vibration-quick'),{attributes:true,attributeFilter:['aria-pressed','disabled']});
 new MutationObserver(paint).observe(document.getElementById('vibration-window-status'),{childList:true,characterData:true,subtree:true});
 root.guide={restore(){if(!lastTarget)return;target=lastTarget;root.hidden=false;stage.classList.add('home-is-guiding');paint();onChange();}};
 return {start(object){target=lastTarget=object;$('home-guide-photo').replaceChildren(objectPhoto(object,{decorative:true}));root.hidden=false;stage.classList.add('home-is-guiding');onResume(object.id);paint();onChange();},stop,paint,get targetId(){return target?.id||null;}};
}

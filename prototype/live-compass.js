import {CompassSession} from './compass-session.js?v=sky-open-1';
import {skyAngles} from './alignment.js';

const node=(tag,cls,text)=>{const el=document.createElement(tag);el.className=cls;if(text!==undefined)el.textContent=text;return el;};
const svg=(tag,attrs,text)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);if(text)el.textContent=text;return el;};
export function compassVisual(){
 const figure=node('figure','object-visual live-phone-compass');figure.dataset.state='off';
 const dial=node('div','phone-compass-dial');dial.setAttribute('aria-hidden','true');
 const face=svg('svg',{viewBox:'0 0 200 200',class:'phone-compass-face'});
 face.append(svg('circle',{cx:100,cy:100,r:91,class:'compass-rim'}),svg('circle',{cx:100,cy:100,r:68,class:'compass-inner'}));
 for(let a=0;a<360;a+=5)face.append(svg('path',{d:`M100 ${a%30===0?12:17}V${a%30===0?24:21}`,transform:`rotate(${a} 100 100)`,class:'compass-tick'}));
 for(const [a,text] of [[0,'N'],[90,'E'],[180,'S'],[270,'W']])face.append(svg('text',{x:100,y:43,transform:`rotate(${a} 100 100)`,class:text==='N'?'compass-north':'compass-cardinal','text-anchor':'middle'},text));
 for(let a=0;a<360;a+=45){const tip=a%90===0?51:64;face.append(svg('path',{d:`M100 ${tip}L108 100L100 96Z`,transform:`rotate(${a} 100 100)`,class:'compass-rose-light'}),svg('path',{d:`M100 ${tip}L92 100L100 96Z`,transform:`rotate(${a} 100 100)`,class:'compass-rose-dark'}));}
 face.append(svg('circle',{cx:100,cy:100,r:5,class:'compass-hub'}));dial.append(face,node('span','phone-compass-pointer','▾'));
 const info=node('div','phone-compass-info');info.append(node('span','atlas-kicker','BEARINGS · LIVE PHONE COMPASS'),node('strong','phone-compass-heading','—'),node('span','phone-compass-reference','Physical top edge of your phone'));
 const toggle=node('button','phone-compass-toggle','Start compass');toggle.type='button';toggle.setAttribute('aria-pressed','false');
 const status=node('p','phone-compass-status','Sensors off. Tap Start compass to read your phone’s heading.');status.setAttribute('role','status');
 const tips=node('details','phone-compass-tips');tips.append(node('summary','','Compass tips & accuracy'),node('p','','For an easy reading, hold the phone flat and point its physical top edge (opposite the charging port) ahead. Away from magnetic cases and telescope metal, gently move it in a figure eight. This does not prove accuracy. North is the device’s reference; the browser does not specify magnetic versus true north or heading accuracy. This compass reads the phone here and now, even when planning another place or time. Telescope arrows still require checked sky alignment.'));
 figure.append(dial,info,toggle,status,tips,node('figcaption','','Live phone compass'));return figure;
}

export function createLiveCompass({env=window,root=document}={}){
 let faces=[],drawn=new WeakSet(),headerRequested=false,cameraReference=false,snapshot=null;const listeners=new Set();
 // v1 remembered Stop as a permanent opt-out. Only the explicit setting may do that now.
 const preferenceKey='dvsky:compass:auto:v2';
 let automatic=true;try{automatic=env.localStorage.getItem(preferenceKey)!=='off';}catch{}
 let wanted=automatic,received=false,retriedAfterTap=false;
 const phone=!!env.navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod/i.test(env.navigator.userAgent)||(/Macintosh/i.test(env.navigator.userAgent)&&env.navigator.maxTouchPoints>1)||(env.navigator.maxTouchPoints>0&&env.matchMedia?.('(any-pointer: coarse)').matches);
 const autoOption=root.getElementById('compass-auto');
 if(autoOption){autoOption.checked=automatic;autoOption.addEventListener('change',()=>{
  automatic=autoOption.checked;wanted=automatic;
  try{env.localStorage.setItem(preferenceKey,automatic?'on':'off');}catch{}
  if(!automatic)stop();else{headerRequested=true;received=false;session.start();}
 });}
 const header=root.getElementById('compass-launch'),panel=root.getElementById('phone-compass-dialog');
 if(header&&panel){
  const face=compassVisual();root.getElementById('header-compass-content').append(face);
  const smallDial=face.querySelector('.phone-compass-dial').cloneNode(true);
  smallDial.querySelector('.compass-north').setAttribute('y','48');
  header.append(smallDial);
  header.addEventListener('click',()=>{headerRequested=true;if(!panel.open)panel.showModal();header.setAttribute('aria-expanded','true');if(wanted&&session.status!=='permission'){if(session.active&&received)session.reconnect();else enable();}});
  const close=()=>panel.close();root.getElementById('compass-close').addEventListener('click',close);
  panel.addEventListener('close',()=>{header.setAttribute('aria-expanded','false');sync();header.focus({preventScroll:true});});
  root.getElementById('compass-night').addEventListener('click',()=>{root.getElementById('night').click();night();});
  function night(){root.getElementById('compass-night').setAttribute('aria-pressed',String(root.body.classList.contains('dv-nav-night')));}
  new MutationObserver(night).observe(root.body,{attributes:true,attributeFilter:['class']});night();
  root.addEventListener('keydown',event=>{if(panel.open&&event.key==='Escape'){event.preventDefault();event.stopImmediatePropagation();close();}},true);
 }
 const session=new CompassSession(env,paint);
 const visible=el=>el.checkVisibility?el.checkVisibility({visibilityProperty:true}):!!el.getClientRects().length;
 function paint(){
  const latest=session.history.at(-1),fresh=session.active&&session.status==='receiving'&&latest&&session.now()-latest.time<=3000;
  let heading=null,message=session.message,state=session.status;
  let reference='Physical top edge of your phone';const useCamera=cameraReference&&!panel?.open&&fresh&&Math.abs(skyAngles(latest.camera).alt)<80;if(useCamera)reference='Rear-camera direction · approximate device north';
  if(fresh){received=true;const pose=skyAngles(useCamera?latest.camera:latest.vector);if(Math.abs(pose.alt)>80){message='Lower the phone’s top edge: near vertical, a compass bearing is undefined.';state='tilted';}
   else{heading=pose.az;state='live';message='Live device-north heading · accuracy unknown. Keep away from magnets and telescope metal.';}}
  else if(session.active&&latest){state='waiting';message='Compass enabled · waiting for a fresh reading; heading hidden.';}
  if(state==='off')message='Sensors off. Tap Start compass to read your phone’s heading.';
  const busy=session.active||session.status==='permission';
  if(header){
   const label=heading===null?`Phone compass: ${message} Open compass`:`Phone compass: ${Math.round(heading)%360} degrees · open compass`;
   header.dataset.state=state;header.setAttribute('aria-label',label);header.title=label;
   header.querySelector('svg').style.transform=heading===null?'':'rotate('+(-heading)+'deg)';
   // Let north travel around the rim while keeping the small N upright.
   header.querySelector('.compass-north').setAttribute('transform',`rotate(${heading??0} 100 32)`);
  }
  for(const figure of faces){
   figure.dataset.state=state;figure.querySelector('.phone-compass-face').style.transform=heading===null?'':'rotate('+(-heading)+'deg)';
   const set=(selector,text)=>{const el=figure.querySelector(selector);if(el.textContent!==text)el.textContent=text;};
   set('.phone-compass-heading',heading===null?'—':`${Math.round(heading)%360}° ${['N','NE','E','SE','S','SW','W','NW'][Math.round(heading/45)%8]}`);
   set('.phone-compass-reference',reference);set('.phone-compass-status',message);set('.phone-compass-toggle',busy?'Stop compass':'Start compass');figure.querySelector('button').setAttribute('aria-pressed',String(busy));drawn.add(figure);
  }
  snapshot={status:state,message,active:session.active,wanted,automatic,phone,fresh:!!fresh,current:fresh?skyAngles(latest.camera):null,axes:fresh?{forward:latest.camera,up:latest.vector}:null,heading,time:fresh?latest.time:null};for(const listener of listeners)listener(snapshot);
 }
 function stop(){wanted=false;headerRequested=false;session.stop();paint();}
 function pause(){retriedAfterTap=false;session.stop();session.status='paused';session.message='Compass paused while hidden. It will resume when you return if enabled.';paint();}
 function autoStart(){
  headerRequested=true;received=false;
  // Already-authorized sensors can stream even when a permission API exists.
  // Listen passively on load; request permission only in a real user gesture.
  session.start({interactive:false});
 }
 function sync(){
  faces=[...root.querySelectorAll('.live-phone-compass')];
  const available=!env.document.hidden&&(faces.some(visible)||((headerRequested||wanted)&&header&&visible(header)));
  if((session.active||session.status==='permission')&&env.document.hidden){pause();return;}
  if(wanted&&available&&['off','paused'].includes(session.status))autoStart();
  if(faces.some(figure=>!drawn.has(figure)))paint();
 }
 function enable(){if(session.status==='permission')return;wanted=true;headerRequested=true;if(session.active&&received){session.reconnect();return;}received=false;retriedAfterTap=true;return session.start();}
 root.addEventListener('click',event=>{if(!event.target.closest('.phone-compass-toggle'))return;if(session.active&&received||session.status==='permission')stop();else enable();});
 // Some phone/browser combinations withhold the first stream until a site tap.
 // Retry once for a missing stream, never for a jump or a stream that became stale.
 const retryAfterTap=event=>{
  if(!event.isTrusted||event.repeat||event.target.closest?.('.phone-compass-toggle,#compass-auto,#compass-launch,#home-atlas-follow,#home-manual-map,#enable-sensors')||!automatic||!wanted||retriedAfterTap||!['waiting','receiving','gesture','unreliable','paused'].includes(session.status)||received)return;
  retriedAfterTap=true;session.active?session.reconnect():autoStart();
 };
 root.addEventListener('pointerdown',retryAfterTap,true);root.addEventListener('keydown',retryAfterTap,true);
 // Watch only placement/visibility changes, not our own heading text updates.
 const observer=new MutationObserver(changes=>{if(changes.some(change=>change.type==='attributes'||[...change.addedNodes,...change.removedNodes].some(el=>el.nodeType===1&&(el.matches('.live-phone-compass')||el.querySelector('.live-phone-compass')))))sync();});
 observer.observe(root.documentElement||root,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','open','class']});
 env.document.addEventListener('visibilitychange',()=>{if(env.document.hidden)pause();else sync();});env.addEventListener('pagehide',pause);env.addEventListener('pageshow',sync);root.addEventListener('click',event=>{if(event.target.closest?.('#enable-sensors')&&wanted&&!session.active)session.start();});sync();
 return {stop,enable,phone,get automatic(){return automatic;},ensure(){if(!automatic)return;if(!wanted)wanted=true;headerRequested=true;if(session.active){session.reconnect();return;}if(session.status!=='permission')autoStart();},get snapshot(){return snapshot;},subscribe(listener){listeners.add(listener);if(snapshot)listener(snapshot);return ()=>listeners.delete(listener);},reference(mode){const value=mode==='camera';if(value===cameraReference)return;cameraReference=value;paint();}};
}


import {createHomeGuidance} from './home-guidance.js?v=home-guide-1';
import {objectPhoto} from './object-cards.js?v=photos-1';
import {createSkyAtlas} from './sky-atlas.js?v=sky-open-1';
import {positionFor} from './sky-position.js?v=catalogue-1';
import {localParts} from './observing-time.js?v=abt-1';

// Home is always a real-time sky preview. It never manufactures an alignment
// or passes uncalibrated compass readings into the telescope-guidance engine.
export function createHomeSky({A,site,catalogue,compass,getPointing,getContext=()=>({planning:false,practice:false,instant:new Date()}),onSelect=()=>{},onTarget,onSetup,onGuideSetup=onSetup,onGuideMode=()=>{},onGuideChange=()=>{},onMeteor=()=>{}}){
 const $=id=>document.getElementById(id),home=$('home-view'),slot=$('home-sky-slot');
 const card=$('atlas-card').cloneNode(true),ids=new Set([card,...card.querySelectorAll('[id]')].map(el=>el.id).filter(Boolean));
 for(const el of [card,...card.querySelectorAll('*')]){
  if(el.id)el.id='home-'+el.id;
  for(const attr of ['aria-labelledby','aria-describedby','aria-controls','for'])if(el.hasAttribute(attr))el.setAttribute(attr,el.getAttribute(attr).split(' ').map(id=>ids.has(id)?'home-'+id:id).join(' '));
 }
 card.classList.add('home-live-sky');card.open=true;card.querySelector(':scope>summary').addEventListener('click',e=>e.preventDefault());
 card.querySelector('.dv-nav-location').className='home-observer-location';
 card.querySelector('.atlas-kicker').textContent='BARKER AFTER DARK · YOUR WINDOW TO THE UNIVERSE';
 const title=card.querySelector('#home-atlas-title'),h1=document.createElement('h1');h1.id=title.id;h1.textContent='Your sky. In motion.';title.replaceWith(h1);
 const canvas=card.querySelector('canvas');canvas.setAttribute('aria-label','Live sky preview. On a phone, point the rear camera toward the sky and turn or tilt the phone. Phone orientation is approximate until aligned. Use Manual map on a computer.');
 card.querySelector('#home-atlas-align').textContent='Set up telescope';
 card.querySelector('.atlas-follow-guide').innerHTML='<summary>Phone view, permissions & accuracy</summary><p>Hold the phone upright and point its rear camera toward the sky. Turning and tilting the phone moves this calculated star view; camera video is not needed. Dragging does not disconnect live phone following. Pinch or use + and − to zoom.</p><p>Already-allowed sensors start automatically. If your browser requires permission, use Enable phone view once. In Chrome, check Settings → Site settings → Motion sensors if readings remain unavailable. Relative motion alone cannot provide north. A fresh absolute orientation sample is required.</p><p>Unaligned phone view uses the device’s north reference and can be offset by magnetic interference. It is labelled approximate. Tap Guide on a selected object for approximate handheld arrows without star alignment. Telescope-mounted guidance requires one-object alignment. Setup walks you through any missing steps and returns here. Changing the selected place changes the calculated sky; confirm that place before using physical guidance.</p><p>Temporary sensor gaps pause the view and it resumes with fresh readings. No saved bearing or pretend sensor reading is shown as live. On a computer, use Manual map, direction buttons or keyboard arrows.</p>';
 card.querySelector('.atlas-follow-guide').classList.replace('atlas-follow-guide','home-atlas-follow-guide');
 const manual=document.createElement('button');manual.type='button';manual.id='home-manual-map';manual.textContent='Manual map';card.querySelector('.atlas-follow-panel>div').append(manual);
 const mapHelp=card.querySelector('.atlas-options>p');mapHelp.textContent='Phone view follows orientation automatically where sensors are available. Manual map keeps browsing available without sensors. The current place and real time are shown below.';
 for(const button of card.querySelectorAll('[data-atlas-bearing]')){button.dataset.homeAtlasBearing=button.dataset.atlasBearing;button.removeAttribute('data-atlas-bearing');}card.querySelector('.atlas-options').classList.replace('atlas-options','home-atlas-options');
 // One location control, directly above the sky; reuse the existing forms and handlers.
 const locationPanel=$('home-location-panel'),locationBar=document.createElement('section');
 locationBar.className='home-sky-location';locationBar.setAttribute('aria-label','Location for the live sky');
 locationBar.innerHTML='<p class="home-location-kicker">SKY & FORECAST LOCATION</p><strong id="home-active-location"></strong><div class="home-location-choices"><button type="button" id="home-use-phone-location" aria-pressed="false"><span aria-hidden="true">□</span> Phone location</button><button type="button" id="home-choose-place" aria-expanded="false" aria-controls="home-location-panel"><span aria-hidden="true">□</span> Choose a place</button></div><p id="home-location-source"></p><p class="home-location-help">A nearby town is enough to browse. For pointing, use your actual observing site. Saved locations work without GPS or cell service; weather needs a connection to refresh.</p><p id="home-location-feedback" role="status"></p>';
 card.querySelector('.atlas-stage').before(locationBar,locationPanel);slot.append(card);
 const phoneLocation=$('home-use-phone-location'),choosePlace=$('home-choose-place');
 function locationUI(){
  const gps=site.source==='geolocation',pending=$('use-location').disabled;
  $('home-active-location').textContent=`${site.label} · ${Math.abs(site.latitude).toFixed(3)}° ${site.latitude<0?'S':'N'}, ${Math.abs(site.longitude).toFixed(3)}° ${site.longitude<0?'W':'E'}`;
  phoneLocation.setAttribute('aria-pressed',String(gps));phoneLocation.querySelector('span').textContent=gps?'☑':'□';phoneLocation.disabled=pending;
  choosePlace.querySelector('span').textContent=gps?'□':'☑';choosePlace.setAttribute('aria-expanded',String(locationPanel.open));
  $('home-location-source').textContent=gps?`Phone fix in use · accuracy ±${Math.round(site.accuracy)} m. Update after moving; this is not live tracking.`:site.source==='saved'?'Last saved place in use · no new GPS fix.':site.source==='default'?'Default place in use · choose your location if you are elsewhere.':'Chosen place in use · GPS is optional.';
  const feedback=$('location-status').textContent;$('home-location-feedback').textContent=/^(Saved on this browser|Restored your last|Using the default|Remembers the last)/.test(feedback)?'':feedback;
 }
 phoneLocation.addEventListener('click',()=>{$('use-location').click();locationUI();});
 choosePlace.addEventListener('click',()=>{locationPanel.open=!locationPanel.open;if(locationPanel.open){const search=locationPanel.querySelector('.dv-location-search');search.open=true;$('place-query').focus({preventScroll:true});}locationUI();});
 locationPanel.addEventListener('toggle',locationUI);
 new MutationObserver(locationUI).observe($('location-status'),{childList:true,subtree:true,characterData:true});
 locationUI();
 const target=document.createElement('div');target.id='home-sky-target';target.className='home-sky-target';target.hidden=true;
 const targetPhoto=document.createElement('span');targetPhoto.className='home-sky-photo-host';let targetPhotoId='';const targetName=document.createElement('strong'),targetPlace=document.createElement('span'),targetButton=document.createElement('button');targetButton.type='button';targetButton.textContent='Guide';targetButton.id='home-sky-guide';targetButton.setAttribute('aria-label','Guide to the selected object on this sky');const targetClose=document.createElement('button');targetClose.type='button';targetClose.id='home-sky-target-close';targetClose.textContent='×';targetClose.setAttribute('aria-label','Close selected object card');targetClose.addEventListener('click',()=>{guide.stop();target.hidden=true;});target.append(targetPhoto,targetName,targetPlace,targetButton,targetClose);target.restore=()=>{target.hidden=false;renderTarget();};card.querySelector('.atlas-follow-panel').after(target);
 const eventCard=document.createElement('section');eventCard.id='home-sky-event-card';eventCard.className='home-sky-event-card';eventCard.hidden=true;eventCard.innerHTML='<strong id="home-sky-event-name"></strong><p id="home-sky-event-directions"></p><button type="button" id="home-sky-event-details">Where &amp; when to look</button><button type="button" id="home-sky-event-close" aria-label="Close meteor radiant details">×</button>';card.querySelector('.atlas-stage').append(eventCard);let eventId='';$('home-sky-event-details').addEventListener('click',()=>{if(eventId)onMeteor(eventId);});$('home-sky-event-close').addEventListener('click',()=>{eventCard.hidden=true;});eventCard.restore=()=>{eventCard.hidden=false;};
 const guide=createHomeGuidance({stage:card.querySelector('.atlas-stage'),getPose:getPointing,onResume:id=>{selected=id;following=true;compass.ensure();onTarget(id);refresh(true);paint();},onSetup:onGuideSetup,onMode:onGuideMode,onChange:()=>{if(!guide.targetId)target.hidden=false;onGuideChange();}});
 // Keep the existing controls, event handlers, mode choices and saved data.
 const dock=document.createElement('nav');dock.className='home-tool-dock';dock.setAttribute('aria-label','Observing tools');
 const oldActions=home.querySelector('.dv-app-cards');for(const button of [home.querySelector('.home-find-target'),...oldActions.querySelectorAll('button'),home.querySelector('.home-mission')])if(button&&!dock.contains(button))dock.append(button);
 oldActions.replaceWith(dock);home.querySelector('.experience-picker').after(dock);
 let positions=new Map(),selected='Moon',following=compass.phone&&compass.automatic,reading=compass.snapshot,lastSite='',updating=false,pointingStamp=-Infinity,positionKey='',aircraftActive=false,previousFollowing=true;
 const sky=createSkyAtlas({A,site,catalogue,prefix:'home-',phonePreview:true,onEventSelect:onMeteor,onPreviewToggle:enabled=>{following=enabled;if(enabled)compass.enable();paint();},onSelect:id=>{if(aircraftActive)return;eventCard.hidden=true;guide.stop();selected=id;onSelect(id);target.hidden=false;renderTarget();refresh(true);}});
 const visible=()=>!document.hidden&&!home.hidden;
 const motion=document.createElement('div');motion.id='home-motion-state';motion.className='home-motion-state';motion.setAttribute('role','status');card.querySelector('.atlas-stage').append(motion);
 function resumePhone(){if((getPointing()?.map?.calibrated&&!getPointing()?.practice)||(compass.phone&&compass.automatic)){following=true;compass.ensure();}refresh(true);}
 const set=(id,value)=>{const el=$(id);if(el.textContent!==value)el.textContent=value;};
 function renderTarget(){const o=catalogue.find(o=>o.id===selected),p=positions.get(selected);if(!o||!p)return;if(targetPhotoId!==o.id){const photo=objectPhoto(o,{decorative:true});targetPhoto.replaceChildren(photo);targetPhotoId=o.id;}targetName.textContent=o.name;targetPlace.textContent=o.id==='Sun'?'Sun · never aim an unfiltered telescope at it.':p.alt>0?`${Math.round(p.alt)}° up · calculated for ${site.label}`:'Below the selected location’s horizon';}
 function paint(){
  if(!visible())return;guide.paint();
  const context=getContext(),pose=aircraftActive?null:getPointing(),aligned=!!pose?.map?.calibrated;if(aircraftActive)following=true;
  let ready=false,current=null,axes=null,kind='approximate',message='Waiting for real phone readings. Enable phone view if your browser needs a permission tap.';
  if(aligned||(guide.targetId&&pose?.approximate)){ready=performance.now()-pointingStamp<1500&&pose.map.ready===true&&Number.isFinite(pose.map.current?.az)&&Number.isFinite(pose.map.current?.alt);current=ready?pose.map.current:null;kind=aligned?'aligned':'approximate';message=!aligned?'Approximate handheld direction · alignment optional; compass accuracy unverified.':ready?`Following your aligned ${pose.mode==='mounted'?'telescope':'phone'} · phone estimates, not telescope encoders.`:'Aligned view paused · '+(pose.map.message||'waiting for fresh checked readings.')+' It resumes automatically.';}
  else if(reading?.fresh&&reading.current){ready=true;current=reading.current;axes=reading.axes;message=`Approximate phone view · sky for ${site.label}. Tap Guide on a selected object for approximate handheld arrows, or align first for telescope guidance.`;}
  else if(reading?.fresh)message='Raise the rear camera toward the sky. Near straight up or down, a north bearing is undefined.';
  else if(reading?.status==='denied'||reading?.status==='unsupported')message=reading.message;
  else if(reading?.status==='paused')message='Phone view paused. Fresh readings will be used when you return.';
  else if(!reading?.wanted)message='Phone sensors are off. Use Enable phone view, or explore manually.';
  compass.reference(following&&(!aligned||pose.mode!=='mounted')?'camera':'top');
  sky.preview({enabled:following&&!context.planning,ready,current,axes,kind,message,supported:!!(window.DeviceOrientationEvent||window.AbsoluteOrientationSensor)&&isSecureContext});
  const tracking=!following?'manual':ready?aligned?'aligned':'following':reading?.status==='denied'?'denied':reading?.status==='unsupported'?'unsupported':'waiting';motion.dataset.state=tracking;motion.textContent=context.practice?'PRACTICE · assumed alignment, not real telescope pointing':context.planning?'PLANNED SKY · phone follow is off':tracking==='following'?(current.alt<0?'Following phone · below the horizon':current.alt>85?'Following phone · overhead sky':'Following phone · approximate'):tracking==='aligned'?'Following aligned '+(pose.mode==='mounted'?'telescope':'phone'):tracking==='manual'?'Manual view · phone tilt paused':tracking==='denied'?'Motion permission denied · tap Enable phone tilt':tracking==='unsupported'?'Motion sensors unavailable · manual map':'Waiting for sensors · '+(reading?.message||'tap Enable phone view if permission is needed.');
  set('home-atlas-live-badge',context.practice?'◷ PRACTICE':context.planning?'◷ PLANNED SKY':following&&ready?aligned?'● ALIGNED VIEW':'● FOLLOWING PHONE':following?'◌ WAITING FOR SENSORS':'✧ MANUAL VIEW');
  manual.setAttribute('aria-pressed',String(!following));if(context.planning)$('home-atlas-follow').disabled=true;
 }
 function refresh(force=false){
  if(!visible()||updating)return;updating=true;
  try{
   locationUI();const key=site.latitude+':'+site.longitude;if(key!==lastSite){lastSite=key;sky.locationChanged();}
   const context=getContext(),now=context.instant?new Date(context.instant):new Date(),nextPositionKey=[site.latitude,site.longitude,site.height,Math.floor(now.getTime()/10000)].join(':');if(nextPositionKey!==positionKey){positions=new Map(catalogue.map(o=>[o.id,positionFor(A,o,now,site)]));positionKey=nextPositionKey;}sky.update(positions,selected,now,!!context.planning);
   const zone=site.clockTimezone||'UTC',p=localParts(now,zone);set('home-clock',(context.practice?'PRACTICE · ':context.planning?'PLANNED · ':'')+DVSkyTime.formatter('en-CA',{timeZone:zone,weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(now));
   document.querySelector('.home-observer-location').textContent=`${site.label} · ${site.latitude.toFixed(4)}°, ${site.longitude.toFixed(4)}° · ${site.physicalConfirmed?'observing site confirmed':'selected place; confirm for telescope guidance'}`;
   card.dataset.localDate=p.date;renderTarget();paint();
  }catch(error){canvas.dataset.error=error.message;sky.fail();set('home-atlas-follow-state','Sky unavailable: '+error.message+'. Forecast and sky tools remain available.');}
  finally{updating=false;}
 }
 new MutationObserver(()=>{$('home-sky-event-directions').textContent=$('home-atlas-event-hint').textContent;}).observe($('home-atlas-event-hint'),{childList:true,subtree:true});
 const unsubscribe=compass.subscribe(state=>{reading=state;paint();});
 manual.addEventListener('click',()=>{following=false;paint();sky.refresh();});
 $('home-atlas-align').addEventListener('click',onSetup);targetButton.addEventListener('click',()=>{const object=catalogue.find(o=>o.id===selected);if(!object)return;target.hidden=true;guide.start(object);});
 $('home-atlas-center').addEventListener('click',()=>{following=false;target.hidden=false;renderTarget();sky.centerTarget();paint();});
 new MutationObserver(()=>{if(visible()){card.open=true;resumePhone();}else compass.reference('top');onGuideChange();}).observe(home,{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('visibilitychange',()=>{if(visible())resumePhone();});window.addEventListener('pageshow',()=>{if(visible())resumePhone();});
 setInterval(()=>refresh(),10000);refresh(true);
 return {get aircraftActive(){return aircraftActive;},aircraftMode(enabled,interactive=true){if(enabled&&!aircraftActive)previousFollowing=following;aircraftActive=!!enabled;manual.disabled=aircraftActive;if(enabled){guide.stop();target.hidden=true;eventCard.hidden=true;following=true;compass.reference('camera');interactive?compass.enable():compass.ensure();}else following=previousFollowing;paint();sky.refresh();},aircraftPose(){const fresh=!!reading?.fresh&&Number.isFinite(reading.time)&&performance.now()-reading.time<=1500&&Array.isArray(reading.axes?.forward);return {ready:fresh,vector:fresh?reading.axes.forward:null,message:reading?.message||'Waiting for real phone direction.'};},projectAircraft(p){return sky.projectSky(p);},stopGuidance(){guide.stop();},get context(){return getContext();},refresh,showMeteor(id){eventId=id;eventCard.hidden=false;$('home-sky-event-name').textContent=id.split('-').map(w=>w.charAt(0).toUpperCase()+w.slice(1)).join(' ')+' · meteor radiant';guide.stop();following=false;target.hidden=true;refresh(true);sky.centerEvent(id);card.open=true;$('home-sky-canvas').scrollIntoView({block:'center'});},pose(){pointingStamp=performance.now();paint();},guideTo(id){eventCard.hidden=true;const object=catalogue.find(o=>o.id===id);if(!object)return;selected=id;following=true;target.hidden=true;guide.start(object);paint();},showSelection(){target.hidden=false;renderTarget();},showHop(ids){following=false;sky.showHop(ids);paint();},fail(){sky.fail();},select(id){eventCard.hidden=true;if(!catalogue.some(o=>o.id===id))return;guide.stop();selected=id;onSelect(id);following=false;target.hidden=false;refresh(true);sky.centerTarget();paint();},get guidedTarget(){return guide.targetId;},resumeGuidance(){following=true;resumePhone();guide.paint();onGuideChange();},get following(){return following;},resume:resumePhone,unsubscribe};
}




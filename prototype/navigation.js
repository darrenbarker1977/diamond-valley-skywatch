import {createDisclosureHistory} from './disclosure-history.js?v=back-2';
import {createAppHistory} from './app-history.js?v=back-1';
export function createNavigation({dialog,launch,stopCamera,forecastURL,onGuide=()=>{},onSection=()=>{},onShown=()=>{},getEntrySection=()=>'objects',getStage=()=>null,restoreStage=()=>{}}){
 const $=id=>document.getElementById(id);let view='home',sectionName='objects',applying=false,replaying=false,order=[],syncing=false;
 const menus=[...document.querySelectorAll('[data-app-view]')];
 let forecastDisclosures=null;const disclosures=createDisclosureHistory({onChange:()=>syncLayers()});
 const layerNodes={camera:$('camera-view'),compass:$('phone-compass-dialog'),sightings:null,awake:$('screen-awake-info')};
 function isOpen(name){if(name.startsWith('detail:'))return disclosures.isOpen(name);if(name.startsWith('forecast-detail:'))return forecastDisclosures?.isOpen(name)||false;if(name==='home-guide')return !dialog.open&&!$('home-view').hidden&&$('home-guidance')?.hidden===false;if(name==='home-event')return !dialog.open&&!$('home-view').hidden&&$('home-sky-event-card')?.hidden===false;if(name==='home-target')return !dialog.open&&!$('home-view').hidden&&$('home-sky-target')?.hidden===false;if(name==='home-focus')return document.body.classList.contains('sky-focus');if(name==='home-camera')return $('home-camera')?.getAttribute('aria-pressed')==='true';if(name==='home-hours')return !$('home-view').hidden&&$('home-weather-hours')?.hidden===false;if(name==='scope')return dialog.open&&document.body.classList.contains('dv-scope-view');const el=name==='home-sheet'?$('home-sky-sheet'):name==='weather'?$('forecast-reader'):name==='sightings'?$('seen-history'):layerNodes[name];return !!el?.open&&(!['camera','sightings'].includes(name)||dialog.open);}
 function layers(){order=order.filter(isOpen);for(const name of ['sightings','awake','scope','camera','compass','weather','home-sheet','home-event','home-target','home-guide','home-hours','home-focus','home-camera',...disclosures.names(),...(forecastDisclosures?.names()||[])])if(isOpen(name)&&!order.includes(name))order.push(name);return [...order];}
 function closeLayer(name){
  if(!isOpen(name))return;
  if(name.startsWith('detail:'))disclosures.close(name);else if(name.startsWith('forecast-detail:'))forecastDisclosures?.close(name);else if(name==='home-event')$('home-sky-event-close')?.click();else if(name==='home-target')$('home-sky-target-close')?.click();else if(name==='home-focus')$('home-focus')?.click();else if(name==='home-camera')$('home-camera')?.click();else if(name==='home-guide')$('home-guide-close')?.click();else if(name==='home-event')return !dialog.open&&!$('home-view').hidden&&$('home-sky-event-card')?.hidden===false;if(name==='home-target')return !dialog.open&&!$('home-view').hidden&&$('home-sky-target')?.hidden===false;if(name==='home-focus')return document.body.classList.contains('sky-focus');if(name==='home-camera')return $('home-camera')?.getAttribute('aria-pressed')==='true';if(name==='home-hours')$('home-tonight-open')?.click();else if(name==='home-sheet')$('home-sky-sheet')?.close();else if(name==='weather')$('forecast-reader')?.reader?.close();else if(name==='camera')stopCamera();else if(name==='scope')$('scope-exit').click();else if(name==='compass')$('phone-compass-dialog').close();else if(name==='sightings')$('seen-history').open=false;else if(name==='awake')$('screen-awake-info').open=false;
 }
 function mark(){for(const button of document.querySelectorAll('.dv-app-header button')){const active=button.dataset.appView===view;if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');}}
 function route(){return {view:dialog.open?'navigator':view,underlay:view,section:dialog.open?sectionName:'objects',stage:dialog.open&&sectionName==='walkthrough'?getStage():null,layers:layers(),...($('home-sky-sheet')?.open?{sheetTab:$('home-sky-sheet').dataset.tab}:{})};}
 function batch(action){const previous=applying;applying=true;try{return action();}finally{disclosures.baseline();forecastDisclosures?.baseline();applying=previous;checkpoint();}}
 function record(next,{replace=false}={}){
  let prior=history.current;
  const differentScreen=['view','underlay','section','stage'].some(key=>prior[key]!==next[key]);
  if(differentScreen&&next.layers.length){const {sheetTab,...screen}=next;history.commit({...screen,layers:[]},{replace});prior=history.current;replace=false;}
  if(!replace&&prior.layers.every((name,i)=>next.layers[i]===name)&&next.layers.length>prior.layers.length+1){for(let n=prior.layers.length+1;n<next.layers.length;n++){const {sheetTab,...screen}=next,layers=next.layers.slice(0,n);history.commit({...screen,layers,...(layers.includes('home-sheet')&&sheetTab?{sheetTab}:{})});}}
  history.commit(next,{replace});
 }
 function checkpoint(){if(!applying){const next=route();record(next,{replace:next.sheetTab===history.current.sheetTab&&history.current.layers.some(x=>['camera','scope','awake','compass','weather','home-sheet'].includes(x))});}}
 function section(name){
  if(name==='finder'&&!replaying){onGuide();return;}
  if(!replaying&&!applying&&name!==sectionName)for(const layer of [...layers()].reverse())if(!layer.startsWith('detail:')&&!layer.startsWith('forecast-detail:'))closeLayer(layer);
  sectionName=name;onSection(name);$('nav-title').textContent=({walkthrough:'Set up your pointing',objects:'Your selected target',mission:'Barker’s Night Mission',pointing:'Sensors & alignment',equipment:'Your telescope & eyepieces',field:'Beyond the forecast','finder-tools':'Vibration & feedback',time:'Sky time & practice'})[name]||'Sky tools';
  for(const [id,wanted]of [['pointing','pointing'],['equipment','equipment']]){$(id).hidden=name!==wanted;$(id).open=name===wanted;}
  document.querySelector('.dv-nav-content').hidden=!['objects','finder'].includes(name);$('compact-guidance').hidden=name!=='objects';
  document.querySelector('.dv-nav-explore').hidden=name!=='objects';document.querySelector('.dv-nav-browser').hidden=name!=='objects';$('finder-view').hidden=name!=='finder-tools';
  $('walkthrough-view').hidden=name!=='walkthrough';$('mission-view').hidden=name!=='mission';$('field-view').hidden=name!=='field';$('time-planner').hidden=!['time','mission','field'].includes(name);document.querySelector('.practice-tools').hidden=name!=='time';
  document.body.classList.toggle('dv-app-finder-mode',name==='finder');
  for(const button of document.querySelectorAll('[data-nav-section]'))button.setAttribute('aria-pressed',String(button.dataset.navSection===name));
  document.querySelector(`[data-nav-section="${name}"]`)?.scrollIntoView({block:'nearest',inline:'nearest'});if(name!=='pointing')stopCamera();dialog.scrollTop=0;window.scrollTo(0,0);onShown(name);disclosures.baseline();forecastDisclosures?.baseline();checkpoint();
 }
 function loadForecast(url){const frame=$('forecast-frame');try{frame.contentWindow.location.replace(url);}catch{frame.src=url;}frame.dataset.loadedUrl=url;}
 function ensureForecast(){
  const frame=$('forecast-frame'),url=forecastURL(frame.dataset.src);frame.title=(new URL(url).searchParams.get('name')||'Diamond Valley')+' five-day stargazing forecast';
  let actualURL='';try{actualURL=frame.contentWindow.location.href;}catch{}
  if(frame.dataset.loadedUrl!==url||actualURL!==url)loadForecast(url);
  else{frame.contentWindow?.postMessage({type:'dvsky-weather-request'},location.origin);try{frame.contentWindow.dispatchEvent(new Event('focus'));}catch{}}
  return frame;
 }
 function show(name){
  view=name;
  // Close the Navigator only after its destination is known, so its close event
  // cannot add an intermediate Home entry while opening Forecast.
  const wasApplying=applying;applying=true;for(const layer of [...layers()].reverse())if(!layer.startsWith('detail:')&&!layer.startsWith('forecast-detail:'))closeLayer(layer);if(dialog.open)dialog.close();section('objects');
  $('home-view').hidden=name!=='home';$('forecast-view').hidden=name!=='forecast';document.body.classList.remove('dv-app-navigator-mode');document.body.classList.toggle('dv-app-forecast-mode',name==='forecast');
  if(name==='forecast')ensureForecast();disclosures.baseline();forecastDisclosures?.baseline();mark();window.scrollTo(0,0);applying=wasApplying;checkpoint();
 }
 function replay(target,previous){
  if(target.view==='navigator'&&target.section==='finder'){target={view:'home',underlay:'home',section:'objects',stage:null,layers:[]};previous=null;}
  applying=true;replaying=true;
  try{
   for(const name of [...layers()].reverse())if(!target.layers.includes(name))closeLayer(name);
   const sameScreen=previous&&previous.view===target.view&&previous.underlay===target.underlay&&previous.section===target.section&&previous.stage===target.stage;
   if(!sameScreen){
   view=target.underlay;
   if(target.view==='navigator'){
    if(!dialog.open)launch.click();
    $('home-view').hidden=view!=='home';$('forecast-view').hidden=view!=='forecast';document.body.classList.remove('dv-app-forecast-mode');document.body.classList.add('dv-app-navigator-mode');
    section(target.section);if(target.section==='walkthrough'&&target.stage!==null)restoreStage(target.stage);
   }else show(target.view);
   }
   if(target.sheetTab)$('home-sky-sheet')?.selectTab?.(target.sheetTab);
   for(const name of target.layers){
    if(isOpen(name))continue;
    if(name.startsWith('detail:'))disclosures.restore(name);else if(name.startsWith('forecast-detail:'))forecastDisclosures?.restore(name);else if(name==='home-event')$('home-sky-event-card')?.restore?.();else if(name==='home-target')$('home-sky-target')?.restore?.();else if(name==='home-focus')$('home-focus')?.click();else if(name==='home-guide')$('home-guidance')?.guide?.restore();else if(name==='home-event')return !dialog.open&&!$('home-view').hidden&&$('home-sky-event-card')?.hidden===false;if(name==='home-target')return !dialog.open&&!$('home-view').hidden&&$('home-sky-target')?.hidden===false;if(name==='home-focus')return document.body.classList.contains('sky-focus');if(name==='home-camera')return $('home-camera')?.getAttribute('aria-pressed')==='true';if(name==='home-hours')$('home-tonight-open')?.click();else if(name==='home-sheet'&&$('home-sky-sheet'))$('home-sky-sheet').showModal();else if(name==='weather'&&$('forecast-reader')?.reader?.date)$('forecast-reader').showModal();else if(name==='compass')$('phone-compass-dialog').showModal();
    else if(name==='scope'&&dialog.open&&sectionName==='finder')$('finder-scope-view').click();
    else if(name==='sightings'&&dialog.open){$('seen-history').open=true;$('seen-history').scrollIntoView({block:'start'});}
    else if(name==='awake')$('screen-awake-info').open=true;
    // Camera access always needs a fresh explicit tap; Forward never requests it.
   }
   for(const name of [...layers()].reverse())if(!target.layers.includes(name))closeLayer(name);
   if($('forecast-frame').dataset.loadedUrl)ensureForecast();
   mark();const actual=route();history.commit(actual,{replace:true});if(target.layers.some(name=>['camera','home-camera'].includes(name)&&!actual.layers.includes(name)))queueMicrotask(()=>history.backTo(actual));
  }finally{applying=false;replaying=false;}
 }
 const history=createAppHistory({onRestore:replay});
 function syncLayers(){
  if(applying||syncing)return;const actual=layers(),prior=history.current.layers;if(JSON.stringify(actual)===JSON.stringify(prior)&&route().sheetTab===history.current.sheetTab)return;
  if(route().sheetTab!==history.current.sheetTab&&actual.includes('home-sheet')&&prior.includes('home-sheet')){history.commit(route());return;}
  const removed=prior.some(x=>!actual.includes(x)),added=actual.some(x=>!prior.includes(x));
  if(removed&&!added&&actual.every((x,i)=>x===prior[i])){syncing=history.backTo(route());if(syncing)return;}
  const next=route();record(next,{replace:removed});
 }
 // Session-history restoration can restore a hidden iframe after popstate.
 // Reconcile its URL in the next task, after the browser finishes that restore.
 window.addEventListener('popstate',()=>{syncing=false;setTimeout(()=>{if($('forecast-frame').dataset.loadedUrl)ensureForecast();},0);});
 new MutationObserver(syncLayers).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['open','class','hidden']});
 $('forecast-frame').addEventListener('load',()=>{const frame=$('forecast-frame');try{if(frame.dataset.loadedUrl&&frame.contentWindow.location.href!==forecastURL(frame.dataset.src)){ensureForecast();return;}}catch{}try{forecastDisclosures=createDisclosureHistory({root:$('forecast-frame').contentDocument,prefix:'forecast-detail:',active:()=>view==='forecast'&&!dialog.open,onChange:()=>syncLayers()});}catch{forecastDisclosures=null;}$('forecast-frame').contentWindow?.postMessage({type:'dvsky-weather-request'},location.origin);});
 for(const button of menus)button.addEventListener('click',()=>show(button.dataset.appView));
 for(const button of document.querySelectorAll('[data-open-section]'))if(button!==launch)button.addEventListener('click',()=>batch(()=>{if(!dialog.open)launch.click();section(button.dataset.openSection);mark();}));
 for(const button of document.querySelectorAll('[data-nav-section]'))button.addEventListener('click',()=>section(button.dataset.navSection));
 launch.addEventListener('click',()=>{closeLayer('home-sheet');$('home-view').hidden=view!=='home';$('forecast-view').hidden=view!=='forecast';document.body.classList.remove('dv-app-forecast-mode');document.body.classList.add('dv-app-navigator-mode');section(getEntrySection());mark();});
 dialog.addEventListener('close',()=>{if(dialog.open)return;const wanted=view;$('home-view').hidden=wanted!=='home';$('forecast-view').hidden=wanted!=='forecast';document.body.classList.remove('dv-app-navigator-mode');document.body.classList.toggle('dv-app-forecast-mode',wanted==='forecast');if(history.current.view==='navigator'&&!applying)show(wanted);mark();});
 const height=()=>document.documentElement.style.setProperty('--app-header-height',$('app-header').getBoundingClientRect().height+'px');
 if(globalThis.ResizeObserver)new ResizeObserver(height).observe($('app-header'));height();
 applying=true;section('objects');applying=false;
 return {sheetChanged(){disclosures.baseline();checkpoint();},section,ensureForecast,checkpoint,batch,open(name){return batch(()=>{if(!dialog.open)launch.click();section(name);});},back:()=>history.back(),restore:()=>history.restore(),locationChanged(){const frame=$('forecast-frame');if(frame.dataset.loadedUrl)ensureForecast();}};
}




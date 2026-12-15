import {rankTargets} from './forecast-targets.js?v=mission-1';
import {objectPhoto} from './object-cards.js?v=photos-1';
import {viewingPlan,describe} from './eyepieces.js?v=catalogue-1';
import {nightDate,localInstant,shortClock} from './observing-time.js?v=abt-1';
import {coordinateKey,weatherAt,assessWeather} from './mission-weather.js?v=abt-1';

// Home always uses the real observing night, never Navigator's practice clock.
export function homeTargetModel(A,{site,now=new Date(),snapshot=null,limit=6}){
 const zone=site.clockTimezone||'UTC',night=nightDate(now,zone),start=localInstant(night,18*60,zone),end=localInstant(night,30*60,zone),from=Math.max(start.getTime(),new Date(now).getTime());
 const weather=snapshot?.coordinateKey===coordinateKey(site)&&Number.isFinite(snapshot.stamp)&&snapshot.stamp<=new Date(now).getTime()+300000&&new Date(now).getTime()-snapshot.stamp<7*86400000?snapshot:null,best=new Map();
 for(let t=from;t<end.getTime();t+=30*60000){
  const date=new Date(t),row=weatherAt(weather,date),outlook=assessWeather(row),penalty=!outlook.known?12:!outlook.usable?45:Number.isFinite(row?.cloud_cover)?row.cloud_cover*.25:0;
  for(const item of rankTargets(A,site,[date])){
   if(item.alt>80)continue;
   const score=item.score-penalty,prior=best.get(item.object.id);
   if(!prior||score>prior.homeScore)best.set(item.object.id,{...item,homeScore:score,weather:row,outlook});
  }
 }
 const sorted=[...best.values()].sort((a,b)=>b.homeScore-a.homeScore||a.object.id.localeCompare(b.object.id)),targets=[],types=new Map();
 for(const item of sorted){const type=item.object.type;if((types.get(type)||0)>=2)continue;targets.push(item);types.set(type,(types.get(type)||0)+1);if(targets.length>=limit)break;}
 targets.sort((a,b)=>a.date-b.date||b.homeScore-a.homeScore);
 return {night,zone,start,end,targets,weather};
}
export function createHomeTargets({A,site,getSnapshot=()=>null,getKit,onTarget,onBrowse}){
 const home=document.getElementById('home-view'),card=document.createElement('details');card.id='home-targets';card.className='home-targets tidy-panel';card.open=true;
 card.innerHTML='<summary><span><span class="home-target-kicker">A LITTLE SKY INSPIRATION</span><strong>Tonight’s best targets</strong></span><span class="home-target-order">Earliest first</span></summary><div class="home-target-body"><p id="home-target-place"></p><div id="home-target-list"></div><p id="home-target-status" role="status"></p><button type="button" id="home-target-browse">Browse all objects</button><details class="home-target-notes"><summary>About these times</summary><p>Roughly 30-minute estimates for the remaining night, based on darkness, useful altitude, Moon interference and the forecast where available. Cloud does not remove every target: poor conditions remain a caution for planning. Reference photographs do not predict the view through an eyepiece. Terrain and actual visibility are unconfirmed.</p></details></div>';
 home.querySelector('#home-sky-slot').after(card);
 const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./home-targets.css?v=home-targets-1',import.meta.url).href;document.head.append(css);
 const $=id=>document.getElementById(id),list=$('home-target-list');let signature='';
 $('home-target-browse').addEventListener('click',onBrowse);
 function place(){const sheet=$('home-sheet-tonight');if(sheet){card.dataset.promoted=String($('home-tonight')?.dataset.state==='green');if(card.parentElement!==sheet)sheet.append(card);return;}const bar=$('home-tonight'),promoted=bar?.dataset.state==='green';card.dataset.promoted=String(promoted);const anchor=promoted?($('home-meteor-feature')||bar):$('home-sky-slot');if(anchor.nextElementSibling!==card)anchor.after(card);}
 const forecast=$('home-tonight');if(forecast)new MutationObserver(place).observe(forecast,{attributes:true,attributeFilter:['data-state']});place();
 function refresh(force=false){
  place();if(force)signature='';if(home.hidden||document.hidden||!card.open)return;
  try{
   const snapshot=getSnapshot(),kit=getKit(),now=new Date(),key=JSON.stringify([site.latitude,site.longitude,site.height,site.clockTimezone,Math.floor(now.getTime()/60000),snapshot?.signature||null,kit]);if(key===signature)return;signature=key;
   const model=homeTargetModel(A,{site,now,snapshot});card.dataset.night=model.night;card.dataset.location=coordinateKey(site);
   const date=new Intl.DateTimeFormat('en-CA',{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(model.night+'T12:00Z'));$('home-target-place').textContent=`${site.label} · ${date} evening into morning · local times`;
   const ids=model.targets.map(item=>item.object.id).join('|');
   if(list.dataset.ids!==ids){list.replaceChildren(...model.targets.map(item=>{
    const button=document.createElement('button');button.type='button';button.className='home-target-card';button.dataset.object=item.object.id;
    const image=objectPhoto(item.object,{decorative:true,className:'home-target-thumb'});
    const text=document.createElement('span');text.className='home-target-copy';const title=document.createElement('strong');title.textContent=item.object.name;const clock=document.createElement('time');clock.className='home-target-time';const lens=document.createElement('small');lens.className='home-target-lens';text.append(title,clock,lens);button.append(image,text);button.addEventListener('click',()=>onTarget(item.object.id,{at:new Date(button.dataset.viewingTime)}));return button;
   }));list.dataset.ids=ids;}
   model.targets.forEach((item,i)=>{const button=list.children[i],clock=button.querySelector('time'),lens=button.querySelector('.home-target-lens'),plan=viewingPlan(item.object,kit,item.alt),choice=(plan.steps[1]||plan.steps[0])?.choice;
    button.dataset.viewingTime=item.date.toISOString();clock.dateTime=item.date.toISOString();clock.textContent='Best around '+shortClock(item.date,model.zone);lens.textContent=choice?`${choice.kind==='zoom'?'Zoom ':''}${choice.mm} mm${choice.barlow?' + '+choice.barlow.factor+'×':''} · ${Math.round(choice.power)}×`:item.object.type;lens.title=choice?describe(choice):plan.note;
    button.setAttribute('aria-label',`${item.object.name}, best around ${shortClock(item.date,model.zone)}. Open sky map and viewing guide.`);
   });
   const known=model.targets.filter(item=>item.outlook.known).length,poor=model.targets.some(item=>item.outlook.known&&!item.outlook.usable),age=model.weather?Math.max(0,Math.floor((now-model.weather.stamp)/60000)):null,saved=model.weather&&(model.weather.cached||model.weather.offline||age>=30);
   $('home-target-status').textContent=!model.targets.length?'No suitable dark-sky targets in this remaining night at this location. Browse all objects to plan another time.':!model.weather||!known?'Sky-based picks · weather unavailable for these times. Check the actual sky.':(saved?'Saved forecast · '+age+' min old. ':'')+(poor?'Weather caution · these targets remain available for planning.':known<model.targets.length?'Some target times have no forecast · actual visibility unconfirmed.':'Sky and forecast estimates · actual visibility unconfirmed.');
  }catch(error){signature='';list.replaceChildren();delete list.dataset.ids;$('home-target-status').textContent='Tonight’s targets unavailable: '+error.message+'. Browse the catalogue to plan ahead.';}
 }
 card.addEventListener('toggle',()=>refresh());new MutationObserver(()=>refresh()).observe(home,{attributes:true,attributeFilter:['hidden']});document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});window.addEventListener('pageshow',()=>refresh());setInterval(()=>refresh(),60000);refresh();
 return {refresh};
}





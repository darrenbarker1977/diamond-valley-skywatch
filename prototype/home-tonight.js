import {showNightRating} from './night-rating-view.js?v=weather-trust-1';
import {ratingText} from './night-rating.js?v=weather-trust-1';
import {renderHourlyRows} from './hourly-view.js?v=sky-open-1';
import {visibleWindChill,chillText,chillHelp} from './wind-chill.js?v=chill-1';
import {createForecastReader} from './forecast-reader.js?v=cloud-hours-1';
import {localParts} from './observing-time.js?v=abt-1';

// The opening panel consumes Forecast's own current-local-date analysis.
export function createHomeTonight({site,ensureForecast,onForecast}){
 const home=document.getElementById('home-view'),frame=document.getElementById('forecast-frame');
 const bar=document.createElement('section');bar.id='home-tonight';bar.className='home-tonight';bar.setAttribute('aria-label',"Today’s stargazing forecast");
 bar.innerHTML='<button type="button" id="home-tonight-open"><span class="today-art"><img id="home-tonight-art" alt="Illustrative forecast sky, not a live image" hidden></span><span class="tonight-heading"><span>TODAY · YOUR EVENING FORECAST</span><strong id="home-tonight-date">Today</strong><strong id="home-tonight-verdict">Getting tonight’s forecast…</strong></span><span class="tonight-body"><span id="home-tonight-conditions">Weather for your selected observing place</span><span class="today-meta"><span id="home-tonight-window"></span><span id="home-tonight-moon"></span></span></span><span class="today-temperatures"><span class="today-temperature-caption">HOURLY · TEMPERATURE °C / WIND km/h</span><span id="home-tonight-temperatures"></span></span><small id="home-tonight-source"></small><span class="tonight-arrow" aria-hidden="true">↗</span></button>';
 home.prepend(bar);const reader=createForecastReader();let readerOrigin=null;
 const hourly=document.createElement('section');hourly.id='home-weather-hours';hourly.hidden=true;hourly.setAttribute('aria-label','Tonight hour by hour');
 hourly.innerHTML='<h2 id="home-hourly-date">Tonight, hour by hour</h2><section id="home-night-rating"></section><table><caption>Cloud % · temperature & feels-like °C · wind km/h</caption><thead><tr><th scope="col">Time</th><th scope="col">Cloud</th><th scope="col">Temp</th><th scope="col">Wind</th><th scope="col">Feels</th></tr></thead><tbody id="home-hourly-rows"></tbody></table><p id="home-hourly-source"></p><p id="home-hourly-freshness"></p><button type="button" id="home-hourly-full">Full screen</button><button type="button" id="home-hourly-forecast">Five-night forecast ↗</button><button type="button" id="home-hourly-close">Close hourly</button>';
 bar.append(hourly);const toggle=bar.querySelector('#home-tonight-open');toggle.setAttribute('aria-controls',hourly.id);toggle.setAttribute('aria-expanded','false');
 function collapse(){hourly.hidden=true;toggle.setAttribute('aria-expanded','false');bar.querySelector('.tonight-arrow').textContent='⌄';}
 toggle.addEventListener('click',()=>{hourly.hidden=!hourly.hidden;toggle.setAttribute('aria-expanded',String(!hourly.hidden));bar.querySelector('.tonight-arrow').textContent=hourly.hidden?'⌄':'⌃';paint();});
 hourly.querySelector('#home-hourly-close').addEventListener('click',collapse);
 hourly.querySelector('#home-hourly-forecast').addEventListener('click',()=>{collapse();onForecast();});
 hourly.querySelector('#home-hourly-full').addEventListener('click',()=>{readerOrigin='home';const date=localParts(Date.now(),site.clockTimezone||'UTC').date;reader.open({...message,place:site.label,brief:message?.tonight||{date,verdict:'PENDING',hourly:[]}},{onFullForecast:onForecast});});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!hourly.hidden){collapse();toggle.focus();}});
 const $=id=>document.getElementById(id),set=(id,text)=>{if($(id).textContent!==text)$(id).textContent=text;};
 let message=null,key='',initialized=false;
 const siteKey=()=>site.latitude+':'+site.longitude;
 const number=n=>Math.round(n),range=(min,max,suffix)=>Number.isFinite(min)&&Number.isFinite(max)?(number(min)===number(max)?number(min):`${number(min)}–${number(max)}`)+suffix:null;
 function showDate(date){set('home-tonight-date',new Intl.DateTimeFormat('en-CA',{weekday:'long',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z')));}
 function hours(date,values=[]){
  const next=new Date(Date.parse(date+'T12:00:00Z')+86400000).toISOString().slice(0,10),cells=[];
  for(let hour=18;hour<=24;hour++){
   const time=(hour===24?next:date)+'T'+(hour===24?'00':String(hour))+':00',label=hour===24?'12 AM':`${hour-12} PM`,entry=Array.isArray(values)?values.find(row=>row?.time===time):null;
   const value=Number.isFinite(entry?.value)&&entry.value>=-150&&entry.value<=80?entry.value:null,cell=document.createElement('span'),when=document.createElement('time'),temp=document.createElement('strong'),wind=document.createElement('span');
   cell.className='today-hour';cell.dataset.time=time;cell.dataset.source=value===null?'Unavailable':entry.source||'Forecast';when.dateTime=time;when.textContent=label;temp.textContent=value===null?'—':String(number(value)).replace('-','−')+'°';cell.title=value===null?'Hourly temperature unavailable':cell.dataset.source+' hourly forecast · °C';const speed=Number.isFinite(entry?.windSpeed)&&entry.windSpeed>=0&&entry.windSpeed<=500?entry.windSpeed:null;wind.className='today-hour-wind';wind.textContent=speed===null?'Wind —':number(speed)+' km/h';wind.dataset.source=speed===null?'Unavailable':entry.windSource||'Forecast';wind.title=speed===null?'Hourly wind speed unavailable':wind.dataset.source+' forecast wind speed';cell.append(when,temp,wind);const feels=visibleWindChill(value,speed);if(feels!==null){const comfort=document.createElement('span');comfort.className='today-hour-feels';comfort.textContent=chillText(feels);comfort.title=chillHelp;cell.append(comfort);}cells.push(cell);
  }
  $('home-tonight-temperatures').replaceChildren(...cells);
 }
 function paint(){
  const brief=message?.tonight,now=Date.now(),stamp=message?.stamp,age=Number.isFinite(stamp)?Math.max(0,Math.floor((now-stamp)/60000)):null;
  let valid=false;try{valid=!!brief&&brief.date===localParts(now,brief.zone).date&&['GREEN LIGHT','MAYBE','SKIP','PENDING'].includes(brief.verdict)&&age!==null&&stamp<=now+300000&&now-stamp<7*86400000;}catch{}
  const date=valid?brief.date:localParts(now,site.clockTimezone||'UTC').date;showDate(date);hours(date,valid?brief.hourly:[]);
  $('home-hourly-date').textContent=$('home-tonight-date').textContent;$('home-hourly-source').textContent=renderHourlyRows($('home-hourly-rows'),valid?brief:{date,hourly:[]});
  showNightRating($('home-night-rating'),valid?brief.rating:null);
  const image=$('home-tonight-art');image.hidden=!valid||typeof brief.art!=='string'||!brief.art.startsWith('data:image/');if(!image.hidden&&image.getAttribute('src')!==brief.art)image.src=brief.art;
  if(!valid){
   delete bar.dataset.date;set('home-tonight-moon','');
   const waiting=!message||message.status==='loading';bar.dataset.state=waiting?'loading':'unavailable';
   set('home-tonight-verdict',waiting?'Getting tonight’s forecast…':'Tonight’s weather unavailable');
   set('home-tonight-conditions',site.label+' · '+(waiting?'Checking the shared forecast':'No verified conditions for this local evening'));
   set('home-tonight-window','Tap to open Forecast'+(waiting?'':' and retry'));set('home-tonight-source','');set('home-hourly-freshness','No verified weather for this place and evening.');return;
  }
  bar.dataset.date=brief.date;
  const saved=message.offline||message.cached||!!message.error||age>=30;
  bar.dataset.state=saved?'saved':brief.verdict==='GREEN LIGHT'?'green':brief.verdict==='SKIP'?'skip':brief.verdict==='MAYBE'?'maybe':'unavailable';
  set('home-tonight-verdict',(saved?'Saved outlook · ':'')+ratingText(brief.rating)+' · '+({'GREEN LIGHT':'Green light · promising window',MAYBE:'Maybe · check for clear breaks',SKIP:'Skip · poor telescope weather',PENDING:'Conditions not verified'}[brief.verdict]));
  const cloud=Number.isFinite(brief.cloudAverage)?number(brief.cloudAverage)+'%':range(brief.cloudMin,brief.cloudMax,'%'),temp=range(brief.tempMin,brief.tempMax,'°C'),wind=Number.isFinite(brief.windMax)?`${number(brief.windMax)} km/h`:null;
  set('home-tonight-conditions',[brief.source==='Environment Canada'&&brief.condition?'EC: '+brief.condition.split('. ')[0]:cloud?'Model cloud '+cloud:null,temp,wind?'Wind up to '+wind:null].filter(Boolean).join(' · ')||brief.condition||'Hourly details unavailable');
  set('home-tonight-window',brief.window+' · '+site.label);set('home-tonight-moon',Number.isFinite(brief.moonIllum)?'☾ Moon '+number(brief.moonIllum)+'%':'');
  const source=!brief.detailsSource||brief.source===brief.detailsSource?brief.source:`${brief.source} outlook · ${brief.detailsSource} hourly details`;
  set('home-tonight-source',`${saved?'Saved forecast; may be stale · ':''}${source} · ${age} min old · Tap for hourly details`);set('home-hourly-freshness',$('home-tonight-source').textContent);
 }
 function refresh(){
  if(key!==siteKey()){if(key){reader.reset();collapse();}key=siteKey();message=null;initialized=false;}
  paint();if(home.hidden||document.hidden)return;
  if(!initialized){initialized=true;ensureForecast();}else frame.contentWindow?.postMessage({type:'dvsky-weather-request'},location.origin);
 }
 window.addEventListener('message',event=>{
  const m=event.data;if(event.origin!==location.origin||event.source!==frame.contentWindow||!['dvsky-weather-snapshot','dvsky-open-day-forecast','dvsky-update-day-forecast'].includes(m?.type)||!Number.isFinite(m.latitude)||!Number.isFinite(m.longitude)||Math.abs(m.latitude-site.latitude)>.00001||Math.abs(m.longitude-site.longitude)>.00001)return;
  if(m.type==='dvsky-open-day-forecast'){readerOrigin='forecast';reader.open(m,{fullLabel:'See full forecast details',onFullForecast:()=>frame.contentWindow?.postMessage({type:'dvsky-forecast-reader-full'},location.origin),onClose:()=>frame.contentWindow?.postMessage({type:'dvsky-forecast-reader-closed'},location.origin)});return;}
  if(m.type==='dvsky-update-day-forecast'){if(readerOrigin==='forecast'&&reader.isOpen&&reader.date===m.brief?.date)reader.update(m);return;}
  message=m;paint();if(readerOrigin==='home'&&reader.isOpen&&reader.date===m.tonight?.date)reader.update({...m,place:site.label,brief:m.tonight});
 });
 new MutationObserver(()=>{if(home.hidden)collapse();refresh();}).observe(home,{attributes:true,attributeFilter:['hidden']});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});window.addEventListener('pageshow',refresh);
 setInterval(refresh,60000);refresh();
 return {locationChanged:refresh};
}





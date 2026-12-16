import {createStandaloneBack} from './standalone-back.js?v=back-2';
import {showNightRating} from './night-rating-view.js?v=weather-trust-1';
import {renderHourlyRows} from './hourly-view.js?v=sky-open-1';
import {visibleWindChill,chillText,chillHelp} from './wind-chill.js?v=chill-1';
export function createForecastReader(){
 const existing=document.getElementById('forecast-reader');if(existing)return existing.reader;
 const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./forecast-reader.css?v=weather-trust-1',import.meta.url).href;document.head.append(link);const ratingCSS=document.createElement('link');ratingCSS.rel='stylesheet';ratingCSS.href=new URL('./night-rating.css?v=weather-trust-1',import.meta.url).href;document.head.append(ratingCSS);
 const dialog=document.createElement('dialog');dialog.id='forecast-reader';dialog.className='forecast-reader';dialog.setAttribute('aria-labelledby','forecast-reader-date');
 dialog.innerHTML=`<header class="reader-topline"><span><span class="reader-brand-star" aria-hidden="true">✧</span> BARKER AFTER DARK <small>THE EVENING EDITION</small></span><button type="button" id="forecast-reader-close" aria-label="Close reading view">×</button></header>
 <section class="forecast-reader-hero"><img id="forecast-reader-art" alt="" hidden><div class="reader-hero-shade"></div><div class="reader-hero-copy"><p class="reader-eyebrow">YOUR SKY. YOUR EVENING.</p><h1 id="forecast-reader-date"></h1><p id="forecast-reader-place"></p><p id="forecast-reader-verdict"></p><p id="forecast-reader-window"></p></div><small id="forecast-reader-art-note" hidden>Illustrative sky · not a live image</small></section>
 <div class="forecast-reader-body"><section id="forecast-reader-rating"></section><div class="reader-stats"><div><span class="reader-stat-symbol" aria-hidden="true">☁</span><span>Model cloud</span><strong id="forecast-reader-cloud">—</strong></div><div><span class="reader-stat-symbol" aria-hidden="true">☾</span><span>Moon lit</span><strong id="forecast-reader-moon">—</strong></div><div><span class="reader-stat-symbol" aria-hidden="true">≋</span><span>Wind up to</span><strong id="forecast-reader-wind">—</strong></div></div><p id="forecast-reader-summary"></p><div class="reader-hours-heading"><div><p class="reader-eyebrow">6 PM THROUGH MIDNIGHT</p><h2>Your evening, hour by hour.</h2></div><span class="reader-hours-mark" aria-hidden="true">✦</span></div><div class="forecast-reader-table"><table><caption>Forecast cloud cover in % · temperature &amp; feels-like in °C · wind in km/h</caption><thead><tr><th scope="col">Time</th><th scope="col">Cloud</th><th scope="col">Temp</th><th scope="col">Wind</th><th scope="col">Feels</th></tr></thead><tbody id="forecast-reader-hours"></tbody></table></div><p id="forecast-reader-cloud-source"></p><details class="reader-notes"><summary>About these readings</summary><p class="forecast-reader-explanation"></p><p>— means a value is unavailable, or wind chill is not meaningfully colder. Cloud cover is the forecast percentage of sky covered: 0% is clear and 100% is overcast. Missing hourly cloud values stay unavailable. These are forecasts for your selected place, not measurements at your telescope.</p></details><p id="forecast-reader-source"></p><button type="button" id="forecast-reader-full">Open full Forecast</button><p class="reader-footer">BARKER AFTER DARK <span aria-hidden="true">✧</span> A little closer to the universe.</p></div>`;
 document.body.append(dialog);dialog.querySelector('.forecast-reader-explanation').textContent=chillHelp;
 const $=id=>dialog.querySelector('#'+id),set=(id,text)=>$(id).textContent=text;
 let current=null,options={},focus=null,position=[0,0],restore=true;
 const degrees=n=>Number.isFinite(n)?String(Math.round(n)).replace('-','−')+'°':'—';
 function render(){
  if(!current)return;const b=current.brief||current.tonight||{},date=b.date;
  set('forecast-reader-date',/^\d{4}-\d{2}-\d{2}$/.test(date||'')?new Intl.DateTimeFormat('en-CA',{weekday:'long',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00Z')):'Forecast unavailable');set('forecast-reader-place',current.place||'Selected observing place');
  const age=Number.isFinite(current.stamp)?Math.max(0,Math.floor((Date.now()-current.stamp)/60000)):null,saved=current.offline||current.cached||current.error||age===null||age>=30;
  const verdict={'GREEN LIGHT':'Green light · promising observing window',MAYBE:'Maybe · check conditions',SKIP:'Skip · poor telescope weather',PENDING:'Conditions not verified'}[b.verdict]||'Conditions not verified';dialog.dataset.state=saved?'saved':b.verdict||'PENDING';set('forecast-reader-verdict',(saved&&age!==null?'Saved outlook · ':'')+verdict);
  const art=$('forecast-reader-art'),hasArt=typeof b.art==='string'&&/^data:image\/(webp|png|jpeg);base64,/.test(b.art);art.hidden=!hasArt;$('forecast-reader-art-note').hidden=!hasArt;if(hasArt&&art.getAttribute('src')!==b.art)art.src=b.art;
  showNightRating($('forecast-reader-rating'),b.rating);
  set('forecast-reader-cloud',Number.isFinite(b.cloudAverage)?Math.round(b.cloudAverage)+'%':'—');set('forecast-reader-moon',Number.isFinite(b.moonIllum)?Math.round(b.moonIllum)+'%':'—');set('forecast-reader-wind',Number.isFinite(b.windMax)?Math.round(b.windMax)+' km/h':'—');
  set('forecast-reader-summary',Number.isFinite(b.cloudAverage)?'':b.condition||'Hourly conditions are shown where available.');$('forecast-reader-summary').hidden=!$('forecast-reader-summary').textContent;set('forecast-reader-window',b.window||'No verified evening window');
  set('forecast-reader-cloud-source',renderHourlyRows($('forecast-reader-hours'),b));
  const issued=Date.parse(b.officialIssuedAt),issuedAge=Number.isFinite(issued)?Math.max(0,Math.floor((Date.now()-issued)/60000)):null;
  set('forecast-reader-source',[saved&&age!==null?'Saved forecast; may be stale':'',b.source||'No verified weather source',issuedAge===null?'':'Official issued '+issuedAge+' min ago',age===null?'':age+' min old'].filter(Boolean).join(' · '));set('forecast-reader-full',options.fullLabel||'Open full Forecast');
 }
 function close({restoreFocus=true}={}){restore=restoreFocus;if(dialog.open)dialog.close();}
 dialog.querySelector('#forecast-reader-close').addEventListener('click',()=>close());dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 dialog.addEventListener('close',()=>{document.body.classList.remove('forecast-reading');if(restore){window.scrollTo(...position);if(focus?.isConnected)focus.focus({preventScroll:true});options.onClose?.();}restore=true;});
 $('forecast-reader-full').addEventListener('click',()=>{const action=options.onFullForecast;close({restoreFocus:false});action?.();});
 new MutationObserver(()=>{document.body.classList.toggle('forecast-reading',dialog.open);if(dialog.open)render();}).observe(dialog,{attributes:true,attributeFilter:['open']});
 setInterval(()=>{if(dialog.open)render();},60000);
 const api={open(data,nextOptions={}){current=data;options=nextOptions;render();if(!dialog.open){focus=document.activeElement;position=[window.scrollX,window.scrollY];restore=true;dialog.showModal();}dialog.scrollTop=0;},update(data){current=data;if(dialog.open)render();},close,reset(){close();current=null;},get isOpen(){return dialog.open;},get date(){return (current?.brief||current?.tonight)?.date;}};dialog.reader=api;if(window.parent===window&&document.getElementById('days'))createStandaloneBack(dialog);return api;
}






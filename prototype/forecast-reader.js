import {visibleWindChill,chillText,chillHelp} from './wind-chill.js?v=chill-1';
export function createForecastReader(){
 const existing=document.getElementById('forecast-reader');if(existing)return existing.reader;
 const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./forecast-reader.css?v=reader-1',import.meta.url).href;document.head.append(link);
 const dialog=document.createElement('dialog');dialog.id='forecast-reader';dialog.className='forecast-reader';dialog.setAttribute('aria-labelledby','forecast-reader-date');
 dialog.innerHTML='<header><div><small>EVENING FORECAST · READING VIEW</small><h1 id="forecast-reader-date"></h1><p id="forecast-reader-place"></p></div><button type="button" id="forecast-reader-close" aria-label="Close reading view">×</button></header><div class="forecast-reader-body"><p id="forecast-reader-verdict"></p><p id="forecast-reader-summary"></p><p id="forecast-reader-window"></p><div class="forecast-reader-table"><table><caption>6 p.m. through midnight · temperatures in °C · wind in km/h</caption><thead><tr><th scope="col">Time</th><th scope="col">Temp</th><th scope="col">Wind</th><th scope="col">Feels</th></tr></thead><tbody id="forecast-reader-hours"></tbody></table></div><p class="forecast-reader-explanation"></p><p id="forecast-reader-source"></p><button type="button" id="forecast-reader-full">Open full Forecast</button></div>';
 document.body.append(dialog);dialog.querySelector('.forecast-reader-explanation').textContent=chillHelp;
 const $=id=>dialog.querySelector('#'+id),set=(id,text)=>$(id).textContent=text;
 let current=null,options={},focus=null,position=[0,0],restore=true;
 const degrees=n=>Number.isFinite(n)?String(Math.round(n)).replace('-','−')+'°':'—';
 function render(){
  if(!current)return;const b=current.brief||current.tonight||{},date=b.date;
  set('forecast-reader-date',/^\d{4}-\d{2}-\d{2}$/.test(date||'')?new Intl.DateTimeFormat('en-CA',{weekday:'long',month:'long',day:'numeric',timeZone:'UTC'}).format(new Date(date+'T12:00Z')):'Forecast unavailable');set('forecast-reader-place',current.place||'Selected observing place');
  const age=Number.isFinite(current.stamp)?Math.max(0,Math.floor((Date.now()-current.stamp)/60000)):null,saved=current.offline||current.cached||current.error||age===null||age>=30;
  const verdict={'GREEN LIGHT':'Green light · promising observing window',MAYBE:'Maybe · check conditions',SKIP:'Skip · poor telescope weather',PENDING:'Conditions not verified'}[b.verdict]||'Conditions not verified';dialog.dataset.state=saved?'saved':b.verdict||'PENDING';set('forecast-reader-verdict',(saved&&age!==null?'Saved outlook · ':'')+verdict);
  const cloud=Number.isFinite(b.cloudAverage)?'Cloud '+Math.round(b.cloudAverage)+'%':b.condition||'',moon=Number.isFinite(b.moonIllum)?'Moon '+Math.round(b.moonIllum)+'%':'';set('forecast-reader-summary',[cloud,moon].filter(Boolean).join(' · '));set('forecast-reader-window',b.window||'No verified evening window');
  const body=$('forecast-reader-hours');body.replaceChildren();
  const next=/^\d{4}-\d{2}-\d{2}$/.test(date||'')?new Date(Date.parse(date+'T12:00Z')+86400000).toISOString().slice(0,10):null;
  for(let h=18;h<=24;h++){
   const time=next?(h===24?next:date)+'T'+(h===24?'00':h)+':00':'',entry=Array.isArray(b.hourly)?b.hourly.find(x=>x?.time===time):null,t=Number.isFinite(entry?.value)?entry.value:null,v=Number.isFinite(entry?.windSpeed)?entry.windSpeed:null,feels=visibleWindChill(t,v),row=document.createElement('tr');row.dataset.time=time;
   const label=h===24?'12 AM':h-12+' PM';for(const [i,value] of [label,degrees(t),v===null?'—':Math.round(v),feels===null?'—':degrees(feels)].entries()){const cell=document.createElement(i===0?'th':'td');if(i===0)cell.scope='row';cell.textContent=value;if(i===1)cell.title=entry?.source||'Temperature unavailable';if(i===2)cell.title=entry?.windSource||'Wind unavailable';if(i===3)cell.title=chillHelp;row.append(cell);}body.append(row);
  }
  set('forecast-reader-source',[saved&&age!==null?'Saved forecast; may be stale':'',b.source||'No verified weather source',age===null?'':age+' min old'].filter(Boolean).join(' · '));set('forecast-reader-full',options.fullLabel||'Open full Forecast');
 }
 function close({restoreFocus=true}={}){restore=restoreFocus;if(dialog.open)dialog.close();}
 dialog.querySelector('#forecast-reader-close').addEventListener('click',()=>close());dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 dialog.addEventListener('close',()=>{document.body.classList.remove('forecast-reading');if(restore){window.scrollTo(...position);if(focus?.isConnected)focus.focus({preventScroll:true});options.onClose?.();}restore=true;});
 $('forecast-reader-full').addEventListener('click',()=>{const action=options.onFullForecast;close({restoreFocus:false});action?.();});
 new MutationObserver(()=>{document.body.classList.toggle('forecast-reading',dialog.open);if(dialog.open)render();}).observe(dialog,{attributes:true,attributeFilter:['open']});
 setInterval(()=>{if(dialog.open)render();},60000);
 const api={open(data,nextOptions={}){current=data;options=nextOptions;render();if(!dialog.open){focus=document.activeElement;position=[window.scrollX,window.scrollY];restore=true;dialog.showModal();}dialog.scrollTop=0;},update(data){current=data;if(dialog.open)render();},close,reset(){close();current=null;},get isOpen(){return dialog.open;},get date(){return (current?.brief||current?.tonight)?.date;}};dialog.reader=api;return api;
}



import {matches} from './positions.js?v=catalogue-1';
import {positionFor} from './sky-position.js?v=catalogue-1';
import {objectPhoto} from './object-cards.js?v=photos-1';
import {searchShowers} from './meteor-showers.js?v=meteor-map-1';
// Reuse the established tools and handlers: this is an arrangement, not a second app.
export function createHomeObservatory({navigation,site,A,catalogue,sky,onMeteor}){
 const $=id=>document.getElementById(id),home=$('home-view'),card=$('home-atlas-card');
 const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./home-observatory.css?v=sky-open-1',import.meta.url);document.head.append(css);
 const sheet=document.createElement('dialog');sheet.id='home-sky-sheet';sheet.className='observatory-sheet';sheet.setAttribute('aria-labelledby','home-sheet-title');
 sheet.innerHTML='<header><div><small>BARKER AFTER DARK</small><h2 id="home-sheet-title">Your observatory</h2></div><button type="button" id="home-sheet-close" aria-label="Close sky tools">×</button></header><nav aria-label="Sky tools"><button type="button" data-sky-tab="tonight">Tonight</button><button type="button" data-sky-tab="layers">Layers</button><button type="button" data-sky-tab="tools">Tools</button><button type="button" data-sky-tab="location">Location</button></nav><section id="home-sheet-search" aria-label="Search this sky" hidden><label for="home-map-search">Find an object on this map</label><input id="home-map-search" type="search" placeholder="Saturn, North Star, M31, Geminids…" autocomplete="off"><p id="home-map-search-status" role="status"></p><div id="home-map-search-results"></div></section><section id="home-sheet-tonight" aria-label="Tonight’s highlights"></section><section id="home-sheet-layers" aria-label="Map layers and legend" hidden></section><section id="home-sheet-tools" aria-label="Observing tools" hidden></section><section id="home-sheet-location" aria-label="Observing location" hidden></section>';
 document.body.append(sheet);let focus=null,returnFocus=true;
 const move=(selector,tab)=>{for(const el of home.querySelectorAll(selector))$('home-sheet-'+tab).append(el);};
 move('#home-meteor-feature,#home-targets','tonight');
 move('#home-atlas-status','layers');
 for(const selector of ['.home-atlas-options','.home-atlas-follow-guide','.atlas-layers','.atlas-follow-panel','.atlas-navigation'])move(selector,'layers');
 for(const selector of ['.experience-picker','.home-tool-dock','#home-ready-slot','.field-home-link','#app-backup','#home-preferences','#active-site-caption'])move(selector,'tools');
 move('.home-sky-location,#home-location-panel','location');
 $('home-location-panel').open=true;
 const stage=card.querySelector('.atlas-stage'),toolbar=document.createElement('nav');toolbar.className='home-sky-toolbar';toolbar.setAttribute('aria-label','Live sky navigation');
 toolbar.innerHTML='<button type="button" id="home-sky-search">⌕ Search</button><button type="button" data-home-sheet="tonight">✦ Tonight</button><button type="button" data-home-sheet="layers">☷ Layers</button><button type="button" data-home-sheet="tools">⌖ Setup & tools</button>';
 stage.append(toolbar);
 const place=document.createElement('button');place.type='button';place.id='home-sky-place';place.dataset.homeSheet='location';place.title='Change observing place or precise-location preference';stage.append(place);
 const follow=$('home-atlas-follow');follow.classList.add('home-tilt-button');stage.append(follow);
 const clock=$('home-clock');clock.classList.add('home-sky-clock');stage.append(clock);
 function tab(name){if(!['search','tonight','layers','tools','location'].includes(name))name='tonight';sheet.dataset.tab=name;for(const el of sheet.querySelectorAll('[data-sky-tab]')){const active=el.dataset.skyTab===name;el.setAttribute('aria-pressed',String(active));}for(const section of sheet.querySelectorAll(':scope>section'))section.hidden=section.id!=='home-sheet-'+name;}
 sheet.selectTab=tab;
 function close({restoreFocus=true}={}){returnFocus=restoreFocus;if(sheet.open)sheet.close();}
 function open(name='tonight'){tab(name);if(!sheet.open){focus=document.activeElement;sheet.showModal();}navigation.checkpoint();}
 sheet.querySelector('#home-sheet-close').addEventListener('click',close);sheet.addEventListener('cancel',e=>{e.preventDefault();close();});sheet.addEventListener('close',()=>{if(returnFocus&&focus?.isConnected)focus.focus({preventScroll:true});returnFocus=true;});
 document.addEventListener('click',e=>{const trigger=e.target.closest('[data-home-sheet]');if(trigger)open(trigger.dataset.homeSheet);const t=e.target.closest('[data-sky-tab]');if(t){tab(t.dataset.skyTab);navigation.sheetChanged();}},false);
 sheet.addEventListener('click',e=>{if(e.target.closest('[data-open-section],[data-app-view],#home-target-browse,.home-target-select,.meteor-map-button'))close();},true);
 let searchType='all',onlyVisible=false,resultLimit=40;const browse=document.createElement('div');browse.className='sky-search-filters';browse.innerHTML='<label>Browse objects<select id="home-search-type"><option value="all">All objects</option><option value="planet">Planets &amp; Moon</option><option value="star">Stars &amp; doubles</option><option value="cluster">Star clusters</option><option value="nebula">Nebulae</option><option value="galaxy">Galaxies</option><option value="meteor">Meteor showers</option></select></label><label><input type="checkbox" id="home-search-visible">Above the horizon</label>';$('home-map-search').after(browse);$('home-search-type').addEventListener('change',()=>{searchType=$('home-search-type').value;resultLimit=40;search();});$('home-search-visible').addEventListener('change',()=>{onlyVisible=$('home-search-visible').checked;resultLimit=40;search();});
 function search(){const q=$('home-map-search').value.trim(),results=$('home-map-search-results');results.replaceChildren(); const now=new Date(sky.context?.instant||Date.now()),list=searchType==='meteor'?[]:catalogue.filter(o=>matches(o,q)&&({all:true,planet:!!o.body,star:/star/i.test(o.type),cluster:/cluster/i.test(o.type),nebula:/nebula/i.test(o.type),galaxy:/galaxy/i.test(o.type)})[searchType]).filter(o=>!onlyVisible||positionFor(A,o,now,site).alt>0),showers=q||searchType==='meteor'?searchShowers(q):[],direction=p=>p.alt<=0?'Below your horizon now':['N','NE','E','SE','S','SW','W','NW'][Math.round(p.az/45)%8]+' · '+Math.round(p.alt)+'° up';
 $('home-map-search-status').textContent=(list.length+showers.length)+' matches · positions for this map time at '+site.label+'. Searching changes the map view; Resume phone tilt returns to your direction.';
 for(const o of list.slice(0,resultLimit)){const button=document.createElement('button');button.type='button';button.dataset.object=o.id;button.className='home-map-result';const copy=document.createElement('span'),title=document.createElement('strong'),info=document.createElement('small');title.textContent=o.name;let p;try{p=positionFor(A,o,now,site);}catch{}info.textContent=o.type+' · '+(p?direction(p):'Position unavailable');copy.append(title,info);button.append(objectPhoto(o,{decorative:true}),copy);button.addEventListener('click',()=>{close();sky.select(o.id);});results.append(button);}
 for(const shower of showers){const button=document.createElement('button');button.type='button';button.className='home-map-result';button.textContent=shower.name+' · meteor radiant';button.dataset.event=shower.id;button.addEventListener('click',()=>{close();onMeteor(shower.id);});results.append(button);}
 if(list.length>resultLimit){const more=document.createElement('button');more.type='button';more.textContent='Show 40 more objects';more.addEventListener('click',()=>{resultLimit+=40;search();});results.append(more);}}
 $('home-map-search').addEventListener('input',()=>{resultLimit=40;search();});
 $('home-sky-search').addEventListener('click',()=>{open('search');search();$('home-map-search').focus();});
 $('home-choose-place').addEventListener('click',()=>{$('home-location-panel').open=true;document.querySelector('.dv-location-search').open=true;$('place-query').focus();});
 const update=()=>{place.textContent='⌖ '+site.label+' · '+(site.source==='geolocation'?'GPS':site.source==='default'?'default place':'chosen place');place.setAttribute('aria-label','Observing location: '+site.label+'. Change place');};
 new MutationObserver(update).observe($('home-active-location'),{childList:true,subtree:true});update();
 new MutationObserver(()=>{document.body.classList.toggle('dv-home-sky-mode',!home.hidden);if(home.hidden)close();}).observe(home,{attributes:true,attributeFilter:['hidden']});document.body.classList.toggle('dv-home-sky-mode',!home.hidden);
 window.addEventListener('dvsky-location-changed',()=>{if(sheet.open&&sheet.dataset.tab==='location')close();});
 // The sky begins below the actual forecast height, including larger text and zoom.
 const forecastBar=$('home-tonight-open');
 if(forecastBar)new ResizeObserver(()=>{const height=Math.ceil(forecastBar.getBoundingClientRect().height);if(height>0)home.style.setProperty('--home-forecast-height',height+'px');}).observe(forecastBar);
 return {open,close};
}

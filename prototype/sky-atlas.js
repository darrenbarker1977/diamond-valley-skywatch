import {createAtlasLayers} from './atlas-layers.js?v=sky-open-1';
import {sensorViewBasis,horizonPolygon,horizonLine} from './view-geometry.js?v=sky-open-1';
import {positionFor} from './sky-position.js?v=catalogue-1';
import {projectView,projectDome,moveCamera,wrap,starColour} from './atlas-math.js';
import {meteorRadiants} from './meteor-showers.js?v=meteor-map-1';
export function createSkyAtlas({A,site,catalogue,onSelect,onEventSelect=()=>{},prefix='',phonePreview=false,onPreviewToggle=()=>{}}){
 const $=id=>document.getElementById(prefix+id),canvas=$('sky-canvas'),ctx=canvas.getContext('2d');
 let camera={az:180,alt:28,fov:85},mode='horizon',lines=true,labels=true,following=false,followStopped=false,pose=null,isPlanned=false;
 let stars=[],constellations=[],dataLoaded=false,dataFailed=false,faintStars=[],milkyWay=[],milkyPositions=[],faintPositions=[],deepLoaded=false,hopIds=[];
 let starPositions=[],linePositions=[],labelPositions=[],positions=new Map(),selected='Moon',date=null,lastEpoch=0,hits=[],width=0,height=0,frame=0,failed=false;
 let previewSignature='',previewEnabled=false,previewEverReady=false,previewState={ready:false,message:'Phone preview is waiting for real sensor readings.'};
 let meteors=[],eventFocus='',targetFocused=false,layers={grid:'off',milky:true,magnitude:6.5},boundaryData=null,boundaryPending=false,gridPositions=[],eclipticPositions=[],boundaryPositions=[],pathPositions=[];
 let layerPanel;
 const eventHint=document.createElement('p');eventHint.id=prefix+'atlas-event-hint';eventHint.className='atlas-event-hint';eventHint.hidden=true;$('atlas-card').querySelector('.atlas-stage').after(eventHint);
 const pointers=new Map();let drag=null,pinch=0,moved=false;
 const request=()=>{if(!frame)frame=requestAnimationFrame(()=>{frame=0;draw();});};
 import('./atlas-data.js?v=atlas-1').then(data=>{stars=data.stars;constellations=data.constellations;dataLoaded=true;if(date&&A)prepare(date);request();}).catch(()=>{dataFailed=true;failed=true;canvas.removeAttribute('data-ready');request();});
 import('./deep-sky-data.js').then(data=>{faintStars=data.faintStars;milkyWay=data.milkyWay;deepLoaded=true;if(date&&A)prepare(date);request();}).catch(()=>{});
 function loadBoundaries(){if(boundaryData||boundaryPending||!layers.boundaries)return;boundaryPending=true;fetch(new URL('./vendor/constellation-boundaries.json',import.meta.url)).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then(data=>{if(!Array.isArray(data.features)||!data.features.length)throw Error('Invalid boundary data');boundaryData=data.features.flatMap(f=>f.geometry.coordinates);if(date)prepare(date);layerPanel.status('');request();}).catch(()=>layerPanel.status('Constellation boundaries unavailable. Other layers remain available; retry by toggling boundaries.')).finally(()=>boundaryPending=false);}
 layerPanel=createAtlasLayers($('atlas-card'),prefix,next=>{layers=next;loadBoundaries();if(date&&dataLoaded)prepare(date);request();});
 const compass=az=>['N','NE','E','SE','S','SW','W','NW'][Math.round(wrap(az)/45)%8];
 function project(p){return mode==='dome'?projectDome(p,width,height):projectView(p,camera,width,height);}
 function visible(p,margin=8){return p&&p.x>=-margin&&p.x<=width+margin&&p.y>=-margin&&p.y<=height+margin;}
 function prepare(now){
  // Precession is calculated once per epoch. The same geometric horizon as Navigator is used.
  const rotation=A.Rotation_EQJ_EQD(now),observer=new A.Observer(site.latitude,site.longitude,site.height||0);
  const locate=(ra,dec)=>{
   const a=ra*Math.PI/180,d=dec*Math.PI/180,v=new A.Vector(Math.cos(d)*Math.cos(a),Math.cos(d)*Math.sin(a),Math.sin(d),now);
   const eq=A.EquatorFromVector(A.RotateVector(rotation,v)),h=A.Horizon(now,observer,eq.ra,eq.dec);
   return {alt:h.altitude,az:wrap(h.azimuth)};
  };
  gridPositions=[];eclipticPositions=[];boundaryPositions=[];pathPositions=[];
  if(layers.grid==='horizon'){for(let alt=0;alt<=75;alt+=15)gridPositions.push(Array.from({length:73},(_,i)=>({alt,az:i*5})));for(let az=0;az<360;az+=30)gridPositions.push(Array.from({length:19},(_,i)=>({alt:i*5,az})));}
  if(layers.grid==='equatorial'){for(let dec=-75;dec<=75;dec+=15)gridPositions.push(Array.from({length:73},(_,i)=>locate(i*5,dec)));for(let ra=0;ra<360;ra+=30)gridPositions.push(Array.from({length:37},(_,i)=>locate(ra,-90+i*5)));}
  if(layers.ecliptic){const rot=A.Rotation_ECT_EQD(now);eclipticPositions=Array.from({length:181},(_,i)=>{const t=i*2*Math.PI/180,eq=A.EquatorFromVector(A.RotateVector(rot,new A.Vector(Math.cos(t),Math.sin(t),0,now))),h=A.Horizon(now,observer,eq.ra,eq.dec);return {alt:h.altitude,az:wrap(h.azimuth)};});}
  if(layers.boundaries&&boundaryData)boundaryPositions=boundaryData.map(ring=>ring.map(p=>locate(p[0],p[1])));
  if(layers.path){const object=catalogue.find(o=>o.id===selected);if(object)for(let i=0;i<=24;i++){const at=new Date(now.getTime()+i*30*60000);try{pathPositions.push({...positionFor(A,object,at,site),at});}catch{}}}
  starPositions=stars.map(s=>({...locate(s[0],s[1]),mag:s[2],colour:starColour(s[3])}));
  faintPositions=camera.fov<55&&mode!=='dome'?faintStars.map(s=>({...locate(s[0],s[1]),mag:s[2],colour:starColour(s[3])})):[];
  milkyPositions=milkyWay.map(ring=>ring.map(p=>locate(p[0],p[1])));
  linePositions=constellations.flatMap(c=>c.lines.map(line=>line.map(p=>locate(p[0],p[1]))));
  labelPositions=constellations.filter(c=>c.center).map(c=>({...locate(c.center[0],c.center[1]),name:c.name}));
  try{meteors=meteorRadiants(A,site,now,{includeId:eventFocus});}catch{meteors=[];}
  lastEpoch=now.getTime();
 }
 function text(label,x,y,colour='#aec3d9',size=11){ctx.font=`${size}px system-ui,sans-serif`;ctx.textAlign='center';ctx.fillStyle=colour;ctx.fillText(label,x,y);}
 function draw(){
  const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
  width=rect.width;height=rect.height;const ratio=Math.min(2,globalThis.devicePixelRatio||1);
  if(canvas.width!==Math.round(width*ratio)||canvas.height!==Math.round(height*ratio)){canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);}
  ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);hits=[];
  const night=document.body.classList.contains('dv-nav-night'),sun=positions.get('Sun'),daylight=sun?.alt>0;
  const gradient=ctx.createLinearGradient(0,0,0,height);gradient.addColorStop(0,night?'#090101':daylight?'#17334e':'#040914');gradient.addColorStop(1,night?'#200606':daylight?'#4a718d':'#132b42');ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
  if(!date||failed||!dataLoaded){eventHint.hidden=true;delete canvas.dataset.meteorPositions;delete canvas.dataset.meteorIds;text(failed?'Sky map unavailable — no positions substituted.':'Loading the sky…',width/2,height/2,night?'#c45e54':'#b4cce0',12);$('atlas-status').textContent=failed?'Map unavailable. Object search and Forecast remain available.':'Loading real star positions…';return;}
  const skyArea=mode==='horizon'?horizonPolygon(camera,width,height):null;
  function polygon(points){if(!points?.length)return false;ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);for(const p of points.slice(1))ctx.lineTo(p.x,p.y);ctx.closePath();return true;}
  if(mode==='horizon'){
   const ground=horizonPolygon(camera,width,height,{sky:false}),line=horizonLine(camera,width,height);ctx.fillStyle=night?'#110303':'#071313';if(polygon(ground))ctx.fill();
   if(line.length===2){ctx.strokeStyle=night?'#68302a':'#4d7973';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(line[0].x,line[0].y);ctx.lineTo(line[1].x,line[1].y);ctx.stroke();}
   for(let az=0;az<360;az+=15){const p=project({alt:0,az}),q=project({alt:-2,az});if(!visible(p)||!q)continue;ctx.strokeStyle=night?'#57251f':'#42615f';ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();if(az%45===0)text(compass(az),q.x,q.y+12,night?'#d96d5e':'#a2c8be',10);}
  }else{
   ctx.strokeStyle=night?'#6b2821':'#395666';ctx.lineWidth=1;ctx.beginPath();ctx.arc(width/2,height/2,Math.min(width,height)*.42,0,Math.PI*2);ctx.stroke();
   for(const [name,az] of [['N',0],['E',90],['S',180],['W',270]]){const p=project({alt:-7,az});text(name,p.x,p.y+4,night?'#d96d5e':'#a9c8d6',11);}
  }
  if(!daylight&&deepLoaded&&layers.milky){ctx.save();ctx.beginPath();if(mode==='dome')ctx.arc(width/2,height/2,Math.min(width,height)*.42,0,Math.PI*2);else if(!polygon(skyArea))ctx.rect(0,0,0,0);ctx.clip();ctx.fillStyle=night?'#7b302622':'#8e9cc817';ctx.filter='blur(5px)';
   for(const ring of milkyPositions){const points=ring.filter(p=>p.alt>=0).map(project).filter(p=>p&&p.x>-width&&p.x<width*2&&p.y>-height&&p.y<height*2);if(points.length<3)continue;ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);for(const p of points.slice(1))ctx.lineTo(p.x,p.y);ctx.closePath();ctx.fill();}ctx.restore();}
  function strokeTrack(points,colour,dash=[]){ctx.save();ctx.strokeStyle=colour;ctx.lineWidth=.8;ctx.setLineDash(dash);for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(a.alt<0||b.alt<0)continue;const p=project(a),q=project(b);if(!p||!q||Math.hypot(p.x-q.x,p.y-q.y)>Math.max(width,height)*.5||!visible(p,100)&&!visible(q,100))continue;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();}ctx.restore();}
  for(const line of gridPositions)strokeTrack(line,night?'#73382b':'#6f91ac55',[2,5]);
  for(const line of boundaryPositions)strokeTrack(line,night?'#73382b':'#b494c188',[4,6]);
  if(layers.ecliptic)strokeTrack(eclipticPositions,night?'#b15f43':'#d2ab65aa',[6,4]);
  if(layers.path){strokeTrack(pathPositions,night?'#b15f43':'#f1ca7c',[4,5]);for(let i=0;i<pathPositions.length;i+=4){const p=pathPositions[i],q=p.alt>0?project(p):null;if(visible(q,0)){const label=new Intl.DateTimeFormat('en',{timeZone:site.clockTimezone||'UTC',hour:'numeric',minute:'2-digit'}).format(p.at);text(label,q.x,q.y+13,night?'#bc6655':'#dcc28d',9);}}}
  canvas.dataset.grid=layers.grid;canvas.dataset.boundaries=String(!!layers.boundaries&&!!boundaryData);canvas.dataset.ecliptic=String(!!layers.ecliptic);canvas.dataset.magnitude=String(layers.magnitude);
  if(lines){ctx.strokeStyle=night?'#6f302a':daylight?'#718b9f66':'#4e789566';ctx.lineWidth=.8;
   for(const line of linePositions)for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i];if(a.alt<0||b.alt<0)continue;const p=project(a),q=project(b);
    if(!p||!q||Math.hypot(p.x-q.x,p.y-q.y)>Math.max(width,height)*.6||(!visible(p,150)&&!visible(q,150)))continue;
    ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();
   }
  }
  for(const star of [...(camera.fov<55&&mode!=='dome'?faintPositions:[]),...starPositions]){
   if(star.alt<0||star.mag>layers.magnitude)continue;const p=project(star);if(!visible(p))continue;
   const radius=Math.max(.45,2.5-star.mag*.35)*(mode==='dome'?.8:1);
   ctx.globalAlpha=daylight?.3:Math.max(.35,1-star.mag*.08);ctx.fillStyle=night?'#e28e77':star.colour;
   if(star.mag<1.4){ctx.shadowBlur=5;ctx.shadowColor=ctx.fillStyle;}
   ctx.beginPath();ctx.arc(p.x,p.y,radius,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
  }ctx.globalAlpha=1;
  if(hopIds.length>1){ctx.strokeStyle=night?'#bc5d49':'#e2bf79';ctx.setLineDash([5,6]);ctx.lineWidth=1.5;for(let i=1;i<hopIds.length;i++){const a=positions.get(hopIds[i-1]),b=positions.get(hopIds[i]);if(!a||!b||a.alt<0||b.alt<0)continue;const p=project(a),q=project(b);if(!p||!q)continue;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();}ctx.setLineDash([]);}
  if(labels&&mode!=='dome')for(const label of labelPositions){const p=project(label);if(label.alt>5&&visible(p,0))text(label.name.toUpperCase(),p.x,p.y,night?'#9d4b40':'#7897b3',9);}
  for(const object of catalogue){
   const p=positions.get(object.id);if(!p||p.alt<0||(object.type==='Star'&&object.id!==selected&&(object.magnitude??0)>layers.magnitude))continue;const pixel=project(p);if(!visible(pixel))continue;
   const active=object.id===selected&&!eventFocus,body=!!object.body;
   hits.push({...pixel,id:object.id});
   if(object.type==='Star'&&!active&&!body){if(labels&&(object.magnitude??3)<1.4)text(object.name,pixel.x,pixel.y-10,night?'#bb6553':'#c9d8e6',10);continue;}
   const colour=night?'#e78568':active?'#f3cb85':body?'#f0d7a5':'#8fc6d8';ctx.strokeStyle=colour;ctx.fillStyle=colour;ctx.lineWidth=active?1.8:.8;
   if(body){const radius=object.id==='Sun'?6:object.id==='Moon'?5:3;ctx.shadowColor=colour;ctx.shadowBlur=8;ctx.beginPath();ctx.arc(pixel.x,pixel.y,radius,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}
   else{ctx.globalAlpha=active?1:.65;ctx.beginPath();if(object.type==='Galaxy')ctx.ellipse(pixel.x,pixel.y,4,2.3,-.5,0,Math.PI*2);else ctx.arc(pixel.x,pixel.y,object.type==='Star'?3:3.5,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
   if(active){ctx.beginPath();ctx.arc(pixel.x,pixel.y,12,0,Math.PI*2);ctx.stroke();for(const angle of [0,Math.PI/2,Math.PI,Math.PI*1.5]){ctx.beginPath();ctx.moveTo(pixel.x+Math.cos(angle)*15,pixel.y+Math.sin(angle)*15);ctx.lineTo(pixel.x+Math.cos(angle)*21,pixel.y+Math.sin(angle)*21);ctx.stroke();}}
   if(active||body||(labels&&camera.fov<45&&mode!=='dome')){const y=pixel.y-18;text(object.name,Math.min(width-65,Math.max(65,pixel.x)),Math.max(14,y),colour,active?12:10);}
  }
  const mapMeteors=[];
  for(const shower of meteors){
   const pixel=shower.alt>=0?project(shower):null,inView=!!pixel&&visible(pixel),focused=shower.id===eventFocus;
   mapMeteors.push({...shower,x:pixel?.x??null,y:pixel?.y??null,visible:inView});if(!inView)continue;
   const colour=night?'#df8065':focused?'#f3cb85':'#91dacc';ctx.save();ctx.strokeStyle=colour;ctx.lineWidth=focused?1.8:1.2;ctx.setLineDash(shower.active?[]:[3,3]);ctx.beginPath();ctx.arc(pixel.x,pixel.y,focused?11:8,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
   for(let angle=0;angle<Math.PI*2;angle+=Math.PI/4){ctx.beginPath();ctx.moveTo(pixel.x+Math.cos(angle)*13,pixel.y+Math.sin(angle)*13);ctx.lineTo(pixel.x+Math.cos(angle)*18,pixel.y+Math.sin(angle)*18);ctx.stroke();}
   text(shower.name+' radiant'+(shower.active?'':' · out of season'),Math.min(width-75,Math.max(75,pixel.x)),Math.max(16,pixel.y-24),colour,focused?12:11);ctx.restore();hits.push({...pixel,id:shower.id,kind:'meteor'});
  }
  canvas.dataset.meteorPositions=JSON.stringify(mapMeteors);canvas.dataset.meteorIds=meteors.map(m=>m.id).join('|');canvas.dataset.eventFocus=eventFocus;canvas.dataset.selectedObject=selected;
  const focus=meteors.find(m=>m.id===eventFocus),object=catalogue.find(o=>o.id===selected),target=positions.get(selected);
  eventHint.hidden=!meteors.length&&!targetFocused;
  eventHint.textContent=focus?`${focus.name} radiant · ${focus.alt<0?'below your horizon at this map time':compass(focus.az)+' · '+Math.round(focus.alt)+'° up'}${focus.active?'':' · outside its annual season'}. Radiant = apparent origin of the trails. Watch a wide area away from it; this is not a telescope target.`:targetFocused&&object&&target?`${object.name} · ${target.alt<=0?'below your horizon; use a viewing-time preview to see its later position':compass(target.az)+' · '+Math.round(target.alt)+'° up'}${isPlanned?' · planned sky':' · current sky'}.`:'Meteor shower rings mark calculated radiants, not predicted meteors. Tap a radiant for viewing times and where to watch.';
  $('atlas-direction').textContent=phonePreview&&previewEnabled?previewState.ready?`${previewState.kind==='aligned'?'Aligned view':'Phone preview'} · ${Math.abs(camera.alt)>89?(camera.alt>0?'overhead · bearing undefined':'below your feet · bearing undefined'):compass(camera.az)+' · '+Math.round(camera.az)+'° · '+Math.round(camera.alt)+'° up'}`:'Waiting for phone · calculated preview':following&&!mapReady()?'Follow paused · last map view':mode==='dome'?'All sky · north at top':`${following?(pose?.map?.approximate?'Approximate phone':'Aligned view'):'Map view'} · ${compass(camera.az)} · ${Math.round(camera.az)}° · ${Math.round(camera.alt)}° up`;
  $('atlas-zoom').textContent=mode==='dome'?'Whole sky':Math.round(camera.fov)+'° vertical';
  $('atlas-status').textContent=pose?.practice?'PRACTICE sky · temporary time, assumed reference':daylight?'Daylight preview · most stars are hidden to the eye':sun&&sun.alt>-12?'Twilight · brighter objects are easier to see':isPlanned?'Planned sky · drag to explore, tap an object':'Live sky · drag to explore, tap an object';
  canvas.dataset.ready='true';canvas.dataset.starCount=String(stars.length);canvas.dataset.deepStarCount=String(faintStars.length);canvas.dataset.milkyWay=String(deepLoaded);canvas.dataset.view=mode;if(phonePreview&&previewEnabled&&Math.abs(camera.alt)>89){delete canvas.dataset.azimuth;canvas.dataset.bearingValid='false';}else{canvas.dataset.azimuth=String(Math.round(camera.az));canvas.dataset.bearingValid='true';}canvas.dataset.altitude=String(Math.round(camera.alt));canvas.dataset.planned=String(isPlanned);canvas.dataset.epoch=date.toISOString();if(phonePreview){canvas.dataset.motion=previewEnabled?previewState.ready?previewState.kind:'waiting':'manual';$('atlas-status').textContent=daylight?'Calculated daylight sky · stars may be hidden to the eye':previewEnabled?'Real catalogue positions · phone orientation is approximate until aligned':'Manual sky preview · use the controls to explore';}
 }
 function mapReady(){const p=pose?.map;return (!!p?.calibrated||p?.approximate===true)&&p.ready===true&&Number.isFinite(p.current?.az)&&Number.isFinite(p.current?.alt);}
 function followUI(){
  if(phonePreview){canvas.style.touchAction=previewEnabled?'pan-y':'none';const state=previewEnabled?previewState.ready?'following':'paused':'manual';$('atlas-card').dataset.phoneFollow=state;$('atlas-card').dataset.previewEnabled=String(previewEnabled);$('atlas-follow-state').textContent=previewEnabled?previewState.message:'Manual exploration · phone movement is not controlling this view.';$('atlas-follow').textContent=previewEnabled&&previewState.ready?'Phone tilt: on':previewEnabled?'Enable phone view':'Use phone tilt';$('atlas-follow').setAttribute('aria-pressed',String(previewEnabled));$('atlas-follow').disabled=previewState.supported===false;return;}
  const available=!!pose?.map?.calibrated||pose?.map?.approximate===true;
  const state=isPlanned?'planned':failed?'unavailable':following?(mapReady()?'following':'paused'):available?(mapReady()?'ready':'waiting'):followStopped?'stopped':'manual';
  const text=isPlanned?'Planned sky · phone follow is off. Return to Now and align before following your phone.':failed?'Sky map unavailable. Object search and Pointing remain available.':following?(mapReady()?(pose?.map?.approximate?'Following approximate handheld direction. Alignment is optional.':'Following your aligned phone. Dragging the map returns to manual view.'):'Phone follow paused · '+(pose?.map?.message||'Waiting for a fresh aligned reading.')+' Resumes automatically when fresh readings return.') :available?(mapReady()?'Aligned phone ready · tap Follow aligned phone to move this map with your phone.':'Alignment retained · waiting for fresh readings. You can enable Follow; it will resume when readings return.'):followStopped?'Phone follow stopped · '+(pose?.map?.message||'Alignment was lost.')+' Repeat alignment before enabling Follow.':'Manual sky map · the compass alone does not move this view. Set up pointing after dusk, then enable Follow.';
  $('atlas-card').dataset.phoneFollow=state;
  const description=(pose?.practice?'PRACTICE · assumed reference. ':'')+text;if($('atlas-follow-state').textContent!==description)$('atlas-follow-state').textContent=description;
  $('atlas-follow').textContent=pose?.practice?(following?'Stop practice phone follow':'Follow practice phone'):following?'Stop phone follow':pose?.map?.approximate?'Follow handheld phone':'Follow aligned phone';$('atlas-follow').setAttribute('aria-pressed',String(following));$('atlas-follow').disabled=!following&&(!available||isPlanned||failed);
 }
 function stopFollowing(stopped=false){if(phonePreview&&previewEnabled){previewEnabled=false;onPreviewToggle(false);}following=false;followStopped=stopped;followUI();}
 function move(dx,dy){if(mode==='dome'||phonePreview&&previewEnabled)return;stopFollowing();camera=moveCamera(camera,dx,dy,width,height);request();}
 function zoom(factor){if(mode==='dome')return;camera.fov=Math.max(8,Math.min(105,camera.fov*factor));if(date&&deepLoaded&&camera.fov<55&&!faintPositions.length)prepare(date);request();}
 canvas.addEventListener('pointerdown',event=>{canvas.setPointerCapture(event.pointerId);pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});drag={x:event.clientX,y:event.clientY};moved=false;if(pointers.size===2){const [a,b]=[...pointers.values()];pinch=Math.hypot(a.x-b.x,a.y-b.y);}});
 canvas.addEventListener('pointermove',event=>{
  if(!pointers.has(event.pointerId))return;const old=pointers.get(event.pointerId);pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
  if(pointers.size===2){const [a,b]=[...pointers.values()],distance=Math.hypot(a.x-b.x,a.y-b.y);if(distance>0&&pinch>0)zoom(pinch/distance);pinch=distance;moved=true;}
  else{if(Math.hypot(event.clientX-drag.x,event.clientY-drag.y)>4)moved=true;if(moved)move(event.clientX-old.x,event.clientY-old.y);}
 });
 function finish(event,cancel=false){
  if(!cancel&&!moved&&pointers.size===1){const rect=canvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;const hit=hits.map(p=>({...p,d:Math.hypot(p.x-x,p.y-y)})).sort((a,b)=>a.d-b.d)[0];if(hit?.d<19){if(hit.kind==='meteor')onEventSelect(hit.id);else onSelect(hit.id);}}
  pointers.delete(event.pointerId);pinch=0;if(pointers.size){const p=[...pointers.values()][0];drag={...p};moved=true;}
 }
 canvas.addEventListener('pointerup',event=>finish(event));canvas.addEventListener('pointercancel',event=>finish(event,true));
 canvas.addEventListener('wheel',event=>{event.preventDefault();zoom(event.deltaY>0?1.12:1/1.12);},{passive:false});
 canvas.addEventListener('keydown',event=>{const moves={ArrowLeft:[45,0],ArrowRight:[-45,0],ArrowUp:[0,35],ArrowDown:[0,-35]};if(moves[event.key]){event.preventDefault();move(...moves[event.key]);}else if(['+','=','-'].includes(event.key)){event.preventDefault();zoom(event.key==='-'?1.15:1/1.15);}});
 for(const button of $('atlas-card').querySelectorAll(phonePreview?'[data-home-atlas-bearing]':'[data-atlas-bearing]'))button.addEventListener('click',()=>{stopFollowing();mode='horizon';camera={az:Number(phonePreview?button.dataset.homeAtlasBearing:button.dataset.atlasBearing),alt:28,fov:85};$('atlas-overview').setAttribute('aria-pressed','false');request();});
 $('atlas-in').addEventListener('click',()=>zoom(1/1.25));$('atlas-out').addEventListener('click',()=>zoom(1.25));
 $('atlas-lines').addEventListener('click',()=>{lines=!lines;$('atlas-lines').setAttribute('aria-pressed',String(lines));request();});
 $('atlas-labels').addEventListener('click',()=>{labels=!labels;$('atlas-labels').setAttribute('aria-pressed',String(labels));request();});
 $('atlas-overview').addEventListener('click',()=>{stopFollowing();mode=mode==='dome'?'horizon':'dome';$('atlas-overview').setAttribute('aria-pressed',String(mode==='dome'));request();});
 function follow(){if(!(pose?.map?.calibrated||pose?.map?.approximate)||isPlanned||failed)return false;following=true;followStopped=false;mode='horizon';$('atlas-overview').setAttribute('aria-pressed','false');if(mapReady()){camera.az=pose.map.current.az;camera.alt=Math.min(85,Math.max(-10,pose.map.current.alt));}followUI();request();return true;}
 $('atlas-follow').addEventListener('click',()=>{if(phonePreview){onPreviewToggle(!(previewEnabled&&previewState.ready));return;}if(following){stopFollowing();request();}else follow();});
 const resize=new ResizeObserver(request);resize.observe(canvas);new MutationObserver(request).observe(document.body,{attributes:true,attributeFilter:['class']});followUI();
 return {projectSky(p){if(!width||!height)return null;const q=project(p);return visible(q,0)?q:null;},preview(state){if(!phonePreview)return;const signature=JSON.stringify([state.enabled,state.ready,state.current,state.axes,state.kind,state.message,state.supported]);if(signature===previewSignature)return;previewSignature=signature;previewState=state;previewEnabled=!!state.enabled;if(previewEnabled&&state.ready&&Number.isFinite(state.current?.az)&&Number.isFinite(state.current?.alt)){mode='horizon';camera.az=wrap(state.current.az);camera.alt=Math.min(90,Math.max(-90,state.current.alt));camera.basis=state.axes?sensorViewBasis(state.axes.forward,state.axes.up):null;previewEverReady=true;}else if(previewEnabled&&!previewEverReady){mode='dome';}followUI();request();},follow,get following(){return following;},
  update(nextPositions,id,now=new Date(),planned=false){
   isPlanned=planned;if(isPlanned){stopFollowing();$('atlas-follow').disabled=true;}
   const first=!date;positions=nextPositions;selected=id;date=now;failed=dataFailed;
   const target=positions.get(selected);if(first&&target?.alt>0&&!(phonePreview&&previewEnabled))camera={az:target.az,alt:Math.min(85,target.alt),fov:85};
   try{if(!A)throw Error('Astronomy library unavailable');if(dataLoaded&&(!lastEpoch||Math.abs(now.getTime()-lastEpoch)>9000||layers.path&&id!==canvas.dataset.selectedObject))prepare(now);followUI();request();}catch{failed=true;followUI();request();}
  },
  centerTarget(){const p=positions.get(selected);if(!p)return;eventFocus='';targetFocused=true;try{if(date)meteors=meteorRadiants(A,site,date);}catch{meteors=[];}stopFollowing();if(p.alt<=0){$('atlas-status').textContent='This object is below the horizon. The map stays above your horizon.';request();return;}mode='horizon';camera={az:p.az,alt:Math.min(85,p.alt),fov:60};$('atlas-overview').setAttribute('aria-pressed','false');request();},
  centerEvent(id){eventFocus=id;targetFocused=false;stopFollowing();try{if(date)meteors=meteorRadiants(A,site,date,{includeId:id});}catch{meteors=[];}const p=meteors.find(m=>m.id===id);if(p?.alt>0){mode='horizon';camera={az:p.az,alt:Math.min(85,p.alt),fov:85};$('atlas-overview').setAttribute('aria-pressed','false');}request();return !!p&&p.alt>0;},
  pose(state){
   if(isPlanned)state={map:{calibrated:false,ready:false}};
   const wasReady=mapReady();pose=state;
   if(!(state.map?.calibrated||state.map?.approximate))stopFollowing(following||followStopped);
   if(following&&mapReady()){camera.az=state.map.current.az;camera.alt=Math.min(85,Math.max(-10,state.map.current.alt));request();}
   else if(wasReady!==mapReady())request();
   followUI();
  },
  locationChanged({keepFollow=false}={}){lastEpoch=0;date=null;meteors=[];if(!phonePreview&&!keepFollow)stopFollowing();},
  fail(){failed=true;date=null;positions=new Map();meteors=[];eventHint.hidden=true;delete canvas.dataset.meteorPositions;delete canvas.dataset.meteorIds;stopFollowing();canvas.removeAttribute('data-ready');request();},
  refresh:request
  ,showHop(ids){hopIds=ids;eventFocus='';targetFocused=false;try{if(date)meteors=meteorRadiants(A,site,date);}catch{meteors=[];}stopFollowing();mode='horizon';const p=positions.get(ids[0]);if(p)camera={az:p.az,alt:Math.min(80,p.alt),fov:85};request();}
 };
}



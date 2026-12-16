import {headerControl} from './fixtures.js';
// Synthetic orientation exists only in these development tests, never in the app.
import {test,expect} from './fixtures.js';
const pageErrors=new WeakMap();
test.beforeEach(async({page})=>{pageErrors.set(page,[]);page.on('pageerror',error=>pageErrors.get(page).push(error.message));});
test.afterEach(async({page})=>expect(pageErrors.get(page)).toEqual([]));
async function open(page){await page.addInitScript(()=>{for(const name of ['deviceorientation','deviceorientationabsolute'])window.addEventListener(name,e=>{if(e.isTrusted)e.stopImmediatePropagation();},true);});await page.clock.install({time:new Date('2026-10-27T03:00:00Z')});await page.clock.pauseAt(new Date('2026-10-27T03:00:10Z'));await page.goto('/prototype/');await (await headerControl(page,'#launch')).click();await page.locator('[data-nav-section=objects]').click();await page.locator('[data-nav-section=pointing]').click();await page.locator('#location-present').check();await page.locator('#camera-tools').evaluate(el=>el.open=true);}
async function feed(page,{wrong=false,mode='mounted'}={}){
 if(!await page.locator('#pointing').isVisible())await page.locator('[data-nav-section=pointing]').click();
 await page.evaluate(()=>clearInterval(window.__testSensorTimer));
 await page.clock.runFor(300);
 for(let i=0;i<12;i++){
  await page.evaluate(async({wrong,mode})=>{
   const {catalogue}=await import('/prototype/catalogue.js');const {position}=await import('/prototype/positions.js');
   const id=document.getElementById('alignment-target').value,o=catalogue.find(o=>o.id===id),p=position(window.Astronomy,o,new Date());
   const event=new Event('deviceorientationabsolute');window.__testSensorValues={absolute:true,alpha:-(p.az+23+(wrong?15:0)),beta:(mode==='mounted'?0:90)+p.alt,gamma:0};Object.assign(event,window.__testSensorValues);window.dispatchEvent(event);
  },{wrong,mode});await page.clock.runFor(100);
 }
 await page.evaluate(()=>{window.__testSensorTimer=setInterval(()=>{const e=new Event('deviceorientationabsolute');Object.assign(e,window.__testSensorValues);window.dispatchEvent(e);},50);});
 await page.locator('#object-confirm').check();
}
test('beginner mounted wizard refines alignment and pauses arrows when readings go stale',async({page},info)=>{
 await open(page);await page.locator('#pointing-mode').selectOption('mounted');await page.locator('#mount-confirm').check();
 await expect(page.locator('#setup-help')).toContainText('physical top edge');
 await expect(page.locator('#alignment-target option').first()).toContainText('Moon');
 await page.locator('#enable-sensors').click();
 await feed(page);await page.locator('#capture-alignment').click();
 await expect(page.locator('#alignment-step')).toContainText('2 ·');
 await expect(page.locator('#alignment-feedback')).toContainText('Basic one-target guidance');
 await feed(page);await page.locator('#capture-alignment').click();
 await expect(page.locator('#alignment-step')).toContainText('3 ·');
 await expect(page.locator('#alignment-feedback')).toContainText('Two-target guidance');
 await feed(page);await page.locator('#capture-alignment').click();
 await expect(page.locator('#alignment-feedback')).toContainText('check passed');await expect(page.locator('#finder-name')).toHaveText('Moon');
 await expect(page.locator('#measured-direction')).toContainText('Phone-derived tube estimate');
 await expect(page.locator('#guidance')).not.toContainText('arrows are off');
 await page.locator('[data-nav-section=finder]').click();await expect(page.locator('#finder-arrows')).toBeVisible();await expect(page.locator('#finder-horizontal')).not.toHaveText('');await page.locator('[data-nav-section=pointing]').click();
 await page.locator('#guidance').evaluate(el=>{const label=document.createElement('p');label.textContent='SIMULATED DEVELOPMENT TEST — NOT REAL TELESCOPE READINGS.';el.before(label);});
 await page.locator('#guidance').scrollIntoViewIfNeeded();
 await page.screenshot({path:`prototype/screenshots/${info.project.name}-alignment.png`,fullPage:true});
 await page.evaluate(()=>clearInterval(window.__testSensorTimer));await page.clock.runFor(2000);
 await expect(page.locator('#sensor-status')).toContainText('stale');
 await expect(page.locator('#guidance')).toContainText('Waiting for fresh');
 await expect(page.locator('#measured-direction')).toHaveText('No measured direction available.');
 await expect(page.locator('#finder-arrows')).toHaveAttribute('hidden');await expect(page.locator('#finder-horizontal')).toHaveText('');await expect(page.locator('#atlas-follow')).toBeEnabled();await expect(page.locator('#atlas-follow')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#atlas-card')).toHaveAttribute('data-phone-follow','paused');
});
test('wrong independent object never unlocks arrows',async({page})=>{
 await open(page);await page.locator('#enable-sensors').click();
 for(let i=0;i<2;i++){await feed(page,{mode:'handheld'});await page.locator('#capture-alignment').click();}
 await feed(page,{mode:'handheld',wrong:true});await page.locator('#capture-alignment').click();
 await expect(page.locator('#alignment-feedback')).toContainText('Guidance remains off');
 await expect(page.locator('#finder-arrows')).toHaveAttribute('hidden');
});
test('denied permission and missing absolute events give actionable errors',async({page})=>{
 await page.addInitScript(()=>{window.DeviceOrientationEvent.requestPermission=async()=> 'denied';});
 await open(page);await page.locator('#enable-sensors').click();
 await expect(page.locator('#sensor-status')).toContainText('Permission denied');
 await expect(page.locator('#finder-arrows')).toBeHidden();
 await page.evaluate(()=>delete window.DeviceOrientationEvent.requestPermission);
 await page.locator('#enable-sensors').click();await page.clock.runFor(6500);
 await expect(page.locator('#sensor-status')).toContainText('No usable absolute');
});
test('relative readings, invalid values, mode change and closed panel cannot supply pointing',async({page})=>{
 await open(page);await page.locator('#enable-sensors').click();
 await page.evaluate(()=>{const e=new Event('deviceorientation');Object.assign(e,{absolute:false,alpha:10,beta:90,gamma:0});window.dispatchEvent(e);});
 await expect(page.locator('#sensor-status')).toContainText('relative');
 await expect(page.locator('#measured-direction')).toHaveText('No measured direction available.');
 await page.evaluate(()=>{const valid=new Event('deviceorientationabsolute');Object.assign(valid,{absolute:true,alpha:0,beta:90,gamma:0});window.dispatchEvent(valid);const e=new Event('deviceorientationabsolute');Object.assign(e,{absolute:true,alpha:null,beta:90,gamma:0});window.dispatchEvent(e);});
 await expect(page.locator('#sensor-status')).toContainText('Invalid or missing');
 await page.locator('#pointing-setup>summary').click();await page.locator('#pointing-mode').selectOption('mounted');await expect(page.locator('#capture-alignment')).toBeDisabled();
 await page.locator('#close').click();await (await headerControl(page,'#launch')).click();await page.locator('[data-nav-section=objects]').click();
 await expect(page.locator('#sensor-status')).toHaveText('Sensors off');
});
test('daylight offers no beginner alignment and rear-camera denial is explicit',async({page},info)=>{
 await page.addInitScript(()=>{navigator.mediaDevices.getUserMedia=async()=>{throw new DOMException('Camera permission denied','NotAllowedError');};});
 await open(page);await page.clock.setFixedTime(new Date('2026-10-26T19:00:00Z'));
 await page.locator('#reset-alignment').click();
 await expect(page.locator('#easy-explanation')).toContainText('too bright');
 await expect(page.locator('#alignment-daylight')).toBeVisible();await expect(page.locator('#alignment-daylight')).toContainText('This is expected');await expect(page.locator('#alignment-step')).toContainText('Waiting for dusk');await expect(page.locator('#capture-alignment')).toHaveText('Alignment available after dusk');await page.locator('#alignment-daylight').scrollIntoViewIfNeeded();await page.screenshot({path:`/tmp/skywatch-${info.project.name}-daylight-alignment.png`});
 await expect(page.locator('#alignment-target')).toBeDisabled();
 await expect(page.locator('#alignment-target')).toContainText('Available after dusk');
 await expect(page.locator('#object-confirm')).toBeDisabled();
 await page.locator('#alignment-search').fill('North Star');await expect(page.locator('#alignment-search-status')).toContainText('after dusk');await expect(page.locator('#capture-alignment')).toBeDisabled();
 await page.locator('#camera-toggle').click();await expect(page.locator('#camera-status')).toContainText('Camera unavailable');
 await expect(page.locator('#camera-view')).toBeHidden();
 await page.locator('[data-nav-section=finder]').click();await expect(page.locator('#finder-guide-text')).toContainText('Alignment is paused until after dusk');await expect(page.locator('#finder-arrows')).toBeHidden();await page.locator('[data-nav-section=pointing]').click();await page.clock.setFixedTime(new Date('2026-10-27T03:00:00Z'));await page.locator('#reset-alignment').click();await expect(page.locator('#alignment-daylight')).toBeHidden();await expect(page.locator('#alignment-target')).toBeEnabled();await expect(page.locator('#capture-alignment')).toHaveText('Record first object · start guidance');
});
test('future planning clears checked alignment and never restores it automatically',async({page})=>{
 await page.route('https://api.open-meteo.com/**',route=>route.abort());
 await open(page);await page.locator('#pointing-mode').selectOption('mounted');await page.locator('#mount-confirm').check();await page.locator('#enable-sensors').click();
 for(let i=0;i<3;i++){await feed(page);await page.locator('#capture-alignment').click();}
 await expect(page.locator('#alignment-feedback')).toContainText('check passed');await expect(page.locator('#finder-arrows')).not.toHaveAttribute('hidden');
 await page.locator('[data-nav-section=objects]').click();await page.locator('#plan-night').click();await expect(page.locator('#sensor-status')).toHaveText('Sensors off');await expect(page.locator('#finder-arrows')).toHaveAttribute('hidden');await expect(page.locator('#finder-horizontal')).toHaveText('');await expect(page.locator('#atlas-follow')).toBeDisabled();
 await page.locator('#plan-now').click();await expect(page.locator('#sensor-status')).toHaveText('Sensors off');await expect(page.locator('#finder-arrows')).toHaveAttribute('hidden');await page.evaluate(()=>clearInterval(window.__testSensorTimer));
});
test('closing during camera permission stops a late camera stream',async({page})=>{
 await page.addInitScript(()=>{window.__stoppedTracks=0;navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>{window.__cameraResolve=()=>resolve({getTracks:()=>[{stop:()=>window.__stoppedTracks++}]});});});
 await open(page);await page.locator('#camera-toggle').click();
 await expect(page.locator('#camera-status')).toContainText('Requesting');
 await page.locator('#close').click();await page.evaluate(()=>window.__cameraResolve());
 await expect.poll(()=>page.evaluate(()=>window.__stoppedTracks)).toBe(1);
 await (await headerControl(page,'#launch')).click();await page.locator('[data-nav-section=objects]').click();await expect(page.locator('#camera-view')).toBeHidden();
});

test('one real target starts basic guidance, Polaris works, and a second refines it',async({page})=>{
 await open(page);await page.locator('#pointing-mode').selectOption('mounted');await page.locator('#mount-confirm').check();await page.locator('#enable-sensors').click();await page.locator('#alignment-target').selectOption('Polaris');await feed(page);await page.locator('#capture-alignment').click();await expect(page.locator('#alignment-feedback')).toContainText('Basic one-target guidance');await expect(page.locator('#measured-direction')).toContainText('One-target basic alignment');await page.locator('[data-nav-section=finder]').click();await expect(page.locator('#finder-session')).toContainText('ONE-TARGET BASIC');await expect(page.locator('#finder-arrows')).toBeVisible();
 await page.locator('[data-nav-section=pointing]').click();await feed(page);await page.locator('#capture-alignment').click();await expect(page.locator('#alignment-feedback')).toContainText('Two-target guidance');await page.locator('[data-nav-section=finder]').click();await expect(page.locator('#finder-session')).toContainText('TWO-TARGET REFINED');await expect(page.locator('#finder-arrows')).toBeVisible();
 await page.evaluate(()=>clearInterval(window.__testSensorTimer));await page.clock.runFor(2000);await expect(page.locator('#finder-arrows')).toBeHidden();await page.locator('[data-nav-section=pointing]').click();await feed(page);await expect(page.locator('#measured-direction')).toContainText('Two-target refined alignment');
});

test('alignment search filters real choices, accepts North Star, and clears for the next stage',async({page},info)=>{
 await open(page);await page.locator('#pointing-mode').selectOption('mounted');await page.locator('#mount-confirm').check();await page.locator('#enable-sensors').click();
 const search=page.locator('#alignment-search'),select=page.locator('#alignment-target');
 await search.fill('north STAR');await expect(select.locator('option')).toHaveCount(1);await expect(select).toHaveValue('Polaris');await expect(page.locator('#identify-help')).toContainText('North Star');
 await search.scrollIntoViewIfNeeded();await page.screenshot({path:`/tmp/skywatch-${info.project.name}-alignment-search.png`});
 await feed(page);await page.clock.runFor(11000);await expect(search).toHaveValue('north STAR');await expect(select).toHaveValue('Polaris');
 await page.locator('#capture-alignment').click();await expect(page.locator('#alignment-feedback')).toContainText('Basic one-target guidance');await expect(search).toHaveValue('');await expect(select).not.toHaveValue('Polaris');await expect(select).toBeEnabled();await page.locator('[data-nav-section=pointing]').click();
 await search.fill('Not a real star');await expect(select).toBeDisabled();await expect(select).toContainText('No matches');await expect(page.locator('#object-confirm')).toBeDisabled();await expect(page.locator('#capture-alignment')).toBeDisabled();await expect(page.locator('#alignment-find')).toBeVisible();
 await search.fill('');await expect(select).toBeEnabled();await expect(page.locator('#object-confirm')).not.toBeChecked();
});

test('changing a typed alignment choice clears confirmation and general search stays available',async({page})=>{
 await open(page);await expect(page.locator('#alignment-search')).toBeVisible();await expect(page.locator('#capture-alignment')).toBeDisabled();await page.locator('#object-confirm').check();await page.locator('#alignment-search').fill('Polaris');await expect(page.locator('#object-confirm')).not.toBeChecked();await expect(page.locator('#alignment-target')).toHaveValue('Polaris');
 await page.locator('#alignment-search').fill('Saturn');await expect(page.locator('#alignment-target')).toHaveValue('Saturn');await page.locator('#alignment-browse').click();await expect(page.locator('#object-library')).toHaveAttribute('open');await expect(page.locator('#search')).toBeFocused();await page.locator('#search').fill('M31');await expect(page.locator('#objects button').first()).toContainText('Andromeda');
});

// Local development-only media. Production never creates a synthetic camera or pose.
async function cameraMock(page){
 await page.addInitScript(()=>{window.__cameraStops=0;navigator.mediaDevices.getUserMedia=async()=>{const c=document.createElement('canvas');c.width=640;c.height=480;const ctx=c.getContext('2d');ctx.fillStyle='#102438';ctx.fillRect(0,0,640,480);ctx.fillStyle='#b7d9df';ctx.font='22px sans-serif';ctx.fillText('SIMULATED TEST CAMERA',110,70);const stream=c.captureStream(0),track=stream.getVideoTracks()[0];track.getSettings=()=>({facingMode:'environment'});const stop=track.stop.bind(track);track.stop=()=>{window.__cameraStops++;stop();};window.__cameraTrack=track;return stream;};HTMLMediaElement.prototype.play=async()=>{};});
}
async function cameraFits(page){
 const rects=await page.evaluate(()=>{const rect=id=>{const r=document.getElementById(id).getBoundingClientRect();return {top:r.top,bottom:r.bottom,left:r.left,right:r.right,height:r.height};};return {video:rect('camera'),confirm:rect('object-confirm'),record:rect('capture-alignment'),width:innerWidth,height:innerHeight};});
 for(const name of ['video','confirm','record']){expect(rects[name].height).toBeGreaterThan(10);expect(rects[name].top).toBeGreaterThanOrEqual(0);expect(rects[name].bottom).toBeLessThanOrEqual(rects.height);expect(rects[name].left).toBeGreaterThanOrEqual(0);expect(rects[name].right).toBeLessThanOrEqual(rects.width);}
}
test('camera keeps Record in view, then opens live guidance and stops the camera after recording',async({page},info)=>{
 await cameraMock(page);await open(page);await page.locator('#enable-sensors').click();const original=await page.locator('#object-confirm').evaluateHandle(el=>el);await page.locator('#camera-toggle').click();await expect(page.locator('#camera-view')).toBeVisible();await expect(page.locator('#camera-action-slot #object-confirm')).not.toBeChecked();await expect(page.locator('#capture-alignment')).toBeDisabled();
 await feed(page,{mode:'handheld'});await cameraFits(page);await expect(page.locator('#camera-object')).toContainText('Moon');await expect(page.locator('#camera-action-slot #capture-alignment')).toBeEnabled();await page.locator('#capture-alignment').click();await expect(page.locator('#finder-view')).toBeVisible();await expect(page.locator('#finder-arrows')).toBeVisible();
 await page.screenshot({path:`/tmp/skywatch-${info.project.name}-camera-record.png`});await expect(page.locator('#camera-view')).toBeHidden();await expect(page.locator('#navigator')).toBeVisible();await expect(page.locator('#alignment-actions-home #object-confirm')).toHaveCount(1);expect(await page.locator('#object-confirm').evaluate((el,original)=>el===original,original)).toBe(true);expect(await page.evaluate(()=>window.__cameraStops)).toBe(1);await expect(page.locator('#guidance')).toContainText('Basic one-target estimate');
});
test('camera record controls stay beside the video on a short landscape screen',async({page})=>{
 await page.setViewportSize({width:915,height:412});await cameraMock(page);await open(page);await page.locator('#enable-sensors').click();await page.locator('#camera-toggle').click();await feed(page,{mode:'handheld'});await cameraFits(page);await page.locator('#camera-exit').click();await expect(page.locator('#camera-view')).toBeHidden();await expect(page.locator('#camera-toggle')).toBeFocused();expect(await page.evaluate(()=>window.__cameraStops)).toBe(1);
});
test('a lost camera stream restores normal controls and cannot leave a frozen aiming view',async({page})=>{
 await cameraMock(page);await open(page);await page.locator('#camera-toggle').click();await expect(page.locator('#camera-view')).toBeVisible();await expect(page.locator('#capture-alignment')).toBeDisabled();await page.evaluate(()=>window.__cameraTrack.dispatchEvent(new Event('ended')));await expect(page.locator('#camera-view')).toBeHidden();await expect(page.locator('#camera-status')).toContainText('Camera stream ended');await expect(page.locator('#alignment-actions-home #capture-alignment')).toBeDisabled();
});
test('map follow has a separate visible control, explains lost readings, and needs real alignment',async({page})=>{
 await open(page);await page.locator('[data-nav-section=objects]').click();await page.locator('#atlas-card').evaluate(el=>el.open=true);await expect(page.locator('#atlas-follow')).toBeVisible();await expect(page.locator('#atlas-follow')).toBeDisabled();await expect(page.locator('#atlas-follow-state')).toContainText('compass alone');await expect(page.locator('#atlas-live-badge')).toContainText('LIVE TIME');await page.locator('.atlas-follow-guide>summary').click();await expect(page.locator('.atlas-follow-guide')).toContainText('indoor');
 await page.locator('#atlas-align').click();await page.locator('[data-nav-section=pointing]').click();await page.locator('#enable-sensors').click();await feed(page,{mode:'handheld'});await page.locator('#capture-alignment').click();await page.locator('[data-nav-section=objects]').click();await page.locator('#atlas-card').evaluate(el=>el.open=true);await expect(page.locator('#atlas-follow')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#atlas-follow')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#atlas-follow-state')).toContainText('Following your aligned phone');await page.evaluate(()=>clearInterval(window.__testSensorTimer));await page.clock.runFor(2000);await expect(page.locator('#atlas-follow')).toBeEnabled();await expect(page.locator('#atlas-follow')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#atlas-card')).toHaveAttribute('data-phone-follow','paused');await expect(page.locator('#atlas-follow-state')).toContainText('Resumes automatically');await expect(page.locator('#atlas-direction')).toHaveText('Follow paused · last map view');await expect(page.locator('#finder-arrows')).toBeHidden();
 await page.evaluate(()=>{const e=new Event('deviceorientationabsolute');Object.assign(e,window.__testSensorValues);window.dispatchEvent(e);});await expect(page.locator('#atlas-card')).toHaveAttribute('data-phone-follow','following');await expect(page.locator('#atlas-follow')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#finder-arrows')).toBeHidden();
 await page.clock.runFor(2000);await page.locator('#atlas-follow').click();await expect(page.locator('#atlas-follow')).toHaveAttribute('aria-pressed','false');await page.evaluate(()=>{const e=new Event('deviceorientationabsolute');Object.assign(e,window.__testSensorValues);window.dispatchEvent(e);});await expect(page.locator('#atlas-follow')).toHaveAttribute('aria-pressed','false');
});

for(const mode of ['handheld','mounted'])test(`phone follow stays enabled during ${mode} movement with arrows following fresh smooth samples`,async({page})=>{
 await open(page);if(mode==='mounted'){await page.locator('#pointing-mode').selectOption('mounted');await page.locator('#mount-confirm').check();}await page.locator('#enable-sensors').click();await feed(page,{mode});await page.locator('#capture-alignment').click();await page.locator('[data-nav-section=objects]').click();await page.locator('#atlas-card').evaluate(el=>el.open=true);await expect(page.locator('#atlas-follow')).toHaveAttribute('aria-pressed','true');await page.clock.runFor(50);await expect(page.locator('#sky-canvas')).toHaveAttribute('data-ready','true');const before=await page.locator('#sky-canvas').getAttribute('data-azimuth');await page.evaluate(()=>{clearInterval(window.__testSensorTimer);window.__motionBase={...window.__testSensorValues};});
 for(let n=1;n<=16;n++){
  await page.evaluate(n=>{window.__testSensorValues={...window.__motionBase,alpha:window.__motionBase.alpha-n*2};const e=new Event('deviceorientationabsolute');Object.assign(e,window.__testSensorValues);window.dispatchEvent(e);},n);await page.clock.runFor(50);await expect(page.locator('#atlas-follow')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#atlas-card')).toHaveAttribute('data-phone-follow','following');
 }
 const after=await page.locator('#sky-canvas').getAttribute('data-azimuth');expect(Math.abs(((Number(after)-Number(before)+540)%360)-180)).toBeGreaterThan(25);await expect(page.locator('#guidance')).not.toContainText('Move smoothly');await expect(page.locator('#finder-arrows')).not.toHaveAttribute('hidden');
 const last=await page.locator('#sky-canvas').getAttribute('data-azimuth');await page.clock.runFor(2000);await expect(page.locator('#atlas-card')).toHaveAttribute('data-phone-follow','paused');await expect(page.locator('#sky-canvas')).toHaveAttribute('data-azimuth',last);await expect(page.locator('#measured-direction')).toHaveText('No measured direction available.');
 await page.evaluate(()=>{const e=new Event('deviceorientationabsolute');Object.assign(e,window.__testSensorValues);window.dispatchEvent(e);});await expect(page.locator('#atlas-card')).toHaveAttribute('data-phone-follow','following');await expect(page.locator('#atlas-follow')).toHaveAttribute('aria-pressed','true');
 await page.evaluate(()=>{const e=new Event('deviceorientationabsolute');Object.assign(e,{absolute:true,alpha:null,beta:90,gamma:0});window.dispatchEvent(e);});await expect(page.locator('#atlas-follow')).toHaveAttribute('aria-pressed','false');await expect(page.locator('#atlas-follow')).toBeDisabled();await expect(page.locator('#atlas-follow-state')).toContainText('Repeat alignment');
 await page.evaluate(()=>{const e=new Event('deviceorientationabsolute');Object.assign(e,window.__testSensorValues);window.dispatchEvent(e);});await expect(page.locator('#atlas-follow')).toBeDisabled();
});
test('optional vibration uses aligned distance, pauses on stale readings, and stops on toggle or navigation',async({page})=>{
 await page.addInitScript(()=>{window.__vibrations=[];Object.defineProperty(navigator,'vibrate',{configurable:true,value:pattern=>{window.__vibrations.push(pattern);return true;}});});
 await open(page);await page.locator('#enable-sensors').click();await feed(page,{mode:'handheld'});await page.locator('#capture-alignment').click();await expect(page.locator('#finder-view')).toBeVisible();await page.clock.runFor(1000);await expect(page.locator('#finder-vibration')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#vibration-status')).toContainText('coarse estimate');expect(await page.evaluate(()=>window.__vibrations.some(p=>Array.isArray(p)&&p.length===3))).toBe(true);
 await page.evaluate(()=>clearInterval(window.__testSensorTimer));await page.clock.runFor(2000);await expect(page.locator('#vibration-status')).toContainText('paused');const count=await page.evaluate(()=>window.__vibrations.length);await page.clock.runFor(5000);expect(await page.evaluate(()=>window.__vibrations.length)).toBe(count);
 await page.locator('#finder-vibration').click();await expect(page.locator('#finder-vibration')).toHaveAttribute('aria-pressed','false');await expect(page.locator('#vibration-status')).toContainText('off');await page.locator('[data-nav-section=objects]').click();await page.clock.runFor(1000);expect(await page.evaluate(()=>window.__vibrations.length)).toBe(count);
});
for(const mode of ['handheld','mounted'])test(`${mode} target picker keeps one-target alignment and vibration guides while moving`,async({page})=>{
 await page.addInitScript(()=>{window.__vibrations=[];Object.defineProperty(navigator,'vibrate',{configurable:true,value:p=>{window.__vibrations.push(p);return true;}});});
 await open(page);if(mode==='mounted'){await page.locator('#pointing-mode').selectOption('mounted');await page.locator('#mount-confirm').check();}await page.locator('#enable-sensors').click();await feed(page,{mode});await page.locator('#capture-alignment').click();await expect(page.locator('#finder-view')).toBeVisible();await expect(page.locator('#finder-mode-hint')).toContainText(mode==='handheld'?'rear camera':'top edge');
 await page.locator('#finder-target-picker>summary').click();await page.locator('#finder-target-search').fill('Polaris');await page.locator('#finder-target-results button[data-target=Polaris]').click();await expect(page.locator('#finder-name')).toHaveText('Polaris');await expect(page.locator('#finder-session')).toContainText('ONE-TARGET BASIC');await expect(page.locator('#finder-vibration')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#finder-target-picker')).not.toHaveAttribute('open');
 await page.evaluate(async mode=>{clearInterval(window.__testSensorTimer);window.__travelStart={...window.__testSensorValues};const {catalogue}=await import('/prototype/catalogue.js');const {position}=await import('/prototype/positions.js');const p=position(window.Astronomy,catalogue.find(o=>o.id==='Polaris'),new Date());const desiredAlpha=-(p.az+23);window.__travelEnd={alpha:window.__travelStart.alpha+((desiredAlpha-window.__travelStart.alpha+540)%360)-180,beta:(mode==='mounted'?0:90)+p.alt};window.__vibrations=[];},mode);
 for(let step=1;step<=60;step++){
  await page.evaluate(step=>{const t=step/60;window.__testSensorValues={absolute:true,alpha:window.__travelStart.alpha+(window.__travelEnd.alpha-window.__travelStart.alpha)*t,beta:window.__travelStart.beta+(window.__travelEnd.beta-window.__travelStart.beta)*t,gamma:0};const e=new Event('deviceorientationabsolute');Object.assign(e,window.__testSensorValues);window.dispatchEvent(e);},step);await page.clock.runFor(100);if(step===30)expect(await page.evaluate(()=>window.__vibrations.some(p=>typeof p==='number'&&p>0))).toBe(true);
 }
 await page.evaluate(()=>{window.__testSensorTimer=setInterval(()=>{const e=new Event('deviceorientationabsolute');Object.assign(e,window.__testSensorValues);window.dispatchEvent(e);},50);});await page.clock.runFor(1800);await expect(page.locator('#finder-arrows')).toBeVisible();await expect(page.locator('#vibration-status')).toContainText('not a lock');expect(await page.evaluate(()=>window.__vibrations.some(p=>Array.isArray(p)))).toBe(true);await expect(page.locator('#alignment-feedback')).toContainText('Basic one-target guidance');
 await page.locator('#finder-vibration').click();const count=await page.evaluate(()=>window.__vibrations.length);await page.clock.runFor(2000);expect(await page.evaluate(()=>window.__vibrations.length)).toBe(count);await page.locator('[data-nav-section=objects]').click();await expect(page.locator('#finder-vibration')).toHaveAttribute('aria-pressed','false');
});
test('Ready check takes an aligned phone straight to target selection without resetting alignment',async({page})=>{
 await open(page);await page.locator('#enable-sensors').click();await feed(page,{mode:'handheld'});await page.locator('#capture-alignment').click();await page.locator('#ready-check>summary').click();await page.locator('#ready-purpose').selectOption('handheld');await expect(page.locator('[data-ready-action=alignment]')).toHaveText('Find a target');await page.locator('[data-ready-action=alignment]').click();await expect(page.locator('#finder-view')).toBeVisible();await expect(page.locator('#finder-target-picker')).toHaveAttribute('open');await expect(page.locator('#finder-target-search')).toBeFocused();await expect(page.locator('#finder-session')).toContainText('ONE-TARGET BASIC');await expect(page.locator('#alignment-feedback')).toContainText('Basic one-target guidance');
 await page.evaluate(()=>clearInterval(window.__testSensorTimer));await page.clock.runFor(2000);await expect(page.locator('#ready-summary')).toContainText('Alignment retained');await expect(page.locator('[data-ready-action=alignment]')).toHaveText('Resume sensor readings');await page.locator('[data-ready-action=alignment]').click();await expect(page.locator('#sensor-status')).toBeVisible();await expect(page.locator('#alignment-feedback')).toContainText('Basic one-target guidance');await expect(page.locator('#finder-session')).toContainText('ALIGNMENT RETAINED');
});

test('sensor permission survives Home and returns to alignment without choosing everything again',async({page})=>{
 await open(page);await page.locator('#enable-sensors').click();await page.locator('#alignment-target').selectOption('Polaris');await feed(page,{mode:'handheld'});
 await expect(page.locator('#pointing-next')).toHaveText('Next · centre and record one bright object');
 await (await headerControl(page,'#app-header [data-app-view=home]')).click();await page.clock.runFor(500);
 await expect(page.locator('#observing-session')).toBeVisible();await expect(page.locator('#observing-session-status')).toContainText('Sensors are on');
 await page.locator('#observing-session-next').click();await expect(page.locator('#walkthrough-view')).toBeVisible();await expect(page.locator('#alignment-target')).toHaveValue('Polaris');await expect(page.locator('#object-confirm')).toBeChecked();await expect(page.locator('#enable-sensors')).toBeDisabled();
 await page.locator('[data-nav-section=finder]').click();await expect(page.locator('#finder-state-title')).toHaveText('Sensors are on · align one object');await expect(page.locator('#finder-arrows')).toBeHidden();
});

for(const mode of ['handheld','mounted'])test(`${mode} alignment opens live guidance and survives internal Home and Forecast visits`,async({page})=>{
 await page.route('https://api.open-meteo.com/**',route=>route.abort());
 await open(page);if(mode==='mounted'){await page.locator('#pointing-mode').selectOption('mounted');await page.locator('#mount-confirm').check();}
 await page.locator('#enable-sensors').click();await page.locator('#alignment-target').selectOption('Polaris');await feed(page,{mode});await page.locator('#capture-alignment').click();
 await expect(page.locator('#finder-view')).toBeVisible();await expect(page.locator('#finder-arrows')).toBeVisible();await expect(page.locator('#atlas-follow')).toHaveAttribute('aria-pressed','true');const target=await page.locator('#finder-name').textContent();
 await (await headerControl(page,'#app-header [data-app-view=home]')).click();await page.clock.runFor(500);await expect(page.locator('#observing-session-status')).toContainText('alignment is retained');
 await (await headerControl(page,'#nav-to-forecast')).click();await page.clock.runFor(500);await expect(page.locator('#forecast-view')).toBeVisible();
 await (await headerControl(page,'#app-header [data-app-view=home]')).click();await page.locator('#observing-session-next').click();await expect(page.locator('#finder-view')).toBeVisible();await expect(page.locator('#finder-session')).toContainText('ONE-TARGET BASIC');await expect(page.locator('#finder-name')).toHaveText(target);await expect(page.locator('#finder-arrows')).toBeVisible();
 await page.locator('#finder-sky').click();await expect(page.locator('#home-sky-canvas')).toBeVisible();await expect(page.locator('#home-atlas-follow')).toHaveAttribute('aria-pressed','true');
 await (await headerControl(page,'#app-header [data-app-view=home]')).click();await page.locator('#observing-session-stop').click();await expect(page.locator('#observing-session')).toBeHidden();await (await headerControl(page,'#launch')).click();await page.locator('[data-nav-section=objects]').click();await page.locator('[data-nav-section=pointing]').click();await expect(page.locator('#sensor-status')).toHaveText('Sensors off');
});

test('alignment replaces an unsuitable old destination and explains below-horizon pauses honestly',async({page})=>{
 await open(page);await page.locator('[data-nav-section=objects]').click();
 const below=await page.evaluate(async()=>{const {catalogue}=await import('/prototype/catalogue.js');const {position}=await import('/prototype/positions.js');const {skyVector,angle}=await import('/prototype/alignment.js');const sun=position(window.Astronomy,catalogue.find(o=>o.id==='Sun'),new Date());return catalogue.find(o=>{const p=position(window.Astronomy,o,new Date());return o.id!=='Sun'&&p.alt< -10&&angle(skyVector(p),skyVector(sun))>=30;}).id;});
 await page.locator('#search').fill(below);await page.locator(`#objects button[data-id='${below}']`).click();
 await page.locator('[data-nav-section=pointing]').click();await page.locator('#enable-sensors').click();await page.locator('#alignment-target').selectOption('Polaris');await feed(page,{mode:'handheld'});await page.locator('#capture-alignment').click();await expect(page.locator('#finder-name')).toHaveText('Polaris');await expect(page.locator('#finder-arrows')).toBeVisible();await expect(page.locator('#guidance-transition-status')).toContainText('previous target is not suitable');
 await page.locator('[data-nav-section=objects]').click();await page.locator('#search').fill(below);await page.locator(`#objects button[data-id='${below}']`).click();await page.locator('#find-selected').click();await expect(page.locator('#finder-view')).toBeVisible();await expect(page.locator('#finder-state-title')).toHaveText('That target is below your horizon');await expect(page.locator('#guidance-transition-status')).toBeHidden();await expect(page.locator('#finder-session')).toContainText('ALIGNMENT RETAINED');await expect(page.locator('#finder-arrows')).toBeHidden();
 await page.locator('#finder-recovery [data-help-action=pick-target]').click();await page.locator('#finder-target-search').fill('Polaris');await page.locator('#finder-target-results button[data-target=Polaris]').click();await expect(page.locator('#finder-arrows')).toBeVisible();await expect(page.locator('#finder-session')).toContainText('ONE-TARGET BASIC');
});

test('vibration off survives target changes, internal visits and a fresh alignment after reload',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(navigator,'vibrate',{configurable:true,value:()=>true}));
 await open(page);await page.locator('#enable-sensors').click();await feed(page,{mode:'handheld'});await page.locator('#capture-alignment').click();await expect(page.locator('#finder-vibration')).toHaveAttribute('aria-pressed','true');await page.locator('#finder-vibration').click();
 await page.locator('#finder-target-picker>summary').click();await page.locator('#finder-target-search').fill('Polaris');await page.locator('#finder-target-results button[data-target=Polaris]').click();await expect(page.locator('#finder-vibration')).toHaveAttribute('aria-pressed','false');
 await (await headerControl(page,'#app-header [data-app-view=home]')).click();await page.locator('#observing-session-next').click();await expect(page.locator('#finder-vibration')).toHaveAttribute('aria-pressed','false');
 await page.reload();await (await headerControl(page,'#launch')).click();await page.locator('[data-nav-section=objects]').click();await page.locator('[data-nav-section=pointing]').click();await page.locator('#location-present').check();await expect(page.locator('#guidance-vibration-auto')).not.toBeChecked();await expect(page.locator('#sensor-status')).toHaveText('Sensors off');await page.locator('#enable-sensors').click();await feed(page,{mode:'handheld'});await page.locator('#capture-alignment').click();await expect(page.locator('#finder-view')).toBeVisible();await expect(page.locator('#finder-vibration')).toHaveAttribute('aria-pressed','false');
});

test('actually hiding the app clears alignment and cannot restore saved or old pointing',async({page})=>{
 await open(page);await page.locator('#enable-sensors').click();await feed(page,{mode:'handheld'});await page.locator('#capture-alignment').click();await expect(page.locator('#finder-arrows')).toBeVisible();
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));});
 await expect(page.locator('#finder-arrows')).toBeHidden();await expect(page.locator('#atlas-follow')).toBeDisabled();await page.locator('[data-nav-section=pointing]').click();await expect(page.locator('#sensor-status')).toHaveText('Sensors off');await expect(page.locator('#alignment-feedback')).toContainText('App was hidden');await expect(page.locator('#capture-alignment')).toBeDisabled();
});

test('live pulse toggle and setup preference share one enabled state without losing alignment',async({page})=>{
 await page.addInitScript(()=>{window.__pulseCalls=[];Object.defineProperty(navigator,'vibrate',{configurable:true,value:p=>{window.__pulseCalls.push(p);return true;}});});
 await open(page);await page.locator('#enable-sensors').click();await feed(page,{mode:'handheld'});await page.locator('#capture-alignment').click();await expect(page.locator('#finder-vibration-quick')).toHaveAttribute('aria-pressed','true');
 await page.locator('#finder-vibration-quick').click();await expect(page.locator('#finder-vibration')).toHaveAttribute('aria-pressed','false');await expect(page.locator('#vibration-window-status')).toContainText('off');
 await page.locator('[data-nav-section=pointing]').click();await expect(page.locator('#guidance-vibration-auto')).not.toBeChecked();await page.locator('#guidance-vibration-auto').check();await expect(page.locator('#finder-vibration')).toHaveAttribute('aria-pressed','true');
 await page.locator('#pointing-return-target').click();await expect(page.locator('#finder-vibration-quick')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#vibration-window-status')).toContainText('Pulses requested');await expect(page.locator('#finder-session')).toContainText('ONE-TARGET BASIC');await expect(page.locator('#finder-arrows')).toBeVisible();
});
test('Test pulse checks the phone without alignment and leaves an explicit off preference off',async({page})=>{
 await page.addInitScript(()=>{localStorage.setItem('dvsky:vibration:auto:v1','off');window.__pulseCalls=[];Object.defineProperty(navigator,'vibrate',{configurable:true,value:p=>{window.__pulseCalls.push(p);return true;}});});
 await open(page);await page.locator('[data-nav-section=finder]').click();await page.locator('#finder-vibration-test').click();await expect(page.locator('#vibration-test-status')).toContainText('cannot confirm you felt');await expect(page.locator('#vibration-window-status')).toContainText('not target guidance');expect(await page.evaluate(()=>window.__pulseCalls)).toEqual([[160,100,160]]);
 await page.clock.runFor(600);await expect(page.locator('#finder-vibration-quick')).toHaveAttribute('aria-pressed','false');await expect(page.locator('#finder-arrows')).toHaveAttribute('hidden');expect(await page.evaluate(()=>localStorage.getItem('dvsky:vibration:auto:v1'))).toBe('off');await page.locator('#vibration-phone-checks').click();await expect(page.locator('#vibration-help')).toHaveAttribute('open');await expect(page.locator('#vibration-help')).toContainText('Do Not Disturb');
});
test('refused vibration is visible in the live window and Test pulse retries without realignment',async({page})=>{
 await page.addInitScript(()=>{window.__pulseCalls=[];window.__pulseAllowed=false;Object.defineProperty(navigator,'vibrate',{configurable:true,value:p=>{window.__pulseCalls.push(p);return window.__pulseAllowed;}});});
 await open(page);await page.locator('#enable-sensors').click();await feed(page,{mode:'handheld'});await page.locator('#capture-alignment').click();await expect(page.locator('#vibration-window-status')).toContainText('blocked');await expect(page.locator('#finder-arrows')).toBeVisible();const calls=await page.evaluate(()=>window.__pulseCalls.length);await page.clock.runFor(2000);expect(await page.evaluate(()=>window.__pulseCalls.length)).toBe(calls);
 await page.evaluate(()=>window.__pulseAllowed=true);await page.locator('#finder-vibration-test').click();await expect(page.locator('#vibration-test-status')).toContainText('Two test pulses requested');await page.clock.runFor(600);await expect(page.locator('#vibration-window-status')).toContainText('Pulses requested');await expect(page.locator('#finder-session')).toContainText('ONE-TARGET BASIC');await expect(page.locator('#finder-arrows')).toBeVisible();expect(await page.evaluate(()=>window.__pulseCalls.some(p=>Array.isArray(p)&&p[0]===160))).toBe(true);
});
test('unsupported vibration is explicit while real direction arrows remain usable',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(navigator,'vibrate',{configurable:true,value:undefined}));await open(page);await page.locator('#enable-sensors').click();await feed(page,{mode:'handheld'});await page.locator('#capture-alignment').click();await expect(page.locator('#finder-arrows')).toBeVisible();await expect(page.locator('#finder-vibration-quick')).toBeDisabled();await expect(page.locator('#finder-vibration-test')).toBeDisabled();await expect(page.locator('#vibration-window-status')).toContainText('unavailable in this browser');
});


test('pulse feel slider changes Test pulse length and survives reload without enabling guidance',async({page})=>{
 await page.addInitScript(()=>{window.__pulseCalls=[];Object.defineProperty(navigator,'vibrate',{configurable:true,value:p=>{window.__pulseCalls.push(p);return true;}});});
 await open(page);await page.locator('#enable-sensors').click();await feed(page,{mode:'handheld'});await page.locator('#capture-alignment').click();await page.locator('#finder-vibration-quick').click();await page.locator('#vibration-intensity-panel>summary').click();const slider=page.locator('#vibration-intensity');await slider.focus();const count=await page.evaluate(()=>window.__pulseCalls.length);await slider.press('End');await expect(slider).toHaveValue('5');await expect(page.locator('#vibration-intensity-value')).toHaveText('Strong');expect(await page.evaluate(()=>window.__pulseCalls.length)).toBe(count);
 await page.locator('#finder-vibration-test').click();expect(await page.evaluate(()=>window.__pulseCalls.at(-1))).toEqual([320,100,320]);await page.clock.runFor(500);await expect(page.locator('#finder-vibration-test')).toBeDisabled();await page.clock.runFor(300);await expect(page.locator('#finder-vibration-test')).toBeEnabled();await expect(page.locator('#finder-vibration-quick')).toHaveAttribute('aria-pressed','false');
 await page.reload();await (await headerControl(page,'#launch')).click();await page.locator('[data-nav-section=objects]').click();await page.locator('[data-nav-section=finder]').click();await page.locator('#vibration-intensity-panel>summary').click();await expect(slider).toHaveValue('5');await expect(page.locator('#vibration-intensity-value')).toHaveText('Strong');await expect(page.locator('#finder-vibration-quick')).toHaveAttribute('aria-pressed','false');expect(await page.evaluate(()=>window.__pulseCalls.length)).toBe(0);
});
test('pulse feel changes subsequent safe guidance without changing alignment or double-pulse pauses',async({page})=>{
 await page.addInitScript(()=>{window.__pulseCalls=[];Object.defineProperty(navigator,'vibrate',{configurable:true,value:p=>{window.__pulseCalls.push(p);return true;}});});await open(page);await page.locator('#enable-sensors').click();await feed(page,{mode:'handheld'});await page.locator('#capture-alignment').click();const before=await page.evaluate(()=>window.__pulseCalls.filter(Array.isArray).at(-1));await page.locator('#vibration-intensity-panel>summary').click();await page.locator('#vibration-intensity').focus();await page.locator('#vibration-intensity').press('End');await page.clock.runFor(1600);const after=await page.evaluate(()=>window.__pulseCalls.filter(Array.isArray).at(-1));expect(after[0]).toBeGreaterThan(before[0]);expect(after[1]).toBe(before[1]);await expect(page.locator('#finder-arrows')).toBeVisible();await expect(page.locator('#finder-session')).toContainText('ONE-TARGET BASIC');
});

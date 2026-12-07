import {test} from 'node:test';import assert from 'node:assert/strict';
import {exportPersonalBackup,parsePersonalBackup,restorePersonalBackup,BACKUP_FORMAT,LOCATION_KEY} from '../prototype/personal-backup.js';
import {SIGHTINGS_KEY,SIGHTINGS_FORMAT} from '../prototype/sightings-store.js';import {KIT_KEY} from '../prototype/kit-store.js';import {defaultKit} from '../prototype/eyepieces.js';
const allowed=new Set(['Saturn','Moon']);
const record=(id='one')=>({id,objectId:'Saturn',observedAt:'2026-11-01T03:30:00.000Z',zone:'UTC',site:{label:'Observing site',latitude:50.68,longitude:-114.25,confirmed:true},eyepiece:{id:'wide20',name:'20 mm',mm:20,power:60},weather:{source:'Open-Meteo',kind:'forecast',downloadedAt:'2026-11-01T03:00:00.000Z',validLocalTime:'2026-11-01T03:00',zone:'UTC',latitude:50.68,longitude:-114.25,offline:false,cached:false,cloudCoverPct:10,temperatureC:-1,windSpeedKmh:8,windGustKmh:12,humidityPct:60,dewPointC:-5,precipitationProbabilityPct:0}});
function memory(){const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value),removeItem:key=>data.delete(key),data};}
const saveSightings=(s,records)=>s.setItem(SIGHTINGS_KEY,JSON.stringify({format:SIGHTINGS_FORMAT,version:2,records}));
function source(){const s=memory();saveSightings(s,[record()]);s.setItem(KIT_KEY,JSON.stringify({...defaultKit(),version:3}));s.setItem(LOCATION_KEY,JSON.stringify({latitude:-23.7,longitude:133.88,height:600,label:'Alice Springs',accuracy:5,clockTimezone:'Australia/Darwin',source:'geolocation',physicalConfirmed:true}));s.setItem('dvsky:night:v1','on');s.setItem('dvsky:discovery:v1','surprise');s.setItem('dvsky:mission-duration:v1','15');s.setItem('dvsky:weather:v5','weather cache');s.setItem('unrelated:secret','do not copy');return s;}
test('full backup preserves records, weather, kit, location and preferences but never unrelated data or live state',()=>{
 const s=source(),before=new Map(s.data),raw=exportPersonalBackup(s,allowed,new Date('2026-12-07T12:00Z')),b=parsePersonalBackup(raw,allowed);assert.deepEqual(b.sightings,[record()]);assert.equal(b.kit.eyepieces.length,3);assert.equal(b.kit.barlows[0].factor,2);assert.equal(b.site.label,'Alice Springs');assert.equal(b.site.physicalConfirmed,false);assert.equal(b.site.source,'saved');assert.equal(b.preferences['dvsky:night:v1'],'on');assert.ok(!raw.includes('weather cache'));assert.ok(!raw.includes('do not copy'));assert.deepEqual(s.data,before);
});
test('restore merges matching IDs, preserves better later observations and loads settings on a new device',()=>{
 const raw=exportPersonalBackup(source(),allowed),s=memory();saveSightings(s,[record(),{...record('two'),observedAt:'2026-11-01T03:31:00.000Z'}]);s.setItem('dvsky:fitted-eyepiece:v1','old selection');s.setItem('dvsky:weather:v5','new local cache');s.setItem('dvsky:screen-awake:v1','off');assert.deepEqual(restorePersonalBackup(raw,s,allowed),{added:0,total:2});assert.equal(JSON.parse(s.getItem(SIGHTINGS_KEY)).records.length,2);assert.equal(s.getItem('dvsky:night:v1'),'on');assert.equal(s.getItem('dvsky:screen-awake:v1'),null);assert.equal(s.getItem('dvsky:fitted-eyepiece:v1'),null);assert.equal(s.getItem('dvsky:weather:v5'),'new local cache');assert.equal(JSON.parse(s.getItem(LOCATION_KEY)).physicalConfirmed,false);assert.deepEqual(restorePersonalBackup(raw,s,allowed),{added:0,total:2});
 const fresh=memory();assert.deepEqual(restorePersonalBackup(raw,fresh,allowed),{added:1,total:1});assert.equal(JSON.parse(fresh.getItem(KIT_KEY)).version,3);
});
test('bad files, unknown preferences, invalid coordinates and conflicting sightings never change storage',()=>{
 const s=source(),before=new Map(s.data),b=JSON.parse(exportPersonalBackup(s,allowed));
 for(const raw of ['{bad',JSON.stringify({...b,version:99}),JSON.stringify({...b,site:{...b.site,latitude:100}}),JSON.stringify({...b,preferences:{'other:token':'x'}}),JSON.stringify({...b,sightings:[{...record(),eyepiece:null}]})]){assert.throws(()=>restorePersonalBackup(raw,s,allowed));assert.deepEqual(s.data,before);}
});
test('a failed write rolls all earlier writes back, including deleted keys',()=>{
 const s=source(),before=new Map(s.data),raw=exportPersonalBackup(s,allowed),set=s.setItem;let failed=false;s.setItem=(key,value)=>{if(key===LOCATION_KEY&&!failed){failed=true;throw Error('Storage full');}return set(key,value);};assert.throws(()=>restorePersonalBackup(raw,s,allowed),/Previous data was kept/);assert.deepEqual(s.data,before);
});
test('default-only devices export a real starter kit and no invented sightings or GPS fix',()=>{
 const b=parsePersonalBackup(exportPersonalBackup(memory(),allowed),allowed);assert.equal(b.site,null);assert.deepEqual(b.sightings,[]);assert.deepEqual(b.preferences,{});assert.deepEqual(b.kit,defaultKit());
});
test('unreadable existing sightings are never silently replaced and inaccessible storage is reported',()=>{
 const s=memory(),raw=exportPersonalBackup(source(),allowed);s.setItem(SIGHTINGS_KEY,'{broken');assert.throws(()=>restorePersonalBackup(raw,s,allowed),/recovery copy/);assert.equal(s.getItem(SIGHTINGS_KEY),'{broken');assert.throws(()=>exportPersonalBackup({getItem(){throw Error('Blocked');}},allowed),/could not be created/);assert.equal(JSON.parse(raw).format,BACKUP_FORMAT);
});

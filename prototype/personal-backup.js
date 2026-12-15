import {defaultKit} from './eyepieces.js?v=catalogue-1';
import {migrateKit,KIT_KEY,KIT_VERSION} from './kit-store.js';
import {parseSightings,SIGHTINGS_KEY,SIGHTINGS_FORMAT} from './sightings-store.js?v=seen-1';

export const BACKUP_FORMAT='barker-after-dark-backup',BACKUP_LIMIT=12*1024*1024;
export const LOCATION_KEY='dvsky:observing-location:v1';
const onOff=['on','off'],modes=['browse','handheld','mounted'];
export const PREFERENCES=Object.freeze({
 'dvsky:night:v1':onOff,'dvsky:discovery:v1':['surprise','reveal'],
 'dvsky:experience:v1':modes,'dvsky:ready-purpose:v1':modes,
 'dvsky:location:auto:v1':onOff,'dvsky:compass:auto:v2':onOff,'dvsky:screen-awake:v1':onOff,
 'dvsky:vibration:auto:v1':onOff,'dvsky:vibration:level:v1':['1','2','3','4','5'],
 'dvsky:sightings:prefer-new:v1':onOff,
 'dvsky:atlas:layers:v1':value=>{try{if(typeof value!=='string'||value.length>300)return false;const s=JSON.parse(value);return !!s&&Object.keys(s).length===6&&['off','horizon','equatorial'].includes(s.grid)&&['ecliptic','boundaries','milky','path'].every(k=>typeof s[k]==='boolean')&&Number.isFinite(s.magnitude)&&s.magnitude>=2&&s.magnitude<=8;}catch{return false;}},
 'dvsky:mission-duration:v1':value=>typeof value==='string'&&/^[1-9]\d{0,2}$/.test(value)&&Number(value)<=719
});
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function preference(key,value){const rule=PREFERENCES[key];if(!Object.hasOwn(PREFERENCES,key)||!(typeof rule==='function'?rule(value):rule.includes(value)))throw Error('Invalid or unsupported preference in the backup. Nothing was changed.');return value;}
function site(value){
 if(value===null)return null;
 if(!object(value)||!Number.isFinite(value.latitude)||Math.abs(value.latitude)>90||!Number.isFinite(value.longitude)||Math.abs(value.longitude)>180||!Number.isFinite(value.height)||value.height< -500||value.height>10000||typeof value.label!=='string'||!value.label.trim()||value.label.length>120||typeof value.clockTimezone!=='string'||value.clockTimezone.length>100)throw Error('Invalid saved location. Nothing was changed.');
 try{new Intl.DateTimeFormat('en',{timeZone:value.clockTimezone});}catch{throw Error('Invalid saved location timezone. Nothing was changed.');}
 if(value.accuracy!==null&&value.accuracy!==undefined&&(!Number.isFinite(value.accuracy)||value.accuracy<0||value.accuracy>1e8))throw Error('Invalid location accuracy. Nothing was changed.');
 return {latitude:value.latitude,longitude:value.longitude,height:value.height,label:value.label,clockTimezone:value.clockTimezone,accuracy:value.accuracy??null,source:'saved',physicalConfirmed:false};
}
const sightings=(records,allowedIds)=>parseSightings(JSON.stringify({format:SIGHTINGS_FORMAT,version:2,records}),allowedIds);
function readJSON(storage,key){const raw=storage.getItem(key);if(raw===null)return null;try{return JSON.parse(raw);}catch{throw Error('Saved app data could not be read. Keep this phone and use the sightings recovery export if needed.');}}
function readSightings(storage,allowedIds){const raw=storage.getItem(SIGHTINGS_KEY);return raw===null?[]:parseSightings(raw,allowedIds);}
export function exportPersonalBackup(storage,allowedIds,now=new Date()){
 let savedSite,kit,records,preferences={};
 try{savedSite=site(readJSON(storage,LOCATION_KEY));const value=readJSON(storage,KIT_KEY);kit=value===null?defaultKit():migrateKit(value);records=readSightings(storage,allowedIds);for(const key of Object.keys(PREFERENCES)){const value=storage.getItem(key);if(value!==null)preferences[key]=preference(key,value);}}catch(e){throw Error('Full backup could not be created: '+e.message);}
 const result={format:BACKUP_FORMAT,version:1,createdAt:now.toISOString(),site:savedSite,kit:{...kit,version:KIT_VERSION},sightings:records,preferences};
 const raw=JSON.stringify(result,null,2);if(raw.length>BACKUP_LIMIT)throw Error('The full backup exceeds 12 MB. Use the separate sightings export.');return raw;
}
export function parsePersonalBackup(raw,allowedIds){
 if(typeof raw!=='string'||raw.length>BACKUP_LIMIT)throw Error('Choose a full backup JSON file smaller than 12 MB.');
 let value;try{value=JSON.parse(raw);}catch{throw Error('This is not a valid JSON file. Nothing was changed.');}
 if(!object(value)||value.format!==BACKUP_FORMAT||value.version!==1)throw Error('Choose a Barker After Dark full backup (version 1). Sightings-only backups restore in Things I’ve seen.');
 if(typeof value.createdAt!=='string'||!Number.isFinite(Date.parse(value.createdAt))||new Date(value.createdAt).toISOString()!==value.createdAt)throw Error('Invalid backup date. Nothing was changed.');
 if(!object(value.preferences)||!Array.isArray(value.sightings))throw Error('The backup is missing records or preferences. Nothing was changed.');
 const preferences={};for(const [key,item] of Object.entries(value.preferences))preferences[key]=preference(key,item);
 return {format:BACKUP_FORMAT,version:1,createdAt:value.createdAt,site:site(value.site),kit:migrateKit(value.kit),sightings:sightings(value.sightings,allowedIds),preferences};
}
export function restorePersonalBackup(raw,storage,allowedIds){
 const incoming=parsePersonalBackup(raw,allowedIds);let prior;
 try{prior=readSightings(storage,allowedIds);}catch{throw Error('Existing sightings could not be read. Download their recovery copy in Things I’ve seen before restoring. Nothing was changed.');}
 const records=new Map(prior.map(r=>[r.id,r]));let added=0;
 for(const record of incoming.sightings){const old=records.get(record.id);if(old&&JSON.stringify(old)!==JSON.stringify(record))throw Error('A sighting conflicts with an existing record. Nothing was changed. Keep both backup files.');if(!old){records.set(record.id,record);added++;}}
 if(records.size>10000)throw Error('The combined sightings exceed 10,000 records. Nothing was changed.');
 const changes=new Map([
  [SIGHTINGS_KEY,JSON.stringify({format:SIGHTINGS_FORMAT,version:2,records:[...records.values()]})],
  [KIT_KEY,JSON.stringify({...incoming.kit,version:KIT_VERSION})],
  [LOCATION_KEY,incoming.site===null?null:JSON.stringify({...incoming.site,savedAt:Date.now()})],
  ...Object.keys(PREFERENCES).map(key=>[key,incoming.preferences[key]??null]),
  // A saved selection is not proof of which eyepiece is physically fitted now.
  ['dvsky:fitted-eyepiece:v1',null]
 ]);
 const previous=new Map();try{for(const key of changes.keys())previous.set(key,storage.getItem(key));}catch{throw Error('Browser storage is unavailable. Nothing was changed.');}
 const touched=[];
 try{
  for(const [key,value] of changes){touched.push(key);if(value===null)storage.removeItem(key);else storage.setItem(key,value);if(storage.getItem(key)!==value)throw Error('Storage verification failed.');}
 }catch{
  let recovered=true;for(const key of touched.reverse()){try{const old=previous.get(key);if(old===null)storage.removeItem(key);else storage.setItem(key,old);if(storage.getItem(key)!==old)recovered=false;}catch{recovered=false;}}
  throw Error(recovered?'The browser could not save the restore. Previous data was kept. Check available storage and try again.':'The restore was interrupted and some settings could not be rolled back. Keep your backup file and old phone; do not clear either. Retry after fixing browser storage.');
 }
 return {added,total:records.size};
}

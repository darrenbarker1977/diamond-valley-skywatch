import {test} from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';
import {catalogue} from '../prototype/catalogue.js';import {objectPhotos} from '../prototype/object-photos-data.js';
const provenance=JSON.parse(readFileSync(new URL('../docs/reference-photos.json',import.meta.url),'utf8'));
test('every catalogue object has its own real photographic reference and complete source credits',()=>{
 assert.equal(catalogue.length,237);assert.equal(provenance.count,Object.keys(objectPhotos).length);assert.deepEqual(provenance.photos,objectPhotos);
 for(const object of catalogue){const photo=objectPhotos[object.id];assert.ok(photo,object.id);assert.equal(photo.path,'assets/reference/'+object.id+'.jpg');assert.ok(photo.credit&&photo.creditUrl&&photo.title,object.id+' credit');assert.equal(new URL(photo.creditUrl).protocol,'https:');assert.ok(!/artist|illustration|computer.simulated/i.test(photo.title),object.id+' photographic source');
  if(object.body){assert.equal(photo.kind,'spacecraft-photo');assert.ok(photo.nasaId);}else{assert.equal(photo.kind,'survey-photo');assert.ok(Math.abs(photo.raDeg-object.ra*15)<1e-6,object.id+' RA');assert.equal(photo.decDeg,object.dec,object.id+' declination');const url=new URL(photo.source);assert.equal(url.searchParams.get('hips'),'CDS/P/DSS2/color');assert.equal(url.searchParams.get('coordsys'),'icrs');assert.equal(Number(url.searchParams.get('ra')),photo.raDeg);assert.equal(Number(url.searchParams.get('dec')),photo.decDeg);}
 }
});
test('all self-hosted photo files match their recorded JPEG bytes and fit a small offline bundle',()=>{
 let bytes=0;for(const [id,photo]of Object.entries(objectPhotos)){const data=readFileSync(new URL('../'+photo.path,import.meta.url));assert.equal(data[0],255,id);assert.equal(data[1],216,id);assert.equal(data.length,photo.bytes,id);assert.equal(createHash('sha256').update(data).digest('hex'),photo.sha256,id);assert.ok(photo.width>=96&&photo.height>=96,id);bytes+=data.length;}
 assert.equal(bytes,provenance.totalBytes);assert.ok(bytes<10*1024*1024,'reference photos remain below 10 MiB');
});
test('the offline shell includes the full photo library and shared renderer',()=>{
 const worker=readFileSync(new URL('../service-worker.js',import.meta.url),'utf8');for(const photo of Object.values(objectPhotos))assert.ok(worker.includes(JSON.stringify(photo.path)),photo.path);for(const file of ['prototype/reference-photos.js','prototype/reference-photos.css','prototype/object-photos-data.js'])assert.ok(worker.includes(JSON.stringify(file)),file);
});

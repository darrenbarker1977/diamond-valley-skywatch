import test from 'node:test';
import assert from 'node:assert/strict';
import {flightRecord} from '../prototype/aircraft-record.js';
import {aircraftDirection,aircraftAge,rankAircraft} from '../prototype/aircraft-math.js';
const site={latitude:0,longitude:0,height:0,physicalConfirmed:true};
const north={hex:'abc123',lat:.1,lon:0,height:10000,age:0};
test('WGS84 bearings, horizon and dateline work at different observing locations',()=>{
 const n=aircraftDirection(site,north);assert.ok(n.alt>40&&n.alt<44);assert.equal(n.az,0);
 assert.ok(Math.abs(aircraftDirection(site,{...north,lat:0,lon:.1}).az-90)<.01);
 assert.ok(aircraftDirection(site,{...north,lat:10,height:1000}).alt<0);
 const p=aircraftDirection({...site,latitude:-24,longitude:179.99},{...north,lat:-24,lon:-179.99});assert.ok(p.az>89&&p.az<91);
 assert.equal(aircraftDirection(site,north,13),null);assert.equal(aircraftDirection(site,{...north,lat:NaN}),null);
});
test('age and actual sensor/location checks prevent invented or stale matches',()=>{
 const frame={serverNow:100000,snapshotAt:99000,aircraft:[north]},phone={ready:true,vector:aircraftDirection(site,north).vector};
 assert.equal(aircraftAge(frame,north,2),3);assert.equal(rankAircraft(site,frame,phone).length,1);
 assert.equal(rankAircraft(site,frame,phone,12).length,0);assert.equal(rankAircraft({...site,physicalConfirmed:false},frame,phone).length,0);
 assert.equal(rankAircraft(site,frame,{ready:false}).length,0);assert.equal(rankAircraft(site,frame,{ready:true,vector:[NaN,0,1]}).length,0);
 assert.equal(aircraftAge({...frame,snapshotAt:200000},north),Infinity);
});
test('short position projection follows reported motion and candidates rank by actual aim',()=>{
 const moving={...north,track:90,speed:200,vertical:5};assert.ok(aircraftDirection(site,moving,5).az>aircraftDirection(site,moving,0).az);
 const east={...north,hex:'def456',lat:0,lon:.1},frame={serverNow:1000,snapshotAt:1000,aircraft:[north,east]};assert.equal(rankAircraft(site,frame,{ready:true,vector:aircraftDirection(site,east).vector})[0].hex,'def456');
});
test('readable airports and reported types retain unknowns',()=>{
 const row=flightRecord({aircraft:{icao:'B738'},departure:{iata:'YVR',airport:'Vancouver International'},arrival:{iata:'YYC',airport:'Calgary International'}});
 assert.equal(row.type,'Boeing 737-800 · B738');assert.equal(row.departure,'YVR · Vancouver International');assert.equal(row.arrival,'YYC · Calgary International');assert.equal(flightRecord({}).type,'Aircraft type not supplied');assert.equal(flightRecord({}).arrival,'Not supplied');
});

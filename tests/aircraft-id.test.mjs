import test from 'node:test';
import assert from 'node:assert/strict';
import {flightQuery,flightRecord,providerError} from '../prototype/aircraft-id.js';
test('flight queries distinguish a passenger flight number from an ICAO callsign',()=>{
 assert.deepEqual(flightQuery(' ws 108 '),{id:'WS108',field:'flight_iata'});
 assert.deepEqual(flightQuery('WJA108'),{id:'WJA108',field:'flight_icao'});
 assert.deepEqual(flightQuery('5O123'),{id:'5O123',field:'flight_iata'});
 for(const input of ['Saturn','https://test.invalid','12345','WS108&access_key=x',''])assert.throws(()=>flightQuery(input));
});
test('missing type or airport data stays unknown and full airport names are retained',()=>{
 const row=flightRecord({flight:{iata:'WS108',icao:'WJA108'},aircraft:{icao:'B738'},departure:{iata:'YVR',airport:'Vancouver International'},arrival:{iata:'YYC',airport:'Calgary International'}});
 assert.equal(row.type,'Boeing 737-800 · B738');assert.equal(row.departure,'YVR · Vancouver International');assert.equal(row.arrival,'YYC · Calgary International');
 const unknown=flightRecord({});assert.equal(unknown.type,'Aircraft type not supplied');assert.equal(unknown.arrival,'Not supplied');assert.equal(unknown.updated,'');
});
test('quota and authentication failures use safe messages without echoing provider details',()=>{
 assert.equal(providerError({error:{code:104,info:'secret'}},200).quota,true);
 assert.match(providerError({error:{code:'invalid_access_key',message:'private-key'}},401).message,/did not accept/);
 assert.doesNotMatch(providerError({error:{code:'other',message:'private-key'}},500).message,/private-key/);
});

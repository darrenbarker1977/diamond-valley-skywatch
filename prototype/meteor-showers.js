import {positionFor} from './sky-position.js?v=catalogue-1';
import {addDays,nightDate,localParts,localInstant} from './observing-time.js?v=abt-1';
import {coordinateKey,weatherAt,assessWeather} from './mission-weather.js?v=abt-1';

// Typical annual seasons and approximate peak radiants, not exact annual maxima.
// Sources and limitations: ../docs/meteor-showers.md. RA is in hours, Dec in degrees.
export const meteorShowers=[
 {id:'quadrantids',name:'Quadrantids',aliases:['Quadrantid','QUA','Bootes'],start:'12-28',end:'01-12',peak:'01-04',peakLabel:'Jan 3–4',ra:230/15,dec:49,priority:4},
 {id:'lyrids',name:'Lyrids',aliases:['Lyrid','LYR','Lyra'],start:'04-14',end:'04-30',peak:'04-22',peakLabel:'Apr 21–22',ra:271/15,dec:34,priority:2},
 {id:'eta-aquariids',name:'Eta Aquariids',aliases:['Eta Aquarids','Eta Aquariid','ETA','Aquarius'],start:'04-19',end:'05-28',peak:'05-06',peakLabel:'May 5–6',ra:338/15,dec:-1,priority:3},
 {id:'southern-delta-aquariids',name:'Southern Delta Aquariids',aliases:['Delta Aquarids','Delta Aquariids','SDA','Aquarius'],start:'07-12',end:'08-23',peak:'07-31',peakLabel:'Jul 30–31',ra:340/15,dec:-16,priority:2},
 {id:'alpha-capricornids',name:'Alpha Capricornids',aliases:['Capricornid','CAP','Capricornus'],start:'07-03',end:'08-15',peak:'07-31',peakLabel:'Jul 30–31',ra:307/15,dec:-10,priority:1},
 {id:'perseids',name:'Perseids',aliases:['Perseid','PER','Perseus'],start:'07-17',end:'08-24',peak:'08-13',peakLabel:'Aug 12–13',ra:3.2,dec:58,priority:4},
 {id:'draconids',name:'Draconids',aliases:['Draconid','Giacobinids','DRA','Draco'],start:'10-06',end:'10-10',peak:'10-09',peakLabel:'Oct 8–9',ra:262/15,dec:54,priority:1},
 {id:'orionids',name:'Orionids',aliases:['Orionid','ORI','Orion'],start:'10-02',end:'11-07',peak:'10-21',peakLabel:'Oct 20–22',ra:95/15,dec:16,priority:2},
 {id:'southern-taurids',name:'Southern Taurids',aliases:['Southern Taurid','Taurids','STA','Taurus'],start:'09-20',end:'11-20',peak:'11-05',peakLabel:'Nov 4–5 · broad maximum',ra:52/15,dec:15,priority:1},
 {id:'northern-taurids',name:'Northern Taurids',aliases:['Northern Taurid','Taurids','NTA','Taurus'],start:'10-20',end:'12-10',peak:'11-12',peakLabel:'Nov 11–12 · broad maximum',ra:58/15,dec:22,priority:1},
 {id:'leonids',name:'Leonids',aliases:['Leonid','LEO'],start:'11-06',end:'11-30',peak:'11-17',peakLabel:'Nov 16–18',ra:152/15,dec:22,priority:2},
 {id:'geminids',name:'Geminids',aliases:['Geminid','GEM','Gemini'],start:'12-04',end:'12-20',peak:'12-14',peakLabel:'Dec 13–14',ra:112/15,dec:33,priority:5},
 {id:'ursids',name:'Ursids',aliases:['Ursid','URS','Ursa Minor'],start:'12-17',end:'12-26',peak:'12-22',peakLabel:'Dec 21–22',ra:217/15,dec:76,priority:2}
];
const normal=s=>String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g,'');
export function searchShowers(query){const q=normal(query);return !q||['meteor','meteors','meteorshower','meteorshowers','shootingstar','shootingstars'].includes(q)?meteorShowers:meteorShowers.filter(s=>[s.name,s.id,...s.aliases].some(value=>normal(value).includes(q)));}
export function inSeason(shower,date){const day=date.slice(5);return shower.start>shower.end?day>=shower.start||day<=shower.end:day>=shower.start&&day<=shower.end;}
export function peakDistance(shower,date){const year=Number(date.slice(0,4)),at=Date.parse(date+'T12:00Z');return Math.min(...[year-1,year,year+1].map(y=>Math.abs(Date.parse(y+'-'+shower.peak+'T12:00Z')-at)/86400000));}
export function nextPeak(shower,date){const year=Number(date.slice(0,4));return (date.slice(5)<=shower.peak?year:year+1)+'-'+shower.peak;}
export const compassDirection=az=>['N','NE','E','SE','S','SW','W','NW'][Math.round(((az%360)+360)%360/45)%8];
// IMO 2026 Calendar, Table 6: J2000 radiant drift, RA/Dec in degrees.
// Interpolate within the season only; outside it use the peak reference.
const drift={
 quadrantids:[['12-30',226,50],['12-31',228,50],['01-05',231,49],['01-10',234,48]],
 lyrids:[['04-15',263,34],['04-20',269,34],['04-25',274,34],['04-30',279,34]],
 'eta-aquariids':[['04-20',323,-7],['04-25',328,-5],['04-30',332,-3],['05-05',337,-1],['05-10',341,1],['05-15',345,3],['05-20',349,5],['05-25',353,7]],
 'southern-delta-aquariids':[['07-10',325,-19],['07-15',329,-19],['07-20',333,-18],['07-25',337,-17],['07-30',340,-16],['08-05',345,-14],['08-10',349,-13],['08-15',352,-12],['08-20',356,-11]],
 'alpha-capricornids':[['07-05',285,-16],['07-10',289,-15],['07-15',294,-14],['07-20',299,-12],['07-25',303,-11],['07-30',307,-10],['08-05',313,-8],['08-10',318,-6]],
 perseids:[['07-15',6,50],['07-20',11,52],['07-25',22,53],['07-30',29,54],['08-05',37,56],['08-10',45,57],['08-15',51,58],['08-20',57,58],['08-25',63,58]],
 draconids:[['10-10',262,54]],
 orionids:[['10-05',85,14],['10-10',88,15],['10-15',91,15],['10-20',94,16],['10-25',98,16],['10-30',101,16],['11-05',105,17]],
 'southern-taurids':[['09-20',18,5],['09-25',21,6],['09-30',25,7],['10-05',28,8],['10-10',32,9],['10-15',36,11],['10-20',40,12],['10-25',43,13],['10-30',47,14],['11-05',52,15],['11-10',56,15],['11-15',60,16],['11-20',64,16]],
 'northern-taurids':[['10-20',38,18],['10-25',43,19],['10-30',47,20],['11-05',52,21],['11-10',56,22],['11-15',61,23],['11-20',65,24],['11-25',70,24],['11-30',74,24],['12-05',85,23],['12-10',90,23]],
 leonids:[['11-10',147,24],['11-15',150,23],['11-20',153,21],['11-25',156,20],['11-30',159,19]],
 geminids:[['12-05',103,33],['12-10',108,33],['12-15',113,33],['12-20',118,32]],
 ursids:[['12-20',217,76],['12-25',217,74]]
};
export function radiantCoordinates(shower,date){
 const day=date.toISOString().slice(0,10),year=date.getUTCFullYear(),points=drift[shower.id];if(!points?.length||!inSeason(shower,day))return {ra:shower.ra,dec:shower.dec};
 const at=date.getTime(),values=[year-1,year,year+1].flatMap(y=>points.map(([md,ra,dec])=>({at:Date.parse(y+'-'+md+'T12:00Z'),ra,dec}))).sort((a,b)=>a.at-b.at),right=values.findIndex(p=>p.at>=at),b=values[right],a=values[right-1];
 if(!a||!b||b.at-a.at>45*86400000){const nearest=values.reduce((best,p)=>Math.abs(p.at-at)<Math.abs(best.at-at)?p:best);return {ra:nearest.ra/15,dec:nearest.dec};}
 const f=(at-a.at)/(b.at-a.at),dra=((b.ra-a.ra+540)%360)-180;return {ra:((a.ra+f*dra+360)%360)/15,dec:a.dec+f*(b.dec-a.dec)};
}
// Map landmarks are calculated radiants, never predictions of individual meteors.
export function meteorRadiants(A,site,date,{includeId=null}={}){
 if(!A)throw Error('Astronomy calculations are unavailable.');
 const zone=site.clockTimezone||'UTC',parts=localParts(date,zone);let night=nightDate(date,zone);
 if(parts.hour>=6&&parts.hour<12&&positionFor(A,{body:'Sun'},date,site).alt<-6&&night===parts.date)night=addDays(night,-1);
 return meteorShowers.filter(s=>inSeason(s,night)||s.id===includeId).map(shower=>({id:shower.id,name:shower.name,active:inSeason(shower,night),...positionFor(A,radiantCoordinates(shower,date),date,site)}));
}
const rad=Math.PI/180;
export function angularDistance(a,b){return Math.acos(Math.max(-1,Math.min(1,Math.sin(a.alt*rad)*Math.sin(b.alt*rad)+Math.cos(a.alt*rad)*Math.cos(b.alt*rad)*Math.cos((a.az-b.az)*rad))))/rad;}
// A suggested broad patch of open sky, not a predicted meteor or a telescope target.
export function watchDirection(radiant,moon){let best=null;for(let az=0;az<360;az+=45)for(const alt of [45,60]){const point={az,alt},distance=angularDistance(point,radiant);if(distance<40||distance>80)continue;const moonDistance=moon?.alt>0?angularDistance(point,moon):180,score=-Math.abs(distance-60)+Math.min(moonDistance,100)*.25;if(!best||score>best.score)best={...point,score};}return best||{az:(radiant.az+60)%360,alt:50};}
function checkedSnapshot(snapshot,site,now){return snapshot?.coordinateKey===coordinateKey(site)&&Number.isFinite(snapshot.stamp)&&snapshot.stamp<=now+300000&&now-snapshot.stamp<7*86400000?snapshot:null;}
export function meteorNight(A,{site,now=new Date(),snapshot=null,night=null}){
 if(!A)throw Error('Astronomy calculations are unavailable.');
 now=new Date(now);if(!Number.isFinite(now.getTime()))throw Error('Invalid observing time.');
 const zone=site.clockTimezone||'UTC';night=night||nightDate(now,zone);
 const parts=localParts(now,zone);if(parts.hour>=6&&parts.hour<12&&positionFor(A,{body:'Sun'},now,site).alt<-6&&night===parts.date)night=addDays(night,-1);
 const start=localInstant(night,1080,zone),end=localInstant(night,1920,zone),from=new Date(Math.max(start.getTime(),now.getTime())),weather=checkedSnapshot(snapshot,site,Date.now()),samples=[];
 for(let t=start.getTime()+Math.max(0,Math.ceil((from-start)/1800000))*1800000;t<=end.getTime();t+=30*60000){const date=new Date(t),sun=positionFor(A,{body:'Sun'},date,site);if(sun.alt>-12)continue;const moon=positionFor(A,{body:'Moon'},date,site),fraction=A.Illumination('Moon',date).phase_fraction,row=weatherAt(weather,date);samples.push({date,sun,moon,fraction,row,outlook:assessWeather(row)});}
 const events=meteorShowers.map(shower=>{
  const active=inSeason(shower,night),radiant=positionFor(A,radiantCoordinates(shower,now),now,site);let best=null;const available=[];
  for(const sample of samples){const point=positionFor(A,radiantCoordinates(shower,sample.date),sample.date,site);if(point.alt<10)continue;const score=Math.sin(point.alt*rad)*60+(sample.sun.alt<=-18?20:0)-(sample.moon.alt>0?sample.fraction*30:0)-(sample.outlook.known?(sample.outlook.usable?0:40)+(sample.row?.cloud_cover||0)*.25:0),item={...sample,radiant:point,score};available.push(item);if(!best||score>best.score)best=item;}
  let window=null;if(best){const index=available.indexOf(best);let lo=index,hi=index;while(lo>0&&index-lo<2&&available[lo].date-available[lo-1].date===1800000)lo--;while(hi<available.length-1&&hi-index<2&&available[hi+1].date-available[hi].date===1800000)hi++;window={start:available[lo].date,end:available[hi].date};}
  return {shower,active,radiant,best,window,nearPeak:peakDistance(shower,night)<=3,peakDistance:peakDistance(shower,night),nextPeak:nextPeak(shower,night),watch:best?watchDirection(best.radiant,best.moon):null};
 });
 events.sort((a,b)=>Number(b.active)-Number(a.active)||(a.active?(Number(!!b.best)-Number(!!a.best)||Number(b.nearPeak)-Number(a.nearPeak)||b.shower.priority-a.shower.priority||a.peakDistance-b.peakDistance):a.nextPeak.localeCompare(b.nextPeak)));
 return {night,zone,start,end,now,weather,events,feature:events.find(e=>e.active&&e.best)||events.find(e=>e.active)||null};
}


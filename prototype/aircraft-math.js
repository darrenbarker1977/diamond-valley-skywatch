// WGS84 geometry. Inputs are reported aircraft positions and actual phone axes.
const D=Math.PI/180,A=6378137,E2=6.69437999014e-3,R=6371008.8;
const wrap=n=>(n%360+360)%360;
function ecef(lat,lon,h){const p=lat*D,l=lon*D,n=A/Math.sqrt(1-E2*Math.sin(p)**2);return [(n+h)*Math.cos(p)*Math.cos(l),(n+h)*Math.cos(p)*Math.sin(l),(n*(1-E2)+h)*Math.sin(p)];}
export function aircraftDirection(site,aircraft,age=0){
 if(![site.latitude,site.longitude,site.height,aircraft.lat,aircraft.lon,aircraft.height,age].every(Number.isFinite)||Math.abs(site.latitude)>90||Math.abs(site.longitude)>180||Math.abs(aircraft.lat)>90||Math.abs(aircraft.lon)>180||age<0||age>12)return null;
 let lat=aircraft.lat,lon=aircraft.lon,height=aircraft.height;
 if(age>0&&Number.isFinite(aircraft.track)&&Number.isFinite(aircraft.speed)&&aircraft.speed>=0){const p=lat*D,l=lon*D,b=aircraft.track*D,t=aircraft.speed*age/R,q=Math.asin(Math.sin(p)*Math.cos(t)+Math.cos(p)*Math.sin(t)*Math.cos(b));lon=(l+Math.atan2(Math.sin(b)*Math.sin(t)*Math.cos(p),Math.cos(t)-Math.sin(p)*Math.sin(q)))/D;lon=(lon+540)%360-180;lat=q/D;}
 if(Number.isFinite(aircraft.vertical))height+=aircraft.vertical*age;
 const o=ecef(site.latitude,site.longitude,site.height),v=ecef(lat,lon,height).map((n,i)=>n-o[i]),p=site.latitude*D,l=site.longitude*D;
 const east=-Math.sin(l)*v[0]+Math.cos(l)*v[1],north=-Math.sin(p)*Math.cos(l)*v[0]-Math.sin(p)*Math.sin(l)*v[1]+Math.cos(p)*v[2],up=Math.cos(p)*Math.cos(l)*v[0]+Math.cos(p)*Math.sin(l)*v[1]+Math.sin(p)*v[2],range=Math.hypot(east,north,up);
 if(range<1||!Number.isFinite(range))return null;
 return {az:wrap(Math.atan2(east,north)/D),alt:Math.atan2(up,Math.hypot(east,north))/D,vector:[east/range,north/range,up/range],range,estimated:age>1,age};
}
export function aircraftAge(frame,aircraft,elapsed=0){
 if(![frame?.serverNow,frame?.snapshotAt,aircraft?.age,elapsed].every(Number.isFinite)||frame.serverNow-frame.snapshotAt< -15000||aircraft.age<0||elapsed<0)return Infinity;
 return Math.max(0,(frame.serverNow-frame.snapshotAt)/1000)+aircraft.age+elapsed;
}
export function rankAircraft(site,frame,phone,elapsed=0){
 const vector=phone?.vector,length=Array.isArray(vector)?Math.hypot(...vector):0;
 if(!phone?.ready||!site.physicalConfirmed||!Number.isFinite(length)||length<.01||!Array.isArray(frame?.aircraft))return [];
 return frame.aircraft.flatMap(a=>{const age=aircraftAge(frame,a,elapsed),look=aircraftDirection(site,a,age);if(!look||look.alt<0)return [];const cosine=Math.max(-1,Math.min(1,look.vector.reduce((n,v,i)=>n+v*vector[i]/length,0))),error=Math.acos(cosine)/D;return [{...a,...look,error}];}).sort((a,b)=>a.error-b.error);
}

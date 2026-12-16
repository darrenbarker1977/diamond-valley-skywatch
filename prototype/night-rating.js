// A transparent observing-weather index, not a probability or a live sky measurement.
import {conditionClass} from './official-weather.js?v=official-1';
const mean=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:null;
const cloud=n=>Number.isFinite(n)&&n>=0&&n<=100?n:null;
const max=(...a)=>{const n=a.filter(Number.isFinite);return n.length?Math.max(...n):null;};
export function cloudRange(row){const values=[cloud(row?.cloud_cover),cloud(row?.cloud_cover_comparison)].filter(n=>n!==null);return values.length?{min:Math.min(...values),max:Math.max(...values),spread:Math.max(...values)-Math.min(...values)}:null;}
export function rateNight(rows,official,{now=Date.now(),stamp=now,cached=false,officialExpected=false,leadDays=0}={}){
 const ranges=rows.map(cloudRange),covered=ranges.filter(Boolean),warnings=[],scores=[];let incomplete=false;
 const issue=official?.issuedAt?Date.parse(official.issuedAt):null,age=now-stamp,stale=!Number.isFinite(stamp)||stamp>now+300000||age>3600000;
 const disagreement=ranges.some(r=>r&&r.spread>=40),missingOfficial=officialExpected&&!official;
 if(disagreement)warnings.push('Cloud forecasts disagree; the rating uses the cloudier estimate for caution.');
 if(cached&&!stale)warnings.push('Downloaded forecast; reconnect to refresh it.');
 if(leadDays>=3)warnings.push('Several days ahead: weather timing and cloud forecasts can change substantially.');
 if(stale)warnings.push('Saved or older forecast. Refresh before relying on it.');
 if(missingOfficial)warnings.push('The current local official forecast is unavailable; this is a model-only outlook.');
 if(issue!==null&&now-issue>12*3600000)warnings.push('The official forecast was issued over 12 hours ago.');
 if(covered.length<Math.max(2,Math.ceil(rows.length*.75)))return {value:null,label:'Unverified',confidence:'Low',warnings:[...warnings,'Too few verified hourly cloud values for a rating.'],rule:'Cloud cover dominates; wind, precipitation, official warnings, age and disagreement reduce the rating.'};
 for(let i=0;i<rows.length;i++){
  if(!ranges[i])continue;const r=rows[i],e=official?.rows?.[i]||official?.matchedRows?.[i],wind=max(r.wind_speed_10m,e?.wind_speed_10m),gust=max(r.wind_gusts_10m,e?.wind_gusts_10m),rain=max(r.precipitation_probability,e?.precipitation_probability);
  if(wind===null||gust===null||rain===null)incomplete=true;
  const c=10*(1-ranges[i].max/100),w=wind===null||gust===null?5:Math.max(0,10-Math.max(0,wind-5)*.25-Math.max(0,gust-20)*.15),p=rain===null?5:10*(1-Math.min(100,Math.max(0,rain))/100);let score=c*.7+w*.15+p*.15;
  const kind=e?conditionClass(e.condition):official?conditionClass(official.condition):null;
  if(kind==='poor')score=Math.min(score,2);else if(kind==='mixed')score=Math.min(score,6);
  if((rain!==null&&rain>=60)||(gust!==null&&gust>42)||(r.snowfall!==null&&r.snowfall>=.3)||[45,48,65,67,75,82,86,95,96,99].includes(r.weather_code))score=Math.min(score,2);
  scores.push(score);
 }
 if(incomplete)warnings.push('Some wind or precipitation information is missing.');
 if(official&&official.outlook!=='GREEN LIGHT')warnings.push('Environment Canada: '+official.condition+'.');
 let value=Math.round(mean(scores));if(incomplete)value=Math.min(value,6);if(stale||missingOfficial)value=Math.min(value,5);if(official?.outlook==='SKIP')value=Math.min(value,3);
 const confidence=leadDays>=3||stale||missingOfficial||disagreement||incomplete||rows.length!==covered.length||issue!==null&&now-issue>12*3600000?'Low':'Moderate';
 return {value,label:value>=8?'Promising':value>=6?'Fair':value>=4?'Mixed':'Poor',confidence,warnings,cloudAverage:mean(covered.map(r=>r.max)),rule:'70% cloud suitability, 15% wind and 15% precipitation, with caps for official warnings, missing data and old forecasts. The whole evening is rated, not just its best two hours. Seeing, Moon glare and comfort are separate.'};
}
export function qualifyRating(verdict,rating){return verdict==='GREEN LIGHT'&&(rating.value===null||rating.value<8||rating.confidence==='Low')?'MAYBE':verdict;}
export function ratingText(rating){return rating?.value===null||!Number.isFinite(rating?.value)?'Rating unavailable':rating.value+'/10 · '+rating.label;}

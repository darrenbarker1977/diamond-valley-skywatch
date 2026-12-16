import {ratingText} from './night-rating.js?v=weather-trust-1';
export function showNightRating(host,rating){
 if(!host)return;host.replaceChildren();host.classList.add('night-rating');host.dataset.confidence=rating?.confidence||'Low';
 const title=document.createElement('strong'),detail=document.createElement('span');title.textContent=ratingText(rating);detail.textContent='Forecast rating · '+(rating?.confidence||'Low').toLowerCase()+' confidence';host.append(title,detail);
 const note=document.createElement('p');note.textContent=rating?.warnings?.join(' ')||'Forecast conditions, not a live sky measurement. Local cloud can differ.';host.append(note);
 const help=document.createElement('details'),summary=document.createElement('summary'),explain=document.createElement('p');summary.textContent='How this rating works';explain.textContent=rating?.rule||'A rating needs verified hourly weather data.';help.append(summary,explain);const limits=document.createElement('p');limits.textContent='An app-specific planning score, not an official standard or a probability. Seeing, darkness, Moon glare and comfort are separate. A short possible clearing window does not mean clear skies all evening.';help.append(limits);host.append(help);
}

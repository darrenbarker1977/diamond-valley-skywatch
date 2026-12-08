import {objectPhotos} from './object-photos-data.js?v=photos-1';
export {objectPhotos};
let styled=false;
function styles(){if(styled)return;styled=true;const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./reference-photos.css?v=photos-1',import.meta.url).href;document.head.append(link);}
export function photoInfo(object){return objectPhotos[object.id]||null;}
export function objectPhoto(object,{decorative=false,className=''}={}){
 styles();const wrap=document.createElement('span');wrap.className='target-photo'+(className?' '+className:'');wrap.dataset.object=object.id;wrap.dataset.kind=object.body?'body':'field';wrap.dataset.state='loading';if(decorative)wrap.setAttribute('aria-hidden','true');
 const source=photoInfo(object),fallback=document.createElement('span');fallback.className='target-photo-unavailable';fallback.hidden=true;
 if(source){const image=document.createElement('img');image.src=new URL('../'+source.path,import.meta.url).href;image.alt=decorative?'':object.name+' reference photograph';image.loading='lazy';image.decoding='async';image.width=source.width;image.height=source.height;image.dataset.object=object.id;image.title=source.title+' · '+source.credit;wrap.title=image.title;
  image.addEventListener('load',()=>{wrap.dataset.state='ready';});image.addEventListener('error',()=>{image.hidden=true;fallback.textContent='Photo unavailable';fallback.hidden=false;wrap.dataset.state='unavailable';});wrap.append(image);
 }else{fallback.textContent='Photo unavailable';fallback.hidden=false;wrap.dataset.state='unavailable';}
 wrap.append(fallback);return wrap;
}

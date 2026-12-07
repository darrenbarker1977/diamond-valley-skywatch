import {exportPersonalBackup,parsePersonalBackup,restorePersonalBackup,BACKUP_LIMIT} from './personal-backup.js?v=backup-1';
export function createBackup({catalogue,onRestored=()=>{},openHome=()=>{}}){
 const panel=document.getElementById('app-backup');if(!panel)return;
 const link=document.createElement('link');link.rel='stylesheet';link.href=new URL('./backup.css?v=backup-1',import.meta.url).href;document.head.append(link);
 const $=id=>document.getElementById(id),allowedIds=new Set(catalogue.map(o=>o.id)),receiptKey='dvsky:backup-receipt:v1';let pending=null,generation=0;
 const storage=()=>globalThis.localStorage;
 function describe(data){return `${data.sightings.length} sightings · ${data.kit.eyepieces.length} eyepieces · ${data.kit.barlows.length} Barlow accessories · ${data.site?.label||'Default Diamond Valley location'} · ${Object.keys(data.preferences).length} saved preferences`;}
 function refresh(){try{const data=JSON.parse(exportPersonalBackup(storage(),allowedIds));$('app-backup-inventory').textContent=describe(data);}catch(e){$('app-backup-inventory').textContent=e.message;}}
 panel.addEventListener('toggle',()=>{if(panel.open)refresh();});
 $('app-backup-download').addEventListener('click',()=>{
  try{const raw=exportPersonalBackup(storage(),allowedIds),url=URL.createObjectURL(new Blob([raw],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=`barker-after-dark-full-${new Date().toISOString().slice(0,10)}.json`;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);$('app-backup-status').textContent='Download requested. Find the file in Files → Downloads. Keep a copy in Google Drive, on a computer, or transfer it with Quick Share before clearing this phone.';refresh();}catch(e){$('app-backup-status').textContent=e.message;}
 });
 $('app-backup-file').addEventListener('change',async()=>{
  const request=++generation,file=$('app-backup-file').files[0];pending=null;$('app-backup-apply').disabled=true;$('app-backup-preview').hidden=true;if(!file)return;
  $('app-backup-restore-status').textContent='Checking the file…';
  try{if(file.size>BACKUP_LIMIT)throw Error('Choose a full backup smaller than 12 MB.');const raw=await file.text();if(request!==generation)return;const data=parsePersonalBackup(raw,allowedIds);pending=raw;$('app-backup-preview-summary').textContent=describe(data);$('app-backup-preview-date').textContent='Created '+new Date(data.createdAt).toLocaleString();$('app-backup-preview').hidden=false;$('app-backup-apply').disabled=false;$('app-backup-restore-status').textContent='File checked. Nothing changes until you press Restore & reopen app.';}catch(e){if(request===generation)$('app-backup-restore-status').textContent=e.message;}
 });
 $('app-backup-apply').addEventListener('click',()=>{
  if(pending===null)return;let result;
  try{result=restorePersonalBackup(pending,storage(),allowedIds);}catch(e){$('app-backup-restore-status').textContent=e.message;return;}
  $('app-backup-apply').disabled=true;
  try{sessionStorage.setItem(receiptKey,JSON.stringify({...result,at:Date.now()}));}catch{}
  try{onRestored();}finally{const url=new URL('./',location.href);url.searchParams.set('backup','1');location.replace(url.href);}
 });
 try{const raw=sessionStorage.getItem(receiptKey);sessionStorage.removeItem(receiptKey);const receipt=raw&&JSON.parse(raw);if(receipt&&Number.isInteger(receipt.added)&&Number.isInteger(receipt.total)&&Date.now()-receipt.at>=0&&Date.now()-receipt.at<300000){$('app-backup-status').textContent=`Restore complete: ${receipt.added} new sightings added; ${receipt.total} sightings saved on this device. Settings loaded. Check your kit and location below before clearing the old phone. Choose the fitted eyepiece and align again before pointing.`;panel.open=true;refresh();}}catch{}
 return {open(){openHome();panel.open=true;refresh();panel.scrollIntoView({block:'start'});$('app-backup-download').focus({preventScroll:true});}};
}

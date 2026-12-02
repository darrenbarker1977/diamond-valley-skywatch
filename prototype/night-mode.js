/* Shared night colours. Runs before the header paints; needs no sensors or network data. */
(()=>{
 const key='dvsky:night:v1';let enabled=false;
 try{enabled=localStorage.getItem(key)==='on';}catch{}
 function apply(value){
  enabled=value;document.body.classList.toggle('dv-nav-night',enabled);
  const theme=document.querySelector('meta[name="theme-color"]');if(theme)theme.content=enabled?'#090000':'#071323';
  for(const id of ['header-night','night','compass-night'])document.getElementById(id)?.setAttribute('aria-pressed',String(enabled));
  const state=document.getElementById('header-night-state');if(state)state.textContent=enabled?'On':'Off';
  const night=document.getElementById('night');if(night)night.textContent=`☾ Red night mode: ${enabled?'on':'off'}`;
 }
 apply(enabled);
 function bind(){
  for(const id of ['header-night','night'])document.getElementById(id)?.addEventListener('click',()=>{
   apply(!enabled);try{localStorage.setItem(key,enabled?'on':'off');}catch{}
  });
  apply(enabled);
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
 window.addEventListener('storage',event=>{if(event.key===key||event.key===null)apply(event.newValue==='on');});
})();

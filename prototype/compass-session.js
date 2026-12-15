import {angle} from './alignment.js';
import {eventAxes,AbsoluteSensorFallback} from './orientation-axes.js?v=sky-open-1';

// A compass is not a telescope alignment session: a quiet/paused phone stream
// must not permanently detach the listeners that could deliver its next sample.
export class CompassSession {
 constructor(env,onChange){Object.assign(this,{env,onChange,status:'off',message:'Compass off',history:[],active:false,generation:0,lastReconnect:0});this.handle=this.handle.bind(this);this.generic=new AbsoluteSensorFallback(env,axes=>{if(this.active&&(!this.history.length||this.now()-this.history.at(-1).time>500||this.history.at(-1).source==='absolute-orientation-sensor'))this.accept(axes);},error=>{this.genericError=error.message;if(this.active&&!this.history.length){this.message=this.genericError;this.notify();}});this.lastGeneric=-Infinity;}
 now(){return this.env.performance.now();}
 notify(){this.onChange(this);}
 attach(){for(const name of ['deviceorientationabsolute','deviceorientation']){this.env.removeEventListener(name,this.handle);this.env.addEventListener(name,this.handle);}}
 reconnect(){if(!this.active)return this.start();this.attach();this.lastReconnect=this.now();if(!this.history.length||this.now()-this.history.at(-1).time>3000){this.generic.stop();this.lastGeneric=-Infinity;}this.notify();}
 async start({interactive=true}={}){
  this.stop();const generation=this.generation;
  if(!this.env.isSecureContext){this.status='unsupported';this.message='Compass needs HTTPS. Open the permanent secure website.';this.notify();return;}
  const API=this.env.DeviceOrientationEvent;
  if(!API&&!this.env.AbsoluteOrientationSensor){this.status='unsupported';this.message='This browser does not expose orientation sensors. Try Chrome on your Pixel 8.';this.notify();return;}
  this.permissionRequired=typeof API?.requestPermission==='function';
  this.status=interactive&&this.permissionRequired?'permission':'waiting';this.message=this.status==='permission'?'Waiting for motion-sensor permission…':'Listening for live orientation readings…';this.notify();
  try{
   if(interactive&&typeof API?.requestPermission==='function'&&await API.requestPermission(true)!=='granted')throw Error('Motion-sensor permission denied. Allow it in browser site settings, then retry.');
   if(generation!==this.generation)return;
   this.active=true;this.interactive=interactive;this.genericError='';this.lastGeneric=-Infinity;this.started=this.lastReconnect=this.now();this.status='waiting';this.message='Compass enabled · waiting for absolute sensor readings.';this.attach();this.timer=this.env.setInterval(()=>this.tick(),500);this.notify();
  }catch(error){if(generation!==this.generation)return;this.status='denied';this.message=error.message||'Motion-sensor permission failed.';this.notify();}
 }
 handle(event){
  if(!this.active)return;
  // Chrome can emit both streams. Relative yaw must neither replace nor erase a valid absolute reading.
  if(event.absolute!==true&&!Number.isFinite(event.webkitCompassHeading)){if(!this.history.length){this.status='waiting';this.message='Waiting for absolute north. Relative motion alone cannot identify the sky.';this.notify();}return;}
  let axes;try{axes=eventAxes(event);}catch{this.history=[];if(!this.history.length){this.status='waiting';this.message='Waiting for complete absolute-north readings; relative motion alone cannot identify the sky.';this.notify();}return;}this.accept(axes);
 }
 accept(axes){
  const vector=axes.top;
  const time=this.now(),last=this.history.at(-1);
  if(last&&time-last.time<80&&angle(last.vector,vector)>80&&!this.suspect){this.suspect=vector;this.history=[];this.status='waiting';this.message='Sudden heading change · checking the next sensor sample.';this.notify();return;}
  this.suspect=null;this.permissionRequired=false;this.history=[{vector,camera:axes.camera,time,source:axes.source,accuracy:axes.accuracy}];this.status='receiving';this.message='Live device-north heading · browser accuracy unknown.';this.notify();
 }
 tick(){
  if(!this.active)return;const time=this.now(),last=this.history.at(-1);if((!last||time-last.time>3000)&&time-this.started>1500&&time-this.lastGeneric>20000){this.lastGeneric=time;this.generic.start({interactive:this.interactive});}
  if(!last||time-last.time>3000){
   this.status='waiting';this.message=last?'Compass enabled · readings paused; waiting to reconnect. No current heading is shown.':time-this.started>6000?(this.genericError||'Compass enabled · no absolute readings yet. Move the phone or tap the page; check browser motion-sensor settings if this persists.'):'Compass enabled · waiting for absolute sensor readings.';
   if(time-this.lastReconnect>=10000){this.attach();this.lastReconnect=time;}
  }
  this.notify();
 }
 stop(){this.generic?.stop();this.generation++;this.active=false;for(const name of ['deviceorientationabsolute','deviceorientation'])this.env.removeEventListener(name,this.handle);if(this.timer)this.env.clearInterval(this.timer);this.timer=null;this.history=[];this.suspect=null;this.status='off';this.message='Compass off';}
}


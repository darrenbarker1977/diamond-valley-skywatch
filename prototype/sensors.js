import {angle} from './alignment.js';
import {eventAxes,AbsoluteSensorFallback} from './orientation-axes.js?v=sky-open-1';
export class OrientationSession {
 constructor(env,onChange){this.env=env;this.onChange=onChange;this.status='off';this.message='Sensors off';this.history=[];this.mode='handheld';this.generation=0;this.active=false;this.source=null;this.handle=this.handle.bind(this);this.generic=new AbsoluteSensorFallback(env,axes=>{if(this.active&&(!this.source||this.source===axes.source))this.accept(axes);},error=>{if(this.active&&this.source==='absolute-orientation-sensor'&&this.history.length)this.interrupt('Absolute sensor stream failed. Guidance is off; enable and align again.');else if(this.active&&!this.history.length){this.message=error.message;this.notify();}});}
 now(){return this.env.performance.now();}
 notify(){this.onChange(this);}
 async start(mode){
  this.stop();this.mode=mode;const generation=this.generation;
  if(!this.env.isSecureContext){this.status='unsupported';this.message='Sensors need HTTPS (or localhost). A plain HTTP phone preview cannot read them.';this.notify();return;}
  const API=this.env.DeviceOrientationEvent;
  if(!API&&!this.env.AbsoluteOrientationSensor){this.status='unsupported';this.message='This browser does not expose orientation sensors. Try Chrome on your Pixel 8.';this.notify();return;}
  this.status='permission';this.message='Waiting for sensor permission…';this.notify();
  try {
   if(typeof API?.requestPermission==='function'&&await API.requestPermission(true)!=='granted')throw Error('Permission denied. Allow motion/orientation access in browser site settings, then enable again.');
   if(generation!==this.generation)return;
   this.active=true;this.started=this.now();this.status='waiting';this.message='Waiting for absolute orientation. Keep the phone away from magnets.';
   this.env.addEventListener('deviceorientationabsolute',this.handle);
   this.env.addEventListener('deviceorientation',this.handle);
   this.timer=this.env.setInterval(()=>this.tick(),250);this.notify();this.genericRequested=false;
  }catch(e){if(generation!==this.generation)return;this.status='denied';this.message=e.message||'Sensor permission failed. Check browser site settings.';this.notify();}
 }
 handle(event){
  if(!this.active)return;
  const source=event.absolute===true?'event:'+event.type:Number.isFinite(event.webkitCompassHeading)?'webkit:'+event.type:null;
  if(!source){if(!this.history.length){this.status='unreliable';this.message='Only relative orientation is available. Absolute heading is required; guidance is off.';this.notify();}return;}
  if(this.source&&source!==this.source)return;let axes;try{axes=eventAxes(event);}catch{if(!this.history.length){this.status='waiting';this.message='Waiting for complete absolute orientation values. No direction is available yet.';this.notify();}else this.interrupt('Invalid or missing orientation values. Enable sensors again; guidance is off.');return;}this.accept(axes);
 }
 accept(axes){
  const vector=this.mode==='mounted'?axes.top:axes.camera;
  const time=this.now(),previous=this.history.at(-1);
  if(previous&&time-previous.time<100&&angle(previous.vector,vector)>70){this.interrupt('Orientation jumped abruptly. Move slowly and recalibrate; guidance is off.');return;}
  this.source=axes.source;this.history.push({vector,time});this.history=this.history.filter(s=>time-s.time<1500);
  this.status='receiving';this.message='Absolute sensor samples received · heading accuracy not supplied by this browser';this.notify();
 }
 tick(){
  if(!this.active)return;
  const latest=this.history.at(-1);if(!latest&&this.now()-this.started>1500&&!this.genericRequested){this.genericRequested=true;this.generic.start({interactive:true});}
  if(latest&&this.now()-latest.time>1500){this.status='stale';this.message='Sensor readings are stale; direction arrows are off until fresh samples arrive. Sensors remain listening.';this.notify();return;}
  if(!latest&&this.now()-this.started>6000){this.interrupt('No usable absolute sensor readings. Check Chrome motion-sensor permissions and device support, then retry.');return;}
  this.notify();
 }
 interrupt(message){this.stop();this.status='unreliable';this.message=message;this.notify();}
 stop(){this.generic?.stop();this.generation++;this.active=false;this.env.removeEventListener('deviceorientationabsolute',this.handle);this.env.removeEventListener('deviceorientation',this.handle);if(this.timer)this.env.clearInterval(this.timer);this.timer=null;this.history=[];this.source=null;this.status='off';this.message='Sensors off';}
}


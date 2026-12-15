import {deviceAxis,unit,skyAngles} from './alignment.js';

// All outputs are real sensor-derived east/north/up vectors. No stored heading,
// relative-only yaw or synthetic event is used as an absolute-north fallback.
export function eventAxes(event){
 if(event.absolute===true)return {top:deviceAxis(event,'mounted'),camera:deviceAxis(event,'handheld'),source:'event:'+event.type,accuracy:null};
 const heading=event.webkitCompassHeading,accuracy=event.webkitCompassAccuracy;
 if(!Number.isFinite(heading)||heading<0||heading>360||Number.isFinite(accuracy)&&accuracy<0)throw Error('Absolute north is unavailable.');
 const top=deviceAxis(event,'mounted'),camera=deviceAxis(event,'handheld'),raw=skyAngles(top);if(Math.abs(raw.alt)>80)throw Error('The compass top-edge bearing is undefined near vertical.');
 const delta=(heading-raw.az)*Math.PI/180,c=Math.cos(delta),s=Math.sin(delta),rotate=([e,n,u])=>unit([e*c+n*s,-e*s+n*c,u]);
 return {top:rotate(top),camera:rotate(camera),source:'webkit:'+event.type,accuracy:Number.isFinite(accuracy)?accuracy:null};
}
export function quaternionAxes(q){
 if(!q||q.length!==4||![...q].every(Number.isFinite))throw Error('Incomplete absolute orientation quaternion.');
 const length=Math.hypot(...q);if(Math.abs(length-1)>.05)throw Error('Invalid absolute orientation quaternion.');
 const [x,y,z,w]=[...q].map(v=>v/length);
 return {top:unit([2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)]),camera:unit([-2*(x*z+y*w),-2*(y*z-x*w),-(1-2*(x*x+y*y))]),source:'absolute-orientation-sensor',accuracy:null};
}
export class AbsoluteSensorFallback{
 constructor(env,onReading,onError=()=>{}){Object.assign(this,{env,onReading,onError,sensor:null,generation:0,starting:false});}
 async start({interactive=false}={}){
  if(this.sensor||this.starting||!this.env.AbsoluteOrientationSensor)return false;
  this.starting=true;const generation=++this.generation;
  try{
   const permissions=this.env.navigator?.permissions;
   if(permissions?.query){const states=await Promise.all(['accelerometer','magnetometer','gyroscope'].map(name=>permissions.query({name}).then(p=>p.state)));if(states.includes('denied'))throw Error('Motion sensors are denied in browser site settings.');if(!interactive&&states.includes('prompt'))throw Error('Motion permission needs a tap. Use Enable phone tilt.');}
   else if(!interactive)throw Error('Tap Enable phone tilt to allow this browser’s sensors.');
   if(generation!==this.generation)return false;
   const sensor=new this.env.AbsoluteOrientationSensor({frequency:30,referenceFrame:'device'});this.sensor=sensor;
   sensor.addEventListener('reading',()=>{if(generation!==this.generation)return;try{this.onReading(quaternionAxes(sensor.quaternion));}catch(error){this.onError(error);}});
   sensor.addEventListener('error',event=>{if(generation!==this.generation)return;this.stop();this.onError(event.error||Error('Absolute orientation sensor unavailable.'));});sensor.start();return true;
  }catch(error){if(generation===this.generation){this.sensor=null;this.onError(error);}return false;}
  finally{if(generation===this.generation)this.starting=false;}
 }
 stop(){this.generation++;try{this.sensor?.stop();}catch{}this.sensor=null;this.starting=false;}
}

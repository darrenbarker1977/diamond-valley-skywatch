import {unit,cross,dot,skyVector} from './alignment.js';
export function sensorViewBasis(forward,up){
 if(!forward||!up||forward.length!==3||up.length!==3||![...forward,...up].every(Number.isFinite))throw Error('Incomplete measured camera axes.');
 const f=unit([...forward]),r=unit(cross(f,unit([...up])));return {forward:f,right:r,up:unit(cross(r,f))};
}
export function viewBasis(camera){if(camera.basis)return camera.basis;const a=camera.az*Math.PI/180,d=camera.alt*Math.PI/180;return {forward:skyVector(camera),right:[Math.cos(a),-Math.sin(a),0],up:[-Math.sin(d)*Math.sin(a),-Math.sin(d)*Math.cos(a),Math.cos(d)]};}
export function projectBasis(point,camera,width,height){const basis=viewBasis(camera),v=skyVector(point),z=dot(v,basis.forward);if(z<=.015)return null;const scale=height/(2*Math.tan(camera.fov*Math.PI/360));return {x:width/2+scale*dot(v,basis.right)/z,y:height/2-scale*dot(v,basis.up)/z};}
const corners=(w,h)=>[{x:0,y:0},{x:w,y:0},{x:w,y:h},{x:0,y:h}];
function elevationAt(p,camera,width,height){const b=viewBasis(camera),scale=height/(2*Math.tan(camera.fov*Math.PI/360));return b.forward[2]+b.right[2]*(p.x-width/2)/scale-b.up[2]*(p.y-height/2)/scale;}
export function horizonPolygon(camera,width,height,{sky=true}={}){const polygon=corners(width,height),result=[],sign=sky?1:-1;for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length],za=elevationAt(a,camera,width,height)*sign,zb=elevationAt(b,camera,width,height)*sign;if(za>=0)result.push(a);if((za>=0)!==(zb>=0)){const f=za/(za-zb);result.push({x:a.x+f*(b.x-a.x),y:a.y+f*(b.y-a.y)});}}return result;}
export function horizonLine(camera,width,height){const polygon=corners(width,height),result=[];for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length],za=elevationAt(a,camera,width,height),zb=elevationAt(b,camera,width,height);if(Math.abs(za)<1e-10)result.push(a);if(za*zb<0){const f=za/(za-zb);result.push({x:a.x+f*(b.x-a.x),y:a.y+f*(b.y-a.y)});}}return result.filter((p,i)=>result.findIndex(q=>Math.hypot(p.x-q.x,p.y-q.y)<.01)===i).slice(0,2);}

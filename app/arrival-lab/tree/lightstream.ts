import * as T from 'three';
import {createStreamEffect} from './lightstream-effects';
import {routes,type IslandId,type Route} from './topology';

/** The route curve is authoritative for travel, tube sections, strands and portal attachments. */
export const streamSection={radius:3.25,strandRadius:2.96,segments:128,radialSegments:32};
const routeFrames=new WeakMap<Route,ReturnType<T.Curve<T.Vector3>['computeFrenetFrames']>>();
export function lightstreamSection(route:Route,u:number){
 let frames=routeFrames.get(route);if(!frames){frames=route.curve.computeFrenetFrames(streamSection.segments,false);routeFrames.set(route,frames);}
 u=Number.isFinite(u)?T.MathUtils.clamp(u,0,1):0;
 const f=u*streamSection.segments,a=Math.floor(f),b=Math.min(streamSection.segments,a+1),tangent=route.curve.getTangentAt(u).normalize();
 if(!Number.isFinite(tangent.lengthSq())||tangent.lengthSq()<1e-12)tangent.set(0,0,1);
 const normal=frames.normals[a]!.clone().lerp(frames.normals[b]!,f-a).projectOnPlane(tangent).normalize(),binormal=new T.Vector3().crossVectors(tangent,normal).normalize();
 if(normal.lengthSq()<1e-10){normal.set(Math.abs(tangent.y)<.9?0:1,Math.abs(tangent.y)<.9?1:0,0).projectOnPlane(tangent).normalize();binormal.crossVectors(tangent,normal).normalize();}
 const center=route.curve.getPointAt(u),rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(normal,binormal,tangent));
 return {center,tangent,normal,binormal,rotation,radius:streamSection.radius};
}
export function portalAttachment(route:Route,endpoint:0|1){const section=lightstreamSection(route,endpoint);return {...section,endpoint,platform:section.center.clone().add(new T.Vector3(0,-1.65+.08,0))};}

export function createLightstream(root:T.Group){
 const networks=routes.map(route=>{const effect=createStreamEffect(route,u=>lightstreamSection(route,u),streamSection.radius);root.add(effect.group);return Object.assign(effect,{route,tier:'FULL'});});
 const corridors=new Map(routes.map(route=>[route.id,{
  start:route.curve.getPointAt(0),
  axis:route.curve.getTangentAt(0),
  length:route.length,
 }]));
 let isolatedRoute:string|undefined;
 function isolate(routeId?:string){
  if(routeId===isolatedRoute)return;
  isolatedRoute=routeId;
  const corridor=routeId===undefined?undefined:corridors.get(routeId);
  for(const {route,uniforms} of networks){
   if(corridor&&route.id!==routeId){
    uniforms.uIsolationStart.value.copy(corridor.start);
    uniforms.uIsolationAxis.value.copy(corridor.axis);
    uniforms.uIsolationLength.value=corridor.length;
   }else uniforms.uIsolationLength.value=0;
  }
 }
 let previous=0,travelSpeed=1;
 return {networks,setTravelSpeed(speed:number){travelSpeed=Number.isFinite(speed)?T.MathUtils.clamp(speed,1,1.35):1;},setPointScale(scale:number){if(Number.isFinite(scale)&&scale>0)for(const n of networks)n.uniforms.uPx.value=scale;},update(time:number,current:IslandId,position:T.Vector3,activeRoute?:string,reduced=false,fraction=0,quality:'low'|'medium'|'high'='high'){
 isolate(activeRoute);
 const dt=Math.min(.05,Math.max(0,time-previous));previous=time;
 for(const n of networks){n.update(dt,time,position,n.route.id===activeRoute,fraction,current===n.route.to,reduced,quality,travelSpeed);n.tier=n.route.id===activeRoute||n.uniforms.uRich.value>.1?'FULL':'DORMANT';}
 },dispose(){isolate();networks.forEach(n=>n.dispose());}};
}

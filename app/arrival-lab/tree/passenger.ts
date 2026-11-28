import * as T from 'three';
import {canStartTraversal, traversalOwner} from '../traversal';
import {progress, type IslandId, type Route} from './topology';
export function createPassenger(){
 let yaw=0,pitch=0,fraction=0;
 let trip:{route:Route;reverse:boolean;elapsed:number;origin:T.Vector3;rotation:T.Quaternion}|null=null;
 return {look(dx:number,dy:number){if(!trip)return;yaw=T.MathUtils.clamp(yaw-dx*.002,-.65,.65);pitch=T.MathUtils.clamp(pitch-dy*.002,-.35,.35);},get progress(){return trip?fraction:0;},get active(){return !!trip;},get route(){return trip?.route;},get destination(){return trip?(trip.reverse?trip.route.from:trip.route.to):undefined;},get owner(){return traversalOwner({skytube:!!trip});},
 start(route:Route,from:IslandId,camera:T.PerspectiveCamera){if(!canStartTraversal({skytube:!!trip})||(from!==route.from&&from!==route.to)||camera.position.distanceTo(from===route.from?route.start:route.end)>3)return false;yaw=pitch=fraction=0;trip={route,reverse:from===route.to,elapsed:0,origin:camera.position.clone(),rotation:camera.quaternion.clone()};return true;},
 update(dt:number,camera:T.PerspectiveCamera,reduced:boolean):IslandId|undefined{
 if(!trip)return;const t=trip,previous=t.elapsed;t.elapsed+=Math.max(0,Math.min(dt,.1));
 const travelDt=Math.max(0,t.elapsed-.9)-Math.max(0,previous-.9);fraction=Math.min(1,fraction+travelDt/(t.route.duration*(reduced?1.6:1)));
 const u=fraction,s=progress(u),v=t.reverse?1-s:s;
 camera.position.copy(t.route.curve.getPointAt(v));
 if(t.elapsed<.9)camera.position.lerpVectors(t.origin,camera.position,progress(t.elapsed/.9));
 const tangent=t.route.curve.getTangentAt(v).multiplyScalar(t.reverse?-1:1);tangent.y=0;tangent.normalize();
 const target=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(),tangent,new T.Vector3(0,1,0)));
 // Blend departure heading without roll or vertical pitching. No FOV animation.
 camera.quaternion.copy(t.rotation).slerp(target,progress(Math.min(1,u*5)));
 const lookWeight=1-progress(Math.max(0,(u-.82)/.18));camera.quaternion.multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch*lookWeight,yaw*lookWeight,0,'YXZ')));
 if(u===1){const destination=t.reverse?t.route.from:t.route.to;trip=null;return destination;}
 },cancel(){trip=null;}};
}

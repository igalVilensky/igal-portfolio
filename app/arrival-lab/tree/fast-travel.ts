import type * as T from 'three';
import {fastTravelDestination} from './discovery';
import {islandById,type IslandId} from './topology';
/** Synchronous commit: all island geometry already belongs to the world. Input
 * stays suspended until detail activation, support reset and look sync finish. */
export function performFastTravel(id:IslandId,visited:ReadonlySet<IslandId>,context:{
 ready:boolean;busy:boolean;camera:T.PerspectiveCamera;
 canWalk:(p:T.Vector3)=>boolean;begin:()=>void;reset:()=>void;setCurrent:(id:IslandId)=>void;
 activate:(id:IslandId)=>void;sync:()=>void;resume:()=>void;
}){
 const point=fastTravelDestination(id,visited,context.busy||!context.ready);
 if(!point||!context.canWalk(point))return false;
 context.begin();context.reset();context.setCurrent(id);context.camera.position.copy(point);
 const [x,y,z]=islandById(id).position;context.camera.lookAt(x,y+1.65,z-10);
 context.activate(id);context.sync();context.resume();return true;
}

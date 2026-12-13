import { OBB } from 'three/addons/math/OBB.js';
import * as T from 'three';
import { islands, type IslandId } from './topology';
import type { PhysicalObjectRegistry, WorldPlacement } from './physical-objects';
/** Conservative static broad phase; no scene traversal or bounding-box rebuild per frame. */
export function createObjectPlacement(meshes:T.Mesh[],home?:{nearby(p:T.Vector3):boolean;dynamicMeshes?:T.Mesh[]},extra?:()=>T.Object3D|undefined,registry?:PhysicalObjectRegistry) {
 const unique=[...new Set(meshes)];
 const solid=(mesh:T.Mesh)=>{mesh.geometry.computeBoundingBox();return {mesh,bounds:new T.Box3().setFromObject(mesh),obb:new OBB().fromBox3(mesh.geometry.boundingBox!).applyMatrix4(mesh.matrixWorld)};};
 const solids=unique.map(solid);
 const dynamic=(home?.dynamicMeshes||[]).map(mesh=>{mesh.updateWorldMatrix(true,false);const entry=solid(mesh);solids.push(entry);return {entry,matrix:mesh.matrixWorld.clone()};});
 let extraReady=false;
 function ensureExtra(){for(const d of dynamic){d.entry.mesh.updateWorldMatrix(true,false);if(!d.matrix.equals(d.entry.mesh.matrixWorld)){Object.assign(d.entry,solid(d.entry.mesh));d.matrix.copy(d.entry.mesh.matrixWorld);}}const root=extra?.();if(root&&!extraReady){root.updateMatrixWorld(true);root.traverse(o=>{if(o instanceof T.Mesh&&!o.userData.id)solids.push(solid(o));});extraReady=true;}}
 const ray=new T.Raycaster(),direction=new T.Vector3(),normal=new T.Vector3(),box=new T.Box3(),low=new T.Vector3(),high=new T.Vector3();
 const place=(camera:T.PerspectiveCamera,radius:number,height:number,island:IslandId,_ignore?:T.Object3D,footprint?:{x:number;z:number}):WorldPlacement|undefined=>{
  ensureExtra();camera.getWorldDirection(direction);ray.set(camera.position,direction);ray.far=2.7;
  const nearby=solids.filter(s=>s.bounds.distanceToPoint(camera.position)<3.2);
  const hits=ray.intersectObjects(nearby.map(s=>s.mesh),false);
  let position:T.Vector3|undefined,support:T.Object3D|undefined;
  if(hits.length){const hit=hits[0]!;if(!hit.face)return;normal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);if(normal.y<.85)return;position=hit.point.clone();support=hit.object;}
  else if(direction.y<-.05){const t=(-.1-camera.position.y)/direction.y;if(t>0&&t<=2.7)position=camera.position.clone().addScaledVector(direction,t);}
  if(!position)return;
  const land=islands.find(i=>i.id===island)!;
  if(Math.hypot(position.x-land.position[0],(position.z-land.position[2])/land.stretch)>land.radius*.85-radius)return;
  if(!valid(position,footprint||{x:radius,z:radius},height,_ignore))return;

  return {position,environment:home?.nearby(position)?'tiferet-house':'island-exterior',support};
 };
 /** Shared support/clearance authority, including adapters' initial and restored poses. */
 function valid(position:T.Vector3,half:{x:number;z:number},height:number,ignore?:T.Object3D){
  ensureExtra();
  const nearby=solids.filter(s=>s.bounds.distanceToPoint(position)<Math.max(1,height));
  if(!clearance(position,half,height,ignore))return false;
  for(const [x,z] of [[-half.x,-half.z],[-half.x,half.z],[half.x,-half.z],[half.x,half.z]]){
   low.set(position.x+x!,position.y+.03,position.z+z!);ray.set(low,normal.set(0,-1,0));ray.far=.07;
   if(position.y>0&&!ray.intersectObjects(nearby.map(s=>s.mesh),false).length)return false;
  }
  return true;
 }

 function clearance(position:T.Vector3,half:{x:number;z:number},height:number,ignore?:T.Object3D){
  ensureExtra();const nearby=solids.filter(s=>s.bounds.distanceToPoint(position)<Math.max(1,height));
  box.set(low.set(position.x-half.x,position.y+.008,position.z-half.z),high.set(position.x+half.x,position.y+height,position.z+half.z));
  if(nearby.some(s=>s.bounds.max.y>position.y+.02&&s.bounds.intersectsBox(box)&&s.obb.intersectsBox3(box)))return false;
  if(registry?.overlaps(position,half,height,ignore))return false;
  return true;
 }

 function visible(from:T.Vector3,to:T.Vector3,radius:number){ensureExtra();direction.copy(to).sub(from);ray.far=Math.max(0,direction.length()-radius);ray.set(from,direction.normalize());return !ray.intersectObjects(solids.filter(s=>s.bounds.distanceToPoint(from)<3.2).map(s=>s.mesh),false).length;}
 function step(position:T.Vector3,velocity:T.Vector3,radius:number,height:number,island:IslandId,dt:number){
  ensureExtra();const land=islands.find(i=>i.id===island)!;const count=Math.max(1,Math.ceil(Math.min(dt,.05)/.008));const delta=Math.min(dt,.05)/count;
  for(let n=0;n<count;n++){
   const old=position.clone();velocity.y-=9.8*delta;position.addScaledVector(velocity,delta);
   if(Math.hypot(position.x-land.position[0],(position.z-land.position[2])/land.stretch)>land.radius*.85-radius)return 'recover';
   for(const {bounds:b,obb} of solids){
    if(b.max.y<=0||position.x+radius<=b.min.x||position.x-radius>=b.max.x||position.z+radius<=b.min.z||position.z-radius>=b.max.z||position.y>=b.max.y||position.y+height<=b.min.y)continue;
    box.set(low.set(position.x-radius,position.y,position.z-radius),high.set(position.x+radius,position.y+height,position.z+radius));if(!obb.intersectsBox3(box))continue;
    if(velocity.y<=0&&old.y>=b.max.y-.02){position.y=b.max.y;velocity.set(0,0,0);return 'settled';}
    position.copy(old);velocity.x*= -.25;velocity.z*= -.25;break;
   }
   if(position.y<=-.1){position.y=-.1;velocity.set(0,0,0);return 'settled';}
  }
  return 'moving';
 }
 return Object.assign(place,{valid,clearance,visible,step,environment:(p:T.Vector3)=>home?.nearby(p)?'tiferet-house':'island-exterior'});
}


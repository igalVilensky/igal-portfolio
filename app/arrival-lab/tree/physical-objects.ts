import * as T from 'three';
import { islands, type IslandId } from './topology';
export type Pose = [number, number, number];
export type ObjectLifecycle = 'placed'|'held'|'dropped'|'moving'|'stored';
export interface PhysicalObjectData {
 version: 1; id: string; type: string; reconstruction: unknown; appearance: unknown;
 origin: string; island: IslandId; environment: string;
 position: Pose; rotation: Pose; scale: Pose;
 capabilities: { pickup: boolean; rotate: boolean; throw: boolean };
 state: ObjectLifecycle; persistent: boolean;
}
export interface WorldPlacement { position: T.Vector3; environment: string }
const pose=(v:unknown,scale=false):v is Pose=>Array.isArray(v)&&v.length===3&&v.every(n=>typeof n==='number'&&Number.isFinite(n)&&(scale?n>0&&n<=100:Math.abs(n)<=10000));
export function validPhysicalData(v:unknown):v is PhysicalObjectData {
 const d=v as PhysicalObjectData;
 return !!d&&d.version===1&&typeof d.id==='string'&&d.id.length>0&&d.id.length<=96&&typeof d.type==='string'&&typeof d.origin==='string'&&typeof d.environment==='string'&&islands.some(i=>i.id===d.island)&&pose(d.position)&&pose(d.rotation)&&pose(d.scale,true)&&['placed','held','dropped','moving','stored'].includes(d.state)&&typeof d.persistent==='boolean'&&!!d.capabilities&&['pickup','rotate','throw'].every(k=>typeof d.capabilities[k as keyof typeof d.capabilities]==='boolean');
}
/** Logical data survives representation unloading. Meshes are borrowed from each type adapter. */
export class PhysicalObjectRegistry {
 private data=new Map<string,PhysicalObjectData>();
 private meshes=new Map<string,T.Object3D>();
 private heldId:string|undefined;
 register(value:PhysicalObjectData,mesh?:T.Object3D){
  if(!validPhysicalData(value))throw new Error('Invalid physical object');
  if(this.data.has(value.id))throw new Error('Duplicate physical object ID');
  this.data.set(value.id,structuredClone(value));if(mesh)this.attach(value.id,mesh);
 }
 attach(id:string,mesh:T.Object3D){if(!this.data.has(id))throw new Error('Unknown physical object');if(this.meshes.has(id)&&this.meshes.get(id)!==mesh)throw new Error('Duplicate physical representation');this.meshes.set(id,mesh);}
 unload(id:string){if(id===this.heldId)return false;this.meshes.get(id)?.removeFromParent();this.meshes.delete(id);return true;}
 pickup(id:string){if(this.heldId&&this.heldId!==id)throw new Error('Hands occupied');const d=this.data.get(id);if(!d?.capabilities.pickup)throw new Error('Object cannot be carried');this.heldId=id;d.state='held';}
 release(id:string,state:ObjectLifecycle='placed'){const d=this.data.get(id);if(!d)throw new Error('Unknown physical object');if(this.heldId===id)this.heldId=undefined;d.state=state;}
 update(id:string,patch:Partial<Pick<PhysicalObjectData,'island'|'environment'|'position'|'rotation'|'scale'>>){const d=this.data.get(id);if(!d)throw new Error('Unknown physical object');const next={...d,...patch};if(!validPhysicalData(next))throw new Error('Invalid physical transform');Object.assign(d,structuredClone(patch));}
 get(id:string){const d=this.data.get(id);return d?structuredClone(d):undefined;}
 remove(id:string){this.meshes.get(id)?.removeFromParent();this.meshes.delete(id);this.data.delete(id);if(this.heldId===id)this.heldId=undefined;}
 island(id:string){return this.data.get(id)?.island;}
 get held(){return this.heldId;}
 snapshot(){return {version:1,objects:[...this.data.values()].map(d=>({...structuredClone(d),state:d.state==='held'||d.state==='moving'||d.state==='dropped'?'placed':d.state}))};}
 clear(){for(const mesh of this.meshes.values())mesh.removeFromParent();this.meshes.clear();this.data.clear();this.heldId=undefined;}
}

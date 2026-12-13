import * as T from 'three';
import type {PhysicalObjectRegistry,PhysicalObjectData} from '../physical-objects';
import type {createObjectPlacement} from '../object-placement';
import {companionCopy} from './companion-copy';
import type {createDomestic} from './domestic';
import {islands,type IslandId,type Locale} from '../topology';

export const fridgeCopy={
 en:{pick:'Pick up',place:'Place product',blocked:'Aim at a clear support surface',milk:'milk',water:'water',juice:'orange juice',cheese:'cheese',butter:'butter',yogurt:'yogurt',eggs:'eggs',apple:'apple',catfood:'Mango’s cat food',tomato:'tomato',cucumber:'cucumber'},
 de:{pick:'Nehmen:',place:'Lebensmittel abstellen',blocked:'Auf eine freie Ablagefläche zielen',milk:'Milch',water:'Wasser',juice:'Orangensaft',cheese:'Käse',butter:'Butter',yogurt:'Joghurt',eggs:'Eier',apple:'Apfel',catfood:'Mangos Katzenfutter',tomato:'Tomate',cucumber:'Gurke'},
 ru:{pick:'Взять:',place:'Поставить продукт',blocked:'Наведите на свободную поверхность',milk:'молоко',water:'воду',juice:'апельсиновый сок',cheese:'сыр',butter:'масло',yogurt:'йогурт',eggs:'яйца',apple:'яблоко',catfood:'корм Манго',tomato:'помидор',cucumber:'огурец'}
} satisfies Record<Locale,Record<string,string>>;
type Surface={id:string;node:T.Object3D;y:number;min:number[];max:number[]};
type Food={id:string;kind:keyof Omit<typeof fridgeCopy.en,'pick'|'place'|'blocked'>;mesh:T.Group;home:{surface:string;x:number;z:number};half:{x:number;z:number};height:number;safe:T.Vector3;rotation:number;island:IslandId;surface?:string;local:T.Vector3};
const storageKey='tree.fridge-food.v1';
/** Food type adapter: one registry, one shared support validator, last-safe reconstruction. */
export function createFridgeFood(domestic:ReturnType<typeof createDomestic>,registry:PhysicalObjectRegistry,scene:T.Scene,placement:ReturnType<typeof createObjectPlacement>){
 const model=domestic.fridge,root=new T.Group();root.name='Harmony · portable refrigerator products';scene.add(root);
 const items:Food[]=[];let held:Food|undefined,heldAngle=0,disposed=false;
 let lastIsland:IslandId|undefined,lastOpen:boolean|undefined;
 const direction=new T.Vector3(),worldPosition=new T.Vector3();
 const ringGeometry=new T.RingGeometry(.065,.075,24),ringMaterial=new T.MeshBasicMaterial({color:'#9ac7ae',side:T.DoubleSide,depthWrite:false}),ring=new T.Mesh(ringGeometry,ringMaterial);ring.rotation.x=-Math.PI/2;ring.visible=false;root.add(ring);
 const surfaces=model.surfaces as Map<string,Surface>;
 const surfacePose=(s:Surface,p:T.Vector3)=>{s.node.updateWorldMatrix(true,false);return s.node.localToWorld(p.clone());};
 function halfWorld(f:Food,angle=f.rotation){const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));return {x:c*f.half.x+s*f.half.z,z:s*f.half.x+c*f.half.z};}
 function surfaceAngle(s:Pick<Surface,'node'>){return new T.Euler().setFromQuaternion(s.node.getWorldQuaternion(new T.Quaternion()),'YXZ').y;}
 function data(f:Food):PhysicalObjectData{return {version:1,id:f.id,type:'fridge-food',reconstruction:{version:1,kind:f.kind},appearance:{reference:'family-fridge'},origin:'tiferet:kitchen',island:f.island,environment:f.surface?'refrigerator':'tiferet-house',position:f.safe.toArray(),rotation:[0,f.rotation,0],scale:[1,1,1],capabilities:{pickup:true,rotate:true,throw:false},state:'placed',persistent:true};}
 function sync(f:Food,write=true){if(f.surface){const s=surfaces.get(f.surface)!;f.safe.copy(surfacePose(s,f.local));f.rotation=surfaceAngle(s);}if(f!==held){f.mesh.visible=f.island===lastIsland&&(!f.surface||model.door.angle>.02);f.mesh.position.copy(f.safe);f.mesh.rotation.set(0,f.rotation,0);f.mesh.updateWorldMatrix(true,true);}if(write)registry.update(f.id,{position:f.safe.toArray(),rotation:[0,f.rotation,0],island:f.island,environment:f.surface?'refrigerator':placement.environment(f.safe)});}
 function localFits(f:Food,s:Surface,p:T.Vector3){return p.x-f.half.x>=s.min[0]!+.001&&p.x+f.half.x<=s.max[0]!-.001&&p.z-f.half.z>=s.min[1]!+.001&&p.z+f.half.z<=s.max[1]!-.001;}
 function supported(f:Food,p:T.Vector3,angle:number){return placement.valid(p,halfWorld(f,angle),f.height,f.mesh);}
 function homePose(f:Food){const s=surfaces.get(f.home.surface)!;const p=new T.Vector3(f.home.x,s.y,f.home.z);return {s,p};}
 // Every default must pass the same support/clearance/overlap validator as a player placement.
 for(const source of model.items.values()){
  const mesh=source.mesh as T.Group;mesh.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(mesh),size=b.getSize(new T.Vector3());
  const f:Food={...source,half:{x:Math.max(Math.abs(b.min.x),Math.abs(b.max.x))+.002,z:Math.max(Math.abs(b.min.z),Math.abs(b.max.z))+.002},height:size.y+.002,safe:new T.Vector3(),local:new T.Vector3(),rotation:0,island:'tiferet'};
  root.add(mesh);const {s,p}=homePose(f);if(!localFits(f,s,p)||!supported(f,surfacePose(s,p),surfaceAngle(s)))throw new Error('Invalid refrigerator initial placement: '+f.id);
  f.surface=s.id;f.local.copy(p);f.safe.copy(surfacePose(s,p));f.rotation=surfaceAngle(s);mesh.position.copy(f.safe);mesh.rotation.y=f.rotation;mesh.updateWorldMatrix(true,true);registry.register(data(f),mesh);mesh.visible=false;items.push(f);
 }
 function save(){try{localStorage.setItem(storageKey,JSON.stringify({version:1,items:items.map(f=>({...data(f),surface:f.surface,local:f.local.toArray()}))}));}catch{/* Session remains usable without durable storage. */}}
 function restore(){
  let saved:any;try{saved=JSON.parse(localStorage.getItem(storageKey)||'null');}catch{return;}if(saved?.version!==1||!Array.isArray(saved.items))return;
  // Reconstruct as one transaction, so valid swaps never collide with obsolete defaults.
  for(const f of items){registry.remove(f.id);root.add(f.mesh);}
  for(const f of items){const d=saved.items.find((v:any)=>v?.id===f.id);if(d?.type!=='fridge-food'||d.reconstruction?.version!==1||d.reconstruction.kind!==f.kind||!Array.isArray(d.position)||d.position.length!==3||!d.position.every((n:unknown)=>typeof n==='number'&&Number.isFinite(n))||!Array.isArray(d.rotation)||!Number.isFinite(d.rotation[1]))continue;
   const land=islands.find(i=>i.id===d.island);if(!land)continue;
   const p=new T.Vector3().fromArray(d.position);if(Math.hypot(p.x-land.position[0],(p.z-land.position[2])/land.stretch)>land.radius*.85-Math.max(f.half.x,f.half.z)||p.y<-.11||p.y>20)continue;
   if(d.surface){const s=surfaces.get(d.surface);if(!s||d.island!=='tiferet'||!Array.isArray(d.local)||d.local.length!==3||!d.local.every(Number.isFinite))continue;const local=new T.Vector3().fromArray(d.local);if(Math.abs(local.y-s.y)>.001||!localFits(f,s,local))continue;const world=surfacePose(s,local);if(!supported(f,world,surfaceAngle(s)))continue;f.surface=s.id;f.local.copy(local);
   }else{if(!supported(f,p,d.rotation[1]))continue;f.surface=undefined;f.safe.copy(p);f.rotation=d.rotation[1];}
   f.island=d.island;sync(f,false);
  }
  // Register validated saved arrangements before repairing rejected/conflicting records.
  const repair:Food[]=[];
  for(const f of items){if(supported(f,f.safe,f.rotation)){registry.register(data(f),f.mesh);}else repair.push(f);}
  for(const f of repair){let found=false;const preferred=homePose(f);const candidates=[preferred.s,...surfaces.values()].filter((s,i,a)=>a.indexOf(s)===i);
   for(const s of candidates){const points=[s.id===f.home.surface?preferred.p:new T.Vector3((s.min[0]!+s.max[0]!)/2,s.y,(s.min[1]!+s.max[1]!)/2)];
    for(let x=s.min[0]!+f.half.x+.002;x<=s.max[0]!-f.half.x-.002;x+=.025)for(let z=s.min[1]!+f.half.z+.002;z<=s.max[1]!-f.half.z-.002;z+=.025)points.push(new T.Vector3(x,s.y,z));
    for(const local of points){const p=surfacePose(s,local),angle=surfaceAngle(s);if(localFits(f,s,local)&&supported(f,p,angle)){f.surface=s.id;f.local.copy(local);f.island='tiferet';sync(f,false);registry.register(data(f),f.mesh);found=true;break;}}
    if(found)break;
   }
   if(!found)throw new Error('No valid recovery support for '+f.id);
  }
 }
 restore();
 function destination(camera:T.PerspectiveCamera,island:IslandId){if(!held)return;const hit=placement(camera,Math.max(held.half.x,held.half.z),held.height,island,held.mesh,halfWorld(held,heldAngle));if(!hit)return;
  const raw=hit.support?.userData.surface as Surface|undefined;
  if(raw&&surfaces.has(raw.id)){if(model.door.angle<.55||model.door.moving)return;raw.node.updateWorldMatrix(true,false);const local=raw.node.worldToLocal(hit.position.clone());local.y=raw.y;if(!localFits(held,raw,local))return;
   if(raw.id.startsWith('door.')){const closed=model.root.localToWorld(new T.Vector3(local.x-.35,local.y,.34+local.z));const angle=surfaceAngle({node:model.root});if(!placement.clearance(closed,halfWorld(held,angle),held.height,held.mesh))return;}
   const position=surfacePose(raw,local),angle=surfaceAngle(raw);if(!supported(held,position,angle))return;return {...hit,position,surface:raw.id,local,angle};}
  // Only explicitly authored fridge storage surfaces own food within its cabinet.
  const local=model.root.worldToLocal(hit.position.clone());if(island==='tiferet'&&Math.abs(local.x)<.38&&Math.abs(local.z)<.4&&local.y<2)return;
  return {...hit,surface:undefined,local:undefined,angle:heldAngle};
 }
 function release(f:Food){held=undefined;sync(f);registry.release(f.id);ring.visible=false;save();}
 function recover(){if(!held)return;release(held);}
 function activate(id:string,camera:T.PerspectiveCamera,island:IslandId,occupied=false){
  if(disposed)return false;
  if(id==='food-place'&&held){const hit=destination(camera,island);if(hit){const f=held;f.surface=hit.surface;f.safe.copy(hit.position);f.rotation=hit.angle;f.island=island;if(hit.local)f.local.copy(hit.local);release(f);}return true;}
  const f=items.find(f=>f.id===id);if(!f||held||occupied||registry.held||f.island!==island||f.safe.distanceTo(camera.position)>3.2||f.surface&&(model.door.angle<.55||model.door.moving)||!placement.visible(camera.position,f.safe.clone().add(new T.Vector3(0,f.height/2,0)),Math.min(f.half.x,f.half.z)))return false;
  held=f;heldAngle=f.rotation;registry.pickup(f.id);save();return true;
 }
 const doorRay=new T.Raycaster(),center=new T.Vector2();
 function aimedDoor(camera:T.PerspectiveCamera,aim?:T.Raycaster){
  if(model.root.getWorldPosition(worldPosition).distanceToSquared(camera.position)>25)return false;model.doorMesh.updateWorldMatrix(true,false);
  if(!aim){doorRay.setFromCamera(center,camera);aim=doorRay;}
  const hit=aim.intersectObject(model.doorMesh,true)[0];return !!hit&&hit.distance<3.2&&placement.visible(camera.position,hit.point,.02);
 }
 function feeding(camera:T.PerspectiveCamera){return held?.kind==='catfood'&&!domestic.full&&domestic.bowl.getWorldPosition(worldPosition).distanceTo(camera.position)<2.7;}
 function use(camera:T.PerspectiveCamera,island:IslandId,aim?:T.Raycaster){if(feeding(camera)){
  const ray=aim||doorRay;if(!aim)ray.setFromCamera(center,camera);if(ray.intersectObject(domestic.bowl,true).length&&placement.visible(camera.position,domestic.bowl.getWorldPosition(worldPosition).add(new T.Vector3(0,.1,0)),.25))return domestic.activate('cat-bowl');
 }if(held&&aimedDoor(camera,aim))return domestic.activate('fridge');return activate('food-place',camera,island);}
 domestic.connectFood({carried:()=>held?.kind==='catfood',feed:()=>{if(!held||held.kind!=='catfood')return false;
  // The reusable container remains the same object; feeding creates the existing atomic portion.
  release(held);return true;
 }});
 function nearest(camera:T.PerspectiveCamera,island:IslandId,lang:Locale,aim?:T.Raycaster){const c=fridgeCopy[lang];
  if(held)return {id:'food-place',title:feeding(camera)&&aim?.intersectObject(domestic.bowl,true).length?companionCopy[lang].bowl:aimedDoor(camera,aim)?(model.door.target?companionCopy[lang].fridgeClose:companionCopy[lang].fridgeOpen):destination(camera,island)?c.place:c.blocked,body:'',position:camera.position.clone(),mesh:held.mesh};
  return items.filter(f=>f.island===island&&(!f.surface||model.door.angle>=.55&&!model.door.moving)&&f.safe.distanceTo(camera.position)<3.2&&(!aim||aim.intersectObject(f.mesh,true).length)&&placement.visible(camera.position,f.safe.clone().add(new T.Vector3(0,f.height/2,0)),Math.min(f.half.x,f.half.z))).map(f=>({id:f.id,title:c.pick+' '+c[f.kind],body:'',position:f.safe.clone(),mesh:f.mesh}))[0];
 }
 function update(dt:number,camera:T.PerspectiveCamera,island:IslandId,enabled:boolean){if(disposed)return;
  const moving=domestic.updateFridge(Math.min(dt,.05),camera.position);if(moving)for(const f of items)if(f.surface?.startsWith('door.'))sync(f);
  const open=model.door.angle>.02;if(lastIsland!==island||lastOpen!==open){for(const f of items)f.mesh.visible=f===held||f.island===island&&(!f.surface||open);lastIsland=island;lastOpen=open;}
  ring.visible=false;if(!held)return;held.mesh.visible=true;camera.getWorldDirection(direction);held.mesh.position.copy(camera.position).addScaledVector(direction,.65);held.mesh.position.y-=.3;held.mesh.rotation.set(0,heldAngle,0);
  if(enabled){const hit=destination(camera,island);if(hit){ring.position.copy(hit.position);ring.position.y+=.004;ring.visible=true;}}
 }
 return {items,root,activate,nearest,update,recover,save,use,get held(){return !!held;},turn(){if(held)heldAngle+=Math.PI/2;},dispose(){if(disposed)return;recover();save();disposed=true;for(const f of items)registry.remove(f.id);root.removeFromParent();ringGeometry.dispose();ringMaterial.dispose();}};
}

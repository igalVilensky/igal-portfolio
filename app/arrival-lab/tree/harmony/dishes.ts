import * as T from 'three';
import type {PhysicalObjectRegistry, PhysicalObjectData} from '../physical-objects';
import type {createObjectPlacement} from '../object-placement';
import {islands,type IslandId,type Locale} from '../topology';

export const kitchenCopy={
 en:{open:'Open cupboard',close:'Close cupboard',plate:'Pick up plate',cup:'Pick up cup',place:'Place dish',blocked:'Aim at a clear support surface',rearOpen:'Open courtyard door',rearClose:'Close courtyard door'},
 de:{open:'Schrank öffnen',close:'Schrank schließen',plate:'Teller nehmen',cup:'Tasse nehmen',place:'Geschirr abstellen',blocked:'Auf eine freie Ablagefläche zielen',rearOpen:'Hoftür öffnen',rearClose:'Hoftür schließen'},
 ru:{open:'Открыть шкаф',close:'Закрыть шкаф',plate:'Взять тарелку',cup:'Взять чашку',place:'Поставить посуду',blocked:'Наведите на свободную поверхность',rearOpen:'Открыть дверь во двор',rearClose:'Закрыть дверь во двор'}
} satisfies Record<Locale,Record<string,string>>;
const storageKey='tree.kitchen-dishes.v1';
type Dish={id:string;kind:'plate'|'cup';mesh:T.Group;radius:number;height:number;home:T.Vector3;safe:T.Vector3;rotation:number;island:IslandId;stored:boolean};
/** Portable type adapter. Registry and placement are supplied by the existing world owner. */
export function createKitchenDishes(house:T.Group,isOpen:()=>boolean){
 const root=new T.Group();root.name='Harmony · portable kitchen dishes';
 const geometries:T.BufferGeometry[]=[],materials:T.Material[]=[];
 const own=<G extends T.BufferGeometry>(g:G)=>{geometries.push(g);return g;};
 const ceramic=new T.MeshStandardMaterial({color:'#eee6d4',roughness:.36}),blue=new T.MeshStandardMaterial({color:'#537b84',roughness:.4});materials.push(ceramic,blue);
 function part(p:T.Group,g:T.BufferGeometry,m:T.Material,y=0){const mesh=new T.Mesh(g,m);mesh.position.y=y;mesh.userData.noCollision=true;p.add(mesh);return mesh;}
 const dishes:Dish[]=[];
 for(const kind of ['plate','cup'] as const){
  const mesh=new T.Group();mesh.name='Kitchen · '+kind;root.add(mesh);
  if(kind==='plate'){
   part(mesh,own(new T.CylinderGeometry(.145,.13,.018,24)),ceramic,.009);
   part(mesh,own(new T.TorusGeometry(.14,.012,6,24)),blue,.022).rotation.x=Math.PI/2;
  }else{
   part(mesh,own(new T.CylinderGeometry(.075,.06,.12,20,1,true)),ceramic,.07).material=ceramic;
   ceramic.side=T.DoubleSide;
   part(mesh,own(new T.CylinderGeometry(.06,.06,.015,20)),ceramic,.012);
   part(mesh,own(new T.TorusGeometry(.074,.006,6,24)),blue,.13).rotation.x=Math.PI/2;
   const handle=part(mesh,own(new T.TorusGeometry(.045,.012,6,16)),blue,.072);handle.position.x=.09;
  }
  dishes.push({id:'harmony-dish-'+kind,kind,mesh,radius:kind==='plate'?.16:.15,height:kind==='plate'?.035:.14,home:new T.Vector3(kind==='plate'?9.65:10.35,.17,3.8),safe:new T.Vector3(),rotation:0,island:'tiferet',stored:true});
 }
 let registry:PhysicalObjectRegistry|undefined,placement:ReturnType<typeof createObjectPlacement>|undefined,held:Dish|undefined,disposed=false;
 const ray=new T.Raycaster(),direction=new T.Vector3();
 const ring=new T.Mesh(own(new T.RingGeometry(.17,.185,32)),new T.MeshBasicMaterial({color:'#9ac7ae',side:T.DoubleSide,depthWrite:false}));materials.push(ring.material);ring.rotation.x=-Math.PI/2;ring.visible=false;root.add(ring);
 function data(d:Dish):PhysicalObjectData{return {version:1,id:d.id,type:'kitchen-dish',reconstruction:{version:1,kind:d.kind},appearance:{ceramic:'ivory',trim:'blue'},origin:'tiferet:kitchen',island:d.island,environment:d.stored?'kitchen-cupboard':'tiferet-house',position:d.safe.toArray(),rotation:[0,d.rotation,0],scale:[1,1,1],capabilities:{pickup:true,rotate:true,throw:false},state:'placed',persistent:true};}
 function save(){if(!registry)return;try{localStorage.setItem(storageKey,JSON.stringify({version:1,dishes:dishes.map(d=>({...data(d),stored:d.stored}))}));}catch{/* Session remains usable without storage. */}}
 function bind(r:PhysicalObjectRegistry,scene:T.Scene,p:ReturnType<typeof createObjectPlacement>){
  if(registry||disposed)return;registry=r;placement=p;scene.add(root);house.updateWorldMatrix(true,false);
  let saved:unknown;try{saved=JSON.parse(localStorage.getItem(storageKey)||'null');}catch{}
  for(const d of dishes){
   d.safe.copy(house.localToWorld(d.home.clone()));
   const entries=(saved as {version?:number;dishes?:unknown[]})?.version===1?(saved as {dishes?:unknown[]}).dishes:undefined;
   const record=Array.isArray(entries)?entries.find((v:any)=>v?.id===d.id) as any:undefined;
   // Only this adapter's fixed types and validated, supported island poses are reconstructed.
   if(record?.type==='kitchen-dish'&&record.reconstruction?.version===1&&record.reconstruction.kind===d.kind&&record.island&&typeof record.stored==='boolean'&&Array.isArray(record.position)&&record.position.length===3&&record.position.every((n:unknown)=>typeof n==='number'&&Number.isFinite(n))&&Array.isArray(record.rotation)&&Number.isFinite(record.rotation[1])){
    const land=islands.find(i=>i.id===record.island);
    if(land&&Math.hypot(record.position[0]-land.position[0],(record.position[2]-land.position[2])/land.stretch)<land.radius*.85-d.radius&&record.position[1]>=-.11&&record.position[1]<20){d.safe.fromArray(record.position);d.rotation=record.rotation[1];d.island=record.island;d.stored=record.stored;}
   }
   d.mesh.position.copy(d.safe);d.mesh.rotation.y=d.rotation;registry.register(data(d),d.mesh);
  }
 }
 function recover(){if(!held)return;held.mesh.position.copy(held.safe);held.mesh.rotation.set(0,held.rotation,0);registry?.release(held.id);held=undefined;ring.visible=false;save();}
 function destination(camera:T.PerspectiveCamera,island:IslandId){if(!held||!placement)return;const hit=placement(camera,held.radius,held.height,island,held.mesh);if(hit&& !dishes.some(o=>o!==held&&!o.stored&&o.island===island&&Math.abs(o.safe.y-hit.position.y)<Math.max(o.height,held!.height)&&Math.hypot(o.safe.x-hit.position.x,o.safe.z-hit.position.z)<o.radius+held!.radius))return hit;}
 function activate(id:string,camera:T.PerspectiveCamera,island:IslandId,occupied=false){
  if(id==='dish-place'&&held){const hit=destination(camera,island);if(!hit)return true;held.safe.copy(hit.position);held.island=island;held.stored=false;held.mesh.position.copy(hit.position);held.mesh.rotation.set(0,held.rotation,0);registry!.release(held.id);registry!.update(held.id,{position:held.safe.toArray(),rotation:[0,held.rotation,0],island,environment:hit.environment});held=undefined;ring.visible=false;save();return true;}
  const d=dishes.find(d=>d.id===id);if(!d||held||occupied||registry?.held||!registry||d.stored&&!isOpen()||d.mesh.position.distanceTo(camera.position)>3.2)return false;
  held=d;registry.pickup(d.id);save();return true;
 }
 function nearest(camera:T.PerspectiveCamera,island:IslandId,lang:Locale,aim?:T.Raycaster){
  const c=kitchenCopy[lang];if(held)return {id:'dish-place',title:destination(camera,island)?c.place:c.blocked,body:'',position:camera.position.clone(),mesh:held.mesh};
  return dishes.filter(d=>d.mesh.visible&&(!d.stored||isOpen())&&d.mesh.position.distanceTo(camera.position)<3.2&&(!aim||aim.intersectObject(d.mesh,true).length)&&(!placement||placement.visible(camera.position,d.mesh.position,d.radius))).map(d=>({id:d.id,title:c[d.kind],body:'',position:d.mesh.position.clone(),mesh:d.mesh}))[0];
 }
 function update(camera:T.PerspectiveCamera,island:IslandId,enabled:boolean){
  if(!registry||disposed)return;
  for(const d of dishes)d.mesh.visible=d===held||d.island===island&&(!d.stored||isOpen());
  ring.visible=false;if(!held)return;
  camera.getWorldDirection(direction);held.mesh.position.copy(camera.position).addScaledVector(direction,.65);held.mesh.position.y-=.3;held.mesh.rotation.set(0,held.rotation,0);
  if(enabled){const hit=destination(camera,island);if(hit){ring.position.copy(hit.position);ring.position.y+=.004;ring.visible=true;}}
 }
 return {root,dishes,bind,activate,nearest,update,recover,save,get held(){return !!held;},turn(){if(held)held.rotation+=Math.PI/4;},dispose(){if(disposed)return;recover();save();disposed=true;for(const d of dishes)registry?.remove(d.id);root.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
}

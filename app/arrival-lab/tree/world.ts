import {basementOpening} from './harmony/plan';
import {standardMaterial} from './visual-foundation';
import * as T from 'three';
import {createLightstream,portalAttachment,streamSection} from './lightstream';
import {architecturalKit,buildArchitecture} from './architecture';
import {islands,routes,type IslandId} from './topology';
export function disposeTree(root:T.Object3D){const gs=new Set<T.BufferGeometry>(),ms=new Set<T.Material>();root.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();if(o instanceof T.Mesh||o instanceof T.Line||o instanceof T.Points){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material])ms.add(m);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());root.removeFromParent();}
export function createTreeWorld(scene:T.Scene){
 const root=new T.Group();root.name='Tree preview · exclusive world';scene.add(root);
 const dark=standardMaterial('#576b79',.8),gold=new T.MeshBasicMaterial({color:'#f9d595'}),approach=standardMaterial('#405866',.85),platform=new T.MeshStandardMaterial({color:'#738d98',emissive:'#27414d',emissiveIntensity:.3,roughness:.65});
 const box=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(1,1,1,32);
 function mesh(g:T.BufferGeometry,m:T.Material,parent:T.Object3D,p:number[],s:number[]=[1,1,1]){const o=new T.Mesh(g,m);o.position.set(p[0]!,p[1]!,p[2]!);o.scale.set(s[0]!,s[1]!,s[2]!);parent.add(o);return o;}
 let home:ReturnType<typeof buildArchitecture>['home'];
 const details=new Map<IslandId,T.Group>(),kit=architecturalKit();
 for(const i of islands){
 const group=new T.Group();group.position.set(...i.position);root.add(group);
 const ground=standardMaterial(i.color,.88);

 mesh(new T.ConeGeometry(i.radius*.73,46,i.sides),dark,group,[0,-42,0],[1,-1,i.stretch]);
 const detail=new T.Group();group.add(detail);details.set(i.id,detail);
 const architecture=buildArchitecture(group,detail,i,kit);if(architecture.home)home=architecture.home;
 mesh(new T.CylinderGeometry(i.radius,i.radius*.72,19,i.sides,1,!!architecture.home),ground,group,[0,-9.6,0],[1,1,i.stretch]);
 if(architecture.home){
  const outline=new T.Shape(Array.from({length:i.sides},(_,j)=>new T.Vector2(Math.sin(j/i.sides*Math.PI*2)*i.radius,-Math.cos(j/i.sides*Math.PI*2)*i.radius*i.stretch)));
  const [a,b,c,d]=basementOpening;
  const hole=[[a,c],[b,c],[b,d],[a,d]].map(([x,z])=>{const p=group.worldToLocal(architecture.home!.root.localToWorld(new T.Vector3(x,0,z)));return new T.Vector2(p.x,-p.z);});
  outline.holes.push(new T.Path(hole));const cap=new T.ShapeGeometry(outline);cap.rotateX(-Math.PI/2);
  mesh(cap,ground,group,[0,-.1,0]);
 }group.userData.island=i.id;group.userData.landmark=architecture.landmark;
 for(const routeId of Object.keys(i.stations)){
 const route=routes.find(r=>r.id===routeId)!,endpoint=route.from===i.id?0:1,attachment=portalAttachment(route,endpoint);
 const x=attachment.center.x-i.position[0],z=attachment.center.z-i.position[2],len=Math.hypot(x,z);
 const path=mesh(box,approach,group,[x/2,.08,z/2],[3,.12,len]);path.rotation.y=Math.atan2(x,z);
 mesh(cylinder,platform,group,[x,attachment.platform.y,z],[4.5,.16,4.5]);
 const rim=mesh(new T.TorusGeometry(4.3,.065,6,48),gold,group,[x,attachment.platform.y+.1,z]);rim.rotation.x=Math.PI/2;
 const portal=mesh(new T.TorusGeometry(streamSection.radius,.13,8,streamSection.radialSegments),gold,group,[x,attachment.center.y,z]);portal.quaternion.copy(attachment.rotation);portal.userData.lightstreamPortal={routeId,endpoint};
 }
 }
 root.updateMatrixWorld(true);
 const obstacles:{world:T.Box3;local:T.Box3;inverse:T.Matrix4}[]=[],jumpSolids:T.Mesh[]=[],probe=new T.Vector3();
 root.traverse(o=>{if(o instanceof T.Mesh && o.material!==gold&&!o.userData.noCollision){jumpSolids.push(o);}if(o instanceof T.Mesh && (o.userData.architecturalSolid)){
 const b=new T.Box3().setFromObject(o);if(b.min.y<1.8&&b.max.y>2){o.geometry.computeBoundingBox();const scale=o.getWorldScale(new T.Vector3()),margin=new T.Vector3(.45/scale.x,.35/scale.y,.45/scale.z);obstacles.push({world:b.clone().expandByScalar(.45),local:o.geometry.boundingBox!.clone().expandByVector(margin),inverse:o.matrixWorld.clone().invert()});}
 }});
 const neighborsByIsland=new Map(islands.map(i=>[i.id,new Set(routes.filter(r=>r.from===i.id||r.to===i.id).flatMap(r=>[r.from,r.to]))]));
 const lightstream=createLightstream(root);
 return {root,jumpSolids,home,lightstream,move(position:T.Vector3,delta:T.Vector3,current:IslandId,offset=0){
 if(current==='tiferet'&&home?.nearby(position,2))return home.move(position,delta,offset);
 const next=position.clone().add(delta);if(this.canWalk(next)){position.x=next.x;position.z=next.z;}return 1.65;
 },activity(){return {islands:Object.fromEntries([...details].map(([id,d])=>[id,d.userData.tier])),routes:Object.fromEntries(lightstream.networks.map(n=>[n.route.id,n.tier]))};},canWalk(p:T.Vector3){if(home?.nearby(p)&&!home.canWalk(p))return false;return !obstacles.some(b=>{probe.set(p.x,p.y-.65,p.z);return b.world.containsPoint(probe)&&b.local.containsPoint(probe.applyMatrix4(b.inverse));});},update(time:number,current:IslandId,position:T.Vector3,activeRoute?:string,destination?:IslandId,reduced=false,fraction=0,quality:'low'|'medium'|'high'='high'){
 lightstream.update(time,current,position,activeRoute,reduced,fraction,quality);
 home?.update(position,current==='tiferet'&&!activeRoute);
 const neighbors=neighborsByIsland.get(current)!;
 for(const [id,detail] of details){detail.userData.tier=id===current||id===destination?'FULL':neighbors.has(id)?'REDUCED':'DORMANT';detail.visible=detail.userData.tier!=='DORMANT';}

 },dispose(){home?.dispose();lightstream.dispose();disposeTree(root);}};
}

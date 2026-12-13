import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,symlink,rm,access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import ts from 'typescript';
import * as T from 'three';
const temp=await mkdtemp(join(tmpdir(),'harmony-'));after(()=>rm(temp,{recursive:true,force:true}));
await symlink(new URL('../../../../node_modules',import.meta.url),join(temp,'node_modules'),'dir');
for(const name of ['visual-foundation','playground','home','plan','terrarium','domestic','companion-copy']){
 const source=await readFile(new URL(name==='visual-foundation'?'../visual-foundation.ts':`./${name}.ts`,import.meta.url),'utf8');
 await writeFile(join(temp,name+'.mjs'),ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText.replace("'../visual-foundation'","'./visual-foundation.mjs'").replaceAll("'./playground'","'./playground.mjs'").replaceAll("'./domestic'","'./domestic.mjs'").replaceAll("'./companion-copy'","'./companion-copy.mjs'").replace("'./plan'","'./plan.mjs'").replace("'./terrarium'","'./terrarium.mjs'"));
}
await writeFile(join(temp,'fridge-model.js'),await readFile(new URL('./fridge-model.js',import.meta.url),'utf8'));
const {createHarmonyHome}=await import(join(temp,'home.mjs'));
const {homeRooms,houseLevels,houseFlights,treadHeight,upperHeight,stair,localSupport,photoAssets,defaultOwnership,homeCopy,playerRadius,homeDoorways,doorwayClearance}=await import(join(temp,'plan.mjs'));
function make(options){const scene=new T.Scene(),h=createHarmonyHome(scene,options);h.root.updateMatrixWorld(true);return h;}
function advance(h,p,delta,offset=0){const y=h.move(p,delta,offset);p.y=y+offset;return p;}
test('eight principal rooms, all five personal owners, explicit door metadata and localized labels',()=>{
 const h=make(),rooms=h.rooms;assert.equal(rooms.filter(r=>r.principal&&r.level===0).length,4);assert.equal(rooms.filter(r=>r.principal&&r.level===1).length,4);assert.equal(new Set(rooms.map(r=>r.id)).size,rooms.length);
 for(const person of Object.keys(photoAssets)){const personal=rooms.filter(r=>r.personal&&r.owners.includes(person));assert.equal(personal.length,1,`${person} personal room`);assert.ok(personal[0].portraits.some(p=>p.owner===person&&p.asset===photoAssets[person]));}
 assert.deepEqual(defaultOwnership['shared-bedroom'],['anastasia','nataniel','adriel']);
 for(const r of rooms){assert.equal(r.floor,r.level);assert.ok(r.function);assert.ok(r.doorways.length);for(const d of r.doorways)assert.ok(d.connects.includes(r.id));}
 for(const r of rooms){assert.ok(['en','de','ru'].every(l=>r.names[l]));assert.ok(h.canWalk(new T.Vector3(r.entry[0],houseLevels.find(l=>l.id===r.level).y+1.65,r.entry[1])),`${r.id} doorway open`);assert.ok(r.bounds[1]-r.bounds[0]>=4);}
 for(const lang of ['en','de','ru'])assert.ok(Object.values(homeCopy[lang]).every(Boolean));h.dispose();
});
test('physical staircase ascends and descends all 24 supported treads with no teleport',()=>{
 const h=make(),x=stair.x+stair.width/2,p=new T.Vector3(x,1.65,12.5);let previous=p.y,max=0;
 for(let n=0;n<205;n++){advance(h,p,new T.Vector3(0,0,-.05));assert.ok(Math.abs(p.y-previous)<=stair.rise+.0001);previous=p.y;max=Math.max(max,p.y);}
 assert.ok(p.z<stair.endZ);assert.equal(p.y,upperHeight+1.65);assert.equal(max,upperHeight+1.65);
 for(let n=0;n<205;n++){advance(h,p,new T.Vector3(0,0,.05));assert.ok(Math.abs(p.y-previous)<=stair.rise+.0001);previous=p.y;}
 assert.ok(p.z>stair.startZ);assert.equal(p.y,1.65);h.dispose();
});
test('actual collision graph reaches every room, courtyard, entrance and terrace on both floors',()=>{
 const h=make();
 // Half-metre swept edges test furniture and walls, not merely room connection metadata.
 for(const level of [0,1]){
  const y=level*upperHeight+1.65,start=[0,0],queue=[start],seen=new Set(['0,0']);
  for(let i=0;i<queue.length;i++){
   const [x,z]=queue[i];for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){
    const nx=x+dx,nz=z+dz,key=`${nx},${nz}`;
    if(nx< -19||nx>24||nz< -15||nz>19||seen.has(key))continue;
    if(level===1&&localSupport(nx,nz,upperHeight)!==upperHeight)continue;
    const p=new T.Vector3(x,y,z);advance(h,p,new T.Vector3(dx,0,dz));
    if(Math.hypot(p.x-nx,p.z-nz)>.001||Math.abs(p.y-y)>.001)continue;
    seen.add(key);queue.push([nx,nz]);
   }
  }
  for(const r of h.rooms.filter(r=>r.level===level)){
   assert.ok(seen.has(`${r.entry[0]},${r.entry[1]}`),`${r.id} reachable doorway`);
   const points=queue.filter(([x,z])=>x>r.bounds[0]+.5&&x<r.bounds[1]-.5&&z>r.bounds[2]+.5&&z<r.bounds[3]-.5);
   assert.ok(points.length>8,`${r.id} usable interior`);
  }
  if(level===0){assert.ok(seen.has('0,-6'),'courtyard');assert.ok(seen.has('0,18'),'front entrance');assert.ok(seen.has('20,5'),'garden terrace');}
 }
 h.dispose();
});
test('walls, window glazing, furniture and gallery rails block bodies at the correct height',()=>{
 const h=make();
 for(const [x,y,z,dx,dz] of [[-17,1.65,0,-3,0],[8.3,1.65,10.5,0,2],[-5,5.85,8,2,0],[0,5.85,2,0,3]]){
  const p=new T.Vector3(x,y,z),destination=p.clone().add(new T.Vector3(dx,0,dz));advance(h,p,new T.Vector3(dx,0,dz));assert.ok(p.distanceTo(destination)>.3);
 }
 const under=new T.Vector3(2,1.65,4);advance(h,under,new T.Vector3(0,0,-.1));assert.equal(under.y,1.65,'no snapping from beneath upper stair flight');
 h.dispose();
});
test('only the five verified public images are used; each texture loads once and fits without cropping',async()=>{
 for(const url of Object.values(photoAssets))await access(new URL(`../../../../public${url}`,import.meta.url));
 const requests=[],pending=[],h=make({photoLoader:{load(url,ok,error){requests.push(url);pending.push({url,ok,error});}}});
 assert.equal(requests.length,0,'no distant photo requests');h.update(new T.Vector3(0,1.65,0));assert.equal(requests.length,5);h.update(new T.Vector3(0,1.65,0));assert.equal(requests.length,5);
 for(const request of pending){const t=new T.Texture({width:400,height:900});request.ok(t);}
 for(const t of h.targets.filter(t=>t.kind==='photo')){assert.equal(t.status,'ready');const photo=t.mesh.children.find(o=>o.geometry?.type==='PlaneGeometry');assert.ok(photo);assert.ok(Math.abs(photo.geometry.parameters.width/photo.geometry.parameters.height-4/9)<1e-9);assert.ok(photo.geometry.parameters.width<=1.2&&photo.geometry.parameters.height<=1.58);}
 const textures=new Set();h.root.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.map instanceof T.Texture&&!m.map.isDataTexture)textures.add(m.map);});assert.equal(textures.size,5);let releases=0;for(const t of textures)t.addEventListener('dispose',()=>releases++);h.dispose();assert.equal(releases,5);h.dispose();assert.equal(releases,5);
});
test('activation restores on exit, image failure is explicit, and disposal handles late async results',()=>{
 const pending=[],h=make({photoLoader:{load(url,ok,error){pending.push({ok,error});}}});
 const exterior=h.exterior;assert.equal(h.interior.visible,false);h.update(new T.Vector3(0,1.65,0));assert.equal(h.active,true);pending[0].error();assert.ok(h.targets.some(t=>t.status==='unavailable'));
 h.update(new T.Vector3(100,1.65,0));assert.equal(h.active,false);assert.equal(h.interior.visible,true);assert.equal(exterior.visible,true);
 h.update(new T.Vector3(0,1.65,0));assert.equal(h.active,true);h.update(new T.Vector3(0,1.65,0),false);assert.equal(h.active,false);
 const parent=h.root.parent,assets=new Set();h.root.traverse(o=>{if(o.geometry)assets.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])assets.add(m);});let disposed=0;for(const a of assets)a.addEventListener('dispose',()=>disposed++);h.dispose();assert.equal(disposed,assets.size);assert.equal(parent.children.length,0);assert.equal(h.active,false);assert.equal(h.update(new T.Vector3(0,1.65,0)),false);
 const texture=new T.Texture({width:300,height:400});let late=0;texture.addEventListener('dispose',()=>late++);pending[1].ok(texture);assert.equal(late,1);h.dispose();assert.equal(disposed,assets.size);
});
test('translated and rotated Tiferet placement preserves stairs, entrance and collision',()=>{
 const h=make();h.root.position.set(30,0,-410);h.root.rotation.y=.8;h.root.updateMatrixWorld(true);
 const p=h.root.localToWorld(new T.Vector3(1.9,1.65,12.5)),d=new T.Vector3(0,0,-.05).transformDirection(h.root.matrixWorld).multiplyScalar(.05);
 for(let n=0;n<205;n++)advance(h,p,d);assert.equal(p.y,5.85);assert.ok(h.nearby(p));assert.ok(h.canWalk(h.entrance()));h.dispose();
});

test('all visible furniture stays outside both sides of every player-sized doorway approach',()=>{
 const h=make();assert.equal(playerRadius,.32);
 const violations=[];
 for(const d of homeDoorways){const r=doorwayClearance(d),zone=new T.Box3(new T.Vector3(r[0],d.level*upperHeight,r[2]),new T.Vector3(r[1],d.level*upperHeight+2.9,r[3]));
  for(const mesh of h.furniture){const b=new T.Box3().setFromObject(mesh);if(zone.intersectsBox(b))violations.push(`${d.id}: furniture at ${mesh.position.toArray()} bounds ${b.min.toArray()} / ${b.max.toArray()}`);}
 }
 assert.deepEqual(violations,[]);h.dispose();
});
test('every portrait is inside its declared room, correctly facing an opaque solid backing',()=>{
 const h=make();h.root.updateMatrixWorld(true);
 for(const m of h.mounts){
  const r=h.rooms.find(r=>r.id===m.roomId);assert.ok(r);assert.ok(r.owners.includes(m.person));assert.ok(r.portraits.some(p=>p.owner===m.person&&p.asset===photoAssets[m.person]));
  const f=new T.Box3().setFromObject(m.frame),panel=new T.Box3().setFromObject(m.wall);
  assert.ok(f.min.x>=r.bounds[0]&&f.max.x<=r.bounds[1]&&f.min.z>=r.bounds[2]&&f.max.z<=r.bounds[3],`${m.roomId} frame inside room`);
  assert.ok(f.min.y>=r.level*upperHeight+.8&&f.max.y<=r.level*upperHeight+2.8);
  assert.equal(m.wall.material.transparent,false);assert.ok(h.obstacles.some(o=>o.mesh===m.wall),'backing is solid collision geometry');
  const normal=new T.Vector3(0,0,1).applyQuaternion(m.frame.quaternion),ray=new T.Ray(m.frame.position.clone(),normal.clone().negate()),hit=new T.Vector3();assert.ok(ray.intersectBox(panel,hit));
  assert.ok(hit.distanceTo(m.frame.position)<.15,'frame attached within its own half thickness and a 4 mm mount');
  const view=m.frame.position.clone().addScaledVector(normal,1.2);assert.ok(h.canWalk(new T.Vector3(view.x,houseLevels.find(l=>l.id===r.level).y+1.65,view.z)),`${m.roomId} portrait viewing position is not behind furniture`);
 }
 for(const room of h.rooms.filter(r=>r.personal))for(const person of room.owners)assert.ok(h.mounts.some(m=>m.roomId===room.id&&m.person===person));
 assert.deepEqual(h.mounts.filter(m=>m.roomId==='family').map(m=>m.person).sort(),Object.keys(photoAssets).sort());
 assert.ok(!h.mounts.some(m=>m.roomId==='hall'));h.dispose();
});
test('corrected ceilings and roof have no duplicate horizontal triangles or intersecting caps',()=>{
 const h=make(),seen=new Map(),layers=[];h.root.updateMatrixWorld(true);
 h.root.traverse(mesh=>{if(!mesh.userData.structuralLayer)return;layers.push(mesh.userData.structuralLayer);
  const positions=mesh.geometry.getAttribute('position'),indices=mesh.geometry.index;
  for(let j=0;j<(indices?indices.count:positions.count);j+=3){const tri=[0,1,2].map(k=>new T.Vector3().fromBufferAttribute(positions,indices?indices.getX(j+k):j+k).applyMatrix4(mesh.matrixWorld));
   if(Math.abs(tri[0].y-tri[1].y)>1e-5||Math.abs(tri[0].y-tri[2].y)>1e-5)continue;
   const key=tri.map(p=>p.toArray().map(n=>n.toFixed(4)).join(',')).sort().join('|');assert.ok(!seen.has(key),`duplicate planar triangle ${key}`);seen.set(key,mesh.name);
  }
 });
 assert.equal(layers.filter(l=>l==='upper-floor').length,1);assert.equal(layers.filter(l=>l==='roof').length,1);
 const upper=h.supportMeshes.find(m=>m.userData.structuralLayer==='upper-floor'),b=new T.Box3().setFromObject(upper);assert.ok(Math.abs(b.min.y-3.96)<1e-5);assert.ok(Math.abs(b.max.y-4.2)<1e-6);
 // Inspect actual horizontal cap planes over the living room: exactly one underside at 3.96 m.
 const ray=new T.Raycaster(new T.Vector3(8,2,10),new T.Vector3(0,1,0)),hits=ray.intersectObjects(h.exterior.children,true).filter(hit=>hit.object instanceof T.Mesh&&hit.face&&Math.abs(hit.face.normal.y)>.9);
 const ceiling=hits.filter(hit=>Math.abs(hit.point.y-3.96)<1e-5);assert.equal(ceiling.length,1);assert.equal(ceiling[0].object,upper);h.dispose();
});
test('cellar and attic treads have clear headroom through the rendered structural slabs',()=>{
 const h=make();h.root.updateMatrixWorld(true);
 const slabs=h.exterior.children.filter(mesh=>mesh.userData.structuralLayer);
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,1,0),0,1.92);
 for(const flight of houseFlights.filter(f=>f.id!=='main')){
  const [left,right,front,back]=flight.bounds;
  for(let j=0;j<flight.steps;j++){
   const z=front+(back-front)*(j+.5)/flight.steps;
   ray.ray.origin.set((left+right)/2,treadHeight(flight,z)+.001,z);
   assert.equal(ray.intersectObjects(slabs,false).length,0,`${flight.id} tread ${j+1}`);
  }
 }
 h.dispose();
});
test('bathroom external walls are opaque to a standing visitor',()=>{
 const h=make();h.root.updateMatrixWorld(true);
 for(const level of [0,1])for(const [origin,direction] of [[new T.Vector3(6.5,level*upperHeight+1.65,-11),new T.Vector3(0,0,-1)],[new T.Vector3(6.5,level*upperHeight+1.65,-11),new T.Vector3(-1,0,0)]]){
  const ray=new T.Raycaster(origin,direction),hits=ray.intersectObjects(h.exterior.children,true).filter(hit=>hit.object instanceof T.Mesh);assert.ok(hits.length);assert.equal(hits[0].object.material.transparent,false);
 }h.dispose();
});
test('body colliders use the full rendered bounds, including rotated gallery backing and mattresses',()=>{
 const h=make();h.root.updateMatrixWorld(true);
 for(const {bounds,mesh} of h.obstacles){const rendered=new T.Box3().setFromObject(mesh);assert.ok(bounds.min.distanceTo(rendered.min)<1e-6);assert.ok(bounds.max.distanceTo(rendered.max)<1e-6);assert.equal(mesh.userData.noCollision,false);}
 for(const d of h.doorways){if(d.level===-1||d.level===2||d.id==='terrace'||d.id==='entrance'||d.id==='courtyard')continue;
  const [x,z]=d.center,y=d.level*upperHeight+1.65;
  // Three swept, parallel routes through the visible opening and its approaches.
  for(const side of [-.35,0,.35]){const p=new T.Vector3(x+side,y,z-1.5);for(let n=0;n<60;n++)advance(h,p,new T.Vector3(0,0,.05));assert.ok(Math.abs(p.z-(z+1.5))<1e-6,`${d.id}: full body passage`);}
 }h.dispose();
});
test('the shared hall, stair approaches and upper landing retain full visitor clearance',()=>{
 const h=make();
 for(const level of [0,1])for(const [x1,x2,z1,z2] of [[-3.5,3.5,-4.5,14],[-17.5,17.5,-2.5,2.5]]){
  const zone=new T.Box3(new T.Vector3(x1-playerRadius,level*upperHeight,z1-playerRadius),new T.Vector3(x2+playerRadius,level*upperHeight+2.9,z2+playerRadius));
  for(const mesh of h.furniture)if(!(level===0&&mesh.position.x>-8&&mesh.position.x<-4&&mesh.position.z>-1&&mesh.position.z<3))assert.ok(!zone.intersectsBox(new T.Box3().setFromObject(mesh)),`circulation must not contain furniture: ${mesh.position.toArray()}`);
 }
 const valid=new Set([...h.rooms.map(r=>r.id),'hall','bath-hall','outside','garden']);for(const d of h.doorways){assert.ok(d.width>2*playerRadius+.8);assert.ok(d.connects.every(id=>valid.has(id)));}h.dispose();
});
test('removing basketball preserves the six-cube activity, photo references and all room identities',()=>{const h=make(),before=h.mounts.map(m=>[m.person,m.roomId,m.frame.userData.asset]),rooms=h.rooms.map(r=>[r.id,r.level,r.owners]);const cubes=h.targets.filter(t=>t.id==='play-blocks');assert.equal(cubes.length,1);const first=cubes[0].mesh,p=first.position.clone();h.activate('play-blocks');assert.ok(first.position.distanceTo(p)>0);assert.deepEqual(h.mounts.map(m=>[m.person,m.roomId,m.frame.userData.asset]),before);assert.deepEqual(h.rooms.map(r=>[r.id,r.level,r.owners]),rooms);h.activate('play-blocks');assert.equal(h.targets.filter(t=>t.id==='play-blocks').length,1);h.dispose();});

test('procedural surfaces are deterministic, repeat at domestic scale and release once',()=>{
 const h=make(),maps=new Set();h.root.traverse(o=>{for(const m of Array.isArray(o.material)?o.material:[o.material])if(m?.map?.isDataTexture)maps.add(m.map);});
 assert.ok(maps.size>=10);for(const t of maps){assert.ok([64,128,256].includes(t.image.width));assert.equal(t.wrapS,T.RepeatWrapping);assert.equal(t.colorSpace,T.SRGBColorSpace);assert.ok(t.image.data.some((value,i)=>i%4===0&&value!==t.image.data[0]),'surface has spatial color variation');}
 const floor=h.supportMeshes.find(m=>m.userData.structuralLayer==='ground-floor');assert.deepEqual(floor.material[0].map.repeat.toArray(),[9,18]);
 for(const name of ['Front door · open oak leaf','Entrance mezuzah','Entrance hamsa','Harmony · window treatments','Christmas tree woven skirt','Mango feeding mat'])assert.ok(h.root.getObjectByName(name),name);
 const lights=[];h.interior.traverse(o=>{assert.equal(o.castShadow,false);assert.equal(o.receiveShadow,false);if(o.isSpotLight)lights.push(o);});assert.equal(lights.length,2,'warm room lamp and terrarium spotlight remain');assert.ok(lights.some(light=>light.intensity===65));assert.ok(lights.every(light=>light.shadow.map===null));
 const batches=[];
 for(const person of ['Nataniel','Adriel']){
  const display=h.root.getObjectByName(`${person} · Christmas decorations`);
  assert.ok(display);
  assert.ok(display.children.every(o=>o.isMesh&&!o.isLight));
  assert.ok(display.children.some(o=>o.isInstancedMesh));
  batches.push(...display.children.filter(o=>o.isInstancedMesh));
 }
 const bytes=floor.material[0].map.image.data.slice();
 let releases=0,batchReleases=0;
 maps.forEach(t=>t.addEventListener('dispose',()=>releases++));
 batches.forEach(batch=>batch.addEventListener('dispose',()=>batchReleases++));
 h.dispose();h.dispose();
 assert.equal(releases,maps.size);
 assert.equal(batchReleases,batches.length);
 const second=make();assert.deepEqual(second.supportMeshes.find(m=>m.userData.structuralLayer==='ground-floor').material[0].map.image.data,bytes);second.dispose();
});

test('house entry keeps room lamps fixed and interior visible from outside',()=>{
 const h=make(),lights=[];h.root.traverse(o=>{if(o.isLight)lights.push({light:o,p:o.position.clone(),i:o.intensity,v:o.visible});});
 for(const [x,z] of [[0,20],[0,14],[0,10],[-11,-10],[13,-10],[0,20]]){
  h.update(new T.Vector3(x,1.65,z));assert.equal(h.interior.visible,true);
  for(const {light,p,i,v} of lights){assert.ok(light.position.equals(p));assert.equal(light.intensity,i);assert.equal(light.visible,v);}
 }
 h.dispose();
});

test('window treatments cover existing glazing with static opaque batches and owned disposal',()=>{
 const h=make(),group=h.exterior.getObjectByName('Harmony · window treatments'),windows=group.userData.windows;
 for(const room of ['family','reflection','shared-bedroom','igal','nataniel','adriel','amelia','play','bath','washroom','hall','loft','skylight'])assert.ok(windows.some(w=>w.room===room),room);
 assert.equal(windows.filter(w=>w.room==='skylight').length,1);
 assert.equal(new Set(windows.filter(w=>w.room==='loft').map(w=>w.z)).size,2);
 for(const w of windows){assert.ok(w.width>0);if(w.style==='curtain')assert.ok(w.width<=14);else assert.ok(w.width<=3);}
 assert.ok(windows.filter(w=>w.room==='nataniel').every(w=>w.style==='roman'));
 assert.ok(windows.filter(w=>w.room==='bath'||w.room==='washroom').every(w=>w.style==='roller'));
 const geometries=new Set(),materials=new Set(),textures=new Set();let triangles=0;
 assert.ok(group.children.filter(o=>o.isMesh).length<=16,'material batching bounds whole-house submissions');
 group.traverse(o=>{assert.equal(o.isLight,undefined);assert.equal(o.castShadow,false);assert.equal(o.receiveShadow,false);if(!o.isMesh)return;
  assert.equal(o.userData.noCollision,true);assert.ok(!h.obstacles.some(b=>b.mesh===o));assert.ok(!h.targets.some(t=>t.mesh===o));
  assert.equal(o.material.transparent,false);geometries.add(o.geometry);materials.add(o.material);if(o.material.map)textures.add(o.material.map);triangles+=o.geometry.index.count/3;
 });
 assert.ok(triangles<20000,'bounded static geometry for the entire house');
 let releases=0;const owned=[...geometries,...materials,...textures];for(const asset of owned)asset.addEventListener('dispose',()=>releases++);
 h.dispose();h.dispose();assert.equal(releases,owned.length,'shared and dedicated resources dispose exactly once');assert.equal(h.root.parent,null);
});

test('playground climbs wait for intent, support deck walking, descend and release safely',()=>{
 const h=make(),pg=h.playground,cam=new T.PerspectiveCamera(),allowed=p=>h.canWalk(p);
 const at=(x,y,z)=>cam.position.copy(pg.root.localToWorld(new T.Vector3(x,y+1.65,z)));
 for(const wall of [false,true]){
  at(wall?-3:-4.5,.08,wall?-.55:-2);assert.ok(pg.interact(cam,allowed));
  for(let i=0;i<30;i++)pg.update(1/60,0,cam,allowed,true);
  assert.equal(pg.kind,'climb','waiting without input does not terminate');
  for(let i=0;i<100&&pg.active;i++)pg.update(1/60,1,cam,allowed,true);
  assert.equal(pg.active,false);assert.ok(h.canWalk(cam.position));assert.ok(Math.abs(h.floorEye(cam.position)-cam.position.y)<1e-8);
  const start=cam.position.clone();cam.position.y=h.move(cam.position,new T.Vector3(.07,0,0));assert.ok(cam.position.distanceTo(start)>.05);
  for(let i=0;i<40;i++)pg.update(1/60,0,cam,allowed,true);
  at(wall?-3:-3.48,1.2,wall?-1.6:-2);assert.ok(pg.interact(cam,allowed));
  for(let i=0;i<100&&pg.active;i++)pg.update(1/60,-1,cam,allowed,true);
  assert.equal(pg.active,false);assert.ok(h.canWalk(cam.position));assert.ok(Math.abs(h.root.worldToLocal(cam.position.clone()).y-1.65)<1e-8);
  for(let i=0;i<40;i++)pg.update(1/60,0,cam,allowed,true);
 }
 h.dispose();
});
test('both swings pump, brake, dismount and settle exactly without idle motion',()=>{
 const h=make(),pg=h.playground,cam=new T.PerspectiveCamera(),allowed=p=>h.canWalk(p);
 for(const i of [0,1]){
  cam.position.copy(pg.root.localToWorld(new T.Vector3(i?4.1:2.9,1.73,2.5)));
  assert.ok(pg.interact(cam,allowed));for(let n=0;n<240;n++)pg.update(1/120,1,cam,allowed,true);
  assert.equal(pg.kind,'swing');const amplitude=Math.abs(pg.swings[i].group.rotation.x);assert.ok(amplitude>.05);
  for(let n=0;n<360;n++)pg.update(1/120,-1,cam,allowed,true);
  assert.ok(Math.abs(pg.swings[i].group.rotation.x)<amplitude);
  assert.ok(pg.exit(cam,allowed));assert.ok(h.canWalk(cam.position));assert.equal(pg.interact(cam,allowed),false,'cooldown blocks repeated activation');
  for(let n=0;n<100;n++)pg.update(1/60,0,cam,allowed,true);
  assert.equal(pg.swings[i].group.rotation.x,0);assert.equal(pg.swings[i].settle,0);
 }
 h.dispose();
});
test('slide follows its actual arc, finishes on valid ground and allows immediate walking',()=>{
 const h=make(),pg=h.playground,cam=new T.PerspectiveCamera(),allowed=p=>h.canWalk(p);
 cam.position.copy(pg.root.localToWorld(new T.Vector3(-2.45,2.85,-2)));assert.ok(pg.interact(cam,allowed));
 let frames=0,previous=-Infinity;
 while(pg.active&&frames++<1200){pg.update(1/60,0,cam,allowed,true);const p=pg.root.worldToLocal(cam.position.clone());assert.ok(p.x>=previous-1e-8);previous=p.x;if(pg.active){assert.ok(Math.abs(p.z+2)<1e-8);assert.ok(p.y>=1.13);}}
 assert.ok(frames<1200);assert.equal(pg.active,false);assert.ok(h.canWalk(cam.position));const start=cam.position.clone();cam.position.y=h.move(cam.position,new T.Vector3(.15,0,0));assert.ok(cam.position.distanceTo(start)>.1);h.dispose();
});
test('playground anchors and seat camera survive translated and rotated world parents',()=>{
 const scene=new T.Scene(),group=new T.Group();scene.add(group);group.position.set(123,0,-432);group.rotation.y=.6;
 const h=createHarmonyHome(group,{photoLoader:{load(){}}}),pg=h.playground,cam=new T.PerspectiveCamera();scene.updateMatrixWorld(true);
 cam.position.copy(pg.root.localToWorld(new T.Vector3(2.9,1.73,2.5)));assert.equal(pg.nearest(cam.position).id,'swing0');assert.ok(pg.interact(cam,p=>h.canWalk(p)));
 pg.update(.05,1,cam,p=>h.canWalk(p),true);const expected=pg.swings[0].group.localToWorld(new T.Vector3(0,-1,.0));assert.ok(expected.distanceTo(cam.position)<1e-8);
 assert.ok(pg.exit(cam,p=>h.canWalk(p)));pg.update(.05,0,cam,p=>h.canWalk(p),false);assert.equal(pg.swings[0].settle,0);assert.equal(pg.swings[0].group.rotation.x,0);h.dispose();
});
test('playground resources dispose once, no lights, shadows, loop or listeners',()=>{
 const h=make(),pg=h.playground,assets=new Set();pg.root.traverse(o=>{assert.ok(!o.isLight);assert.equal(o.castShadow,false);if(o.isInstancedMesh)assets.add(o);if(o.geometry)assets.add(o.geometry);if(o.material){assets.add(o.material);if(o.material.map)assets.add(o.material.map);}});
 const counts=new Map([...assets].map(a=>[a,0]));for(const a of assets)a.addEventListener('dispose',()=>counts.set(a,counts.get(a)+1));h.dispose();h.dispose();for(const n of counts.values())assert.equal(n,1);
});

test('bedroom switches toggle only their own opaque blinds and fixed local fill',()=>{
 const h=make();
 for(const id of ['nataniel','adriel']){
  const state=h.curtains.get(id),other=h.curtains.get(id==='adriel'?'nataniel':'adriel');
  assert.ok(state.panels.length);const baseline=state.fill.intensity;
  const target=h.targets.find(t=>t.id==='curtains-'+id);h.update(target.position);
  for(const lang of ['en','de','ru'])assert.equal(h.nearest(target.position,lang).title,homeCopy[lang].curtainsClose);
  assert.equal(h.activate(target.id),true);assert.equal(state.closed,true);assert.equal(other.closed,false);
  assert.equal(state.fill.intensity,baseline,'activation only schedules motion');for(let i=0;i<120;i++)h.updateMechanisms(.05);assert.ok(state.fill.intensity<baseline);assert.equal(state.motor.value,1);assert.ok(state.panels.every(p=>p.scale.y===1));
  for(const lang of ['en','de','ru'])assert.equal(h.nearest(target.position,lang).title,homeCopy[lang].curtainsOpen);
  h.activate(target.id);for(let i=0;i<120;i++)h.updateMechanisms(.05);assert.equal(state.fill.intensity,baseline);assert.equal(state.motor.value,0);
 }
 const glow=h.curtains.get('nataniel').panels[0].children[0].material;assert.ok(glow.emissiveIntensity>0&&glow.emissiveMap);
 const litter=h.domestic.litterBox;assert.ok(litter.root.position.x>=4&&litter.root.position.x<=9&&litter.root.position.z< -8);
 assert.ok(h.canWalk(litter.approach.clone().add(new T.Vector3(0,1.65,0))),'Mango approach remains accessible');
 const sand=h.playground.root.getObjectByName('Playground · raised sand surface');h.root.updateMatrixWorld(true);
 const sandBounds=new T.Box3().setFromObject(sand);assert.ok(sandBounds.min.y>=-.101,'sand grounded on terrain');assert.ok(sandBounds.max.y>.08,'sand is visible outside paving');assert.equal(sand.position.x,1.8);assert.equal(sand.position.z,-3.8);h.dispose();
});

test('curtain jobs ease, reverse continuously and stop writing idle geometry',()=>{
 const h=make(),s=h.curtains.get('adriel'),other=h.curtains.get('nataniel'),g=s.panels[0].children[0].geometry,a=g.getAttribute('position');
 h.activate('curtains-adriel');h.updateMechanisms(.05);const first=s.motor.value;h.updateMechanisms(.05);assert.ok(s.motor.value-first>first,'accelerates from rest');
 for(let i=0;i<12;i++)h.updateMechanisms(.05);const value=s.motor.value,light=s.fill.intensity;assert.ok(value>0&&value<1);assert.ok(light<7&&light>2.45);assert.equal(other.fill.intensity,7);
 h.activate('curtains-adriel');assert.equal(s.motor.value,value,'no jump on reversal');for(let i=0;i<160;i++)h.updateMechanisms(.05);assert.equal(s.motor.value,0);assert.equal(s.motor.moving,false);const version=a.version;h.updateMechanisms(.05);assert.equal(a.version,version,'idle buffers untouched');h.dispose();
});
test('rear door fits the existing courtyard opening and blocks only its actual leaf',()=>{
 const h=make();assert.equal(h.rearDoor.group.position.z,-5);assert.ok(h.canWalk(new T.Vector3(0,1.65,-5)));
 h.activate('rear-door');for(let i=0;i<120;i++)h.updateMechanisms(.05);assert.equal(h.rearDoor.group.rotation.y,0);assert.equal(h.canWalk(new T.Vector3(0,1.65,-5)),false);
 for(const z of [-6.5,-3.5]){h.update(new T.Vector3(0,1.65,z));assert.equal(h.nearest(new T.Vector3(0,1.65,z),'en').id,'rear-door');}
 h.activate('rear-door');for(let i=0;i<120;i++)h.updateMechanisms(.05);assert.ok(h.canWalk(new T.Vector3(0,1.65,-5)));
 assert.equal(h.activate('kitchen-cupboard'),true);for(let i=0;i<120;i++)h.updateMechanisms(.05);assert.equal(h.cupboard.group.rotation.y,-Math.PI/2);h.dispose();
});
test('mezuzah is on the entering right post with its bottom at the upper third',()=>{
 const h=make(),m=h.root.getObjectByName('Entrance mezuzah'),entry=new T.Vector3(0,0,-1),right=entry.clone().cross(new T.Vector3(0,1,0));
 assert.ok(m.position.clone().dot(right)>1.5);const bounds=new T.Box3().setFromObject(m);assert.ok(Math.abs(bounds.min.y-2.9*2/3)<.02);assert.ok(m.position.z<=14.17);h.dispose();
});

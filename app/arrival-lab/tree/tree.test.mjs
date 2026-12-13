import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import ts from 'typescript';
import * as T from 'three';
const temp=await mkdtemp(join(tmpdir(),'tree-preview-'));after(()=>rm(temp,{recursive:true,force:true}));
await symlink(new URL('../../../node_modules',import.meta.url),join(temp,'node_modules'),'dir');
for(const name of ['visual-foundation','harmony-playground','harmony-domestic','harmony-companion-copy','harmony-home','harmony-terrarium','harmony-plan','architecture','lightstream-patterns','lightstream-effects','lightstream','topology','world','firmament','passenger','boarding','jumping','traversal']){
 const source=await readFile(new URL(name.startsWith('harmony-')?`./harmony/${name.slice(8)}.ts`:['traversal','jumping'].includes(name)?`../${name}.ts`:`./${name}.ts`,import.meta.url),'utf8');
 await writeFile(join(temp,name+'.mjs'),ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText.replace("'./visual-foundation'","'./visual-foundation.mjs'").replace("'../visual-foundation'","'./visual-foundation.mjs'").replace("'./harmony/plan'","'./harmony-plan.mjs'").replace("'./harmony/home'","'./harmony-home.mjs'").replace("'./playground'","'./harmony-playground.mjs'").replace("'./domestic'","'./harmony-domestic.mjs'").replace("'./companion-copy'","'./harmony-companion-copy.mjs'").replace("'./plan'","'./harmony-plan.mjs'").replace("'./terrarium'","'./harmony-terrarium.mjs'").replace(/(['"])(?:\.\.\/|\.\/)(topology|world|traversal|lightstream-patterns|lightstream-effects|lightstream|architecture)\1/g,"'./$2.mjs'"));
}
await writeFile(join(temp,'fridge-model.js'),await readFile(new URL('./harmony/fridge-model.js',import.meta.url),'utf8'));
const {islands,routes,islandById,onGround,progress,travelProgress}=await import(join(temp,'topology.mjs'));
const {createPassenger}=await import(join(temp,'passenger.mjs'));
test('ten substantial unique islands, correct three columns, localized metadata and safe spawns',()=>{
 assert.equal(islands.length,10);assert.equal(new Set(islands.map(i=>i.id)).size,10);
 for(const i of islands){assert.ok(i.radius>=55&&i.radius<=105);assert.ok(onGround(i,new T.Vector3(...i.spawn),2));assert.ok(['en','de','ru'].every(l=>i.names[l]&&i.descriptions[l]));assert.ok(i.hebrew);}
 for(const id of ['keter','tiferet','yesod','malkhut'])assert.equal(islandById(id).position[0],0);
 for(const id of ['binah','gevurah','hod'])assert.ok(islandById(id).position[0]<0);
 for(const id of ['chokhmah','chesed','netzach'])assert.ok(islandById(id).position[0]>0);
});
test('connected nonduplicated graph and continuous safe station endpoints',()=>{
 const seen=new Set(['malkhut']);for(let n=0;n<10;n++)for(const r of routes)if(seen.has(r.from)||seen.has(r.to)){seen.add(r.from);seen.add(r.to);}assert.equal(seen.size,10);
 assert.equal(new Set(routes.map(r=>[r.from,r.to].sort().join())).size,routes.length);
 for(const r of routes){for(const [id,t] of [[r.from,0],[r.to,1]]){const i=islandById(id),p=r.curve.getPointAt(t);assert.ok(onGround(i,p,2));assert.ok(p.distanceTo(new T.Vector3(...i.stations[r.id]))<1e-8);}
 for(let j=0;j<=100;j++){const p=r.curve.getPointAt(j/100);for(const i of islands){if(i.id===r.from||i.id===r.to)continue;assert.ok(!onGround(i,p,-4),'no unrelated terrain intersection');}
 assert.equal(p.y,1.65);}
 }
});
test('bidirectional passenger ownership, monotonic easing, stable arrival and release',()=>{
 let last=0;for(let n=0;n<=100;n++){assert.ok(progress(n/100)>=last);last=progress(n/100);}
 for(const r of routes)for(const reverse of [false,true]){const p=createPassenger(),camera=new T.PerspectiveCamera(),from=reverse?r.to:r.from,to=reverse?r.from:r.to;camera.position.copy(reverse?r.end:r.start);assert.equal(p.owner,'walk');assert.ok(p.start(r,from,camera));assert.equal(p.owner,'lightstream');assert.equal(p.start(r,from,camera),false);
 let arrived;for(let n=0;n<3000&&!arrived;n++)arrived=p.update(.05,camera,false);assert.equal(arrived,to);assert.equal(p.owner,'walk');assert.ok(camera.position.distanceTo(reverse?r.start:r.end)<1e-8);assert.ok(Math.abs(new T.Euler().setFromQuaternion(camera.quaternion,'YXZ').z)<1e-8);}
 const p=createPassenger();p.start(routes[0],routes[0].from,new T.PerspectiveCamera());p.cancel();assert.equal(p.owner,'walk');
});
test('world and firmament share explicit disposable ownership and route detail survives transit',async()=>{
 const scene=new T.Scene(),{createTreeWorld}=await import(join(temp,'world.mjs')),{createFirmament}=await import(join(temp,'firmament.mjs'));
 const w=createTreeWorld(scene),f=createFirmament(scene);for(const i of islands){assert.ok(w.canWalk(new T.Vector3(...i.spawn)));for(const a of Object.values(i.stations))assert.ok(w.canWalk(new T.Vector3(...a)));}
 for(const [x,z,max] of [[-12,9,0],[-10,7,0],[-2.65,7,-.1]]){
  const origin=w.home.root.localToWorld(new T.Vector3(x,.3,z));
  const ray=new T.Raycaster(origin,new T.Vector3(0,-1,0));
  const aboveFloor=ray.intersectObject(w.root,true).filter(hit=>hit.point.y>max+.00001&&hit.object.geometry instanceof T.RingGeometry);
  assert.equal(aboveFloor.length,0,'the island promenade stays outside the house and cellar opening');
 }
 let allocations=0,disposed=0;const unique=new Set();scene.traverse(o=>{if(o instanceof T.InstancedMesh)unique.add(o);if(o.geometry)unique.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])unique.add(m);});for(const asset of unique){allocations++;asset.addEventListener('dispose',()=>disposed++);}
 w.update(1,'malkhut',new T.Vector3(9999,0,9999),routes[0].id,'yesod');f.update(1,true);w.dispose();f.dispose();assert.equal(disposed,allocations);assert.equal(scene.children.length,0);assert.equal(scene.fog,null);
});
test('preview route is isolated from legacy initialization, single loop and renderer',async()=>{
 const page=await readFile(new URL('../../pages/arrival-lab-tree-preview.vue',import.meta.url),'utf8'),vue=await readFile(new URL('./TreePreview.client.vue',import.meta.url),'utf8');assert.match(page,/path:'\/arrival-lab\/tree-preview'/);assert.doesNotMatch(page+vue,/ArrivalChamber|createSkyNetwork|buildEnvironment/);assert.equal((vue.match(/new T.WebGLRenderer/g)||[]).length,1);assert.match(vue,/onBeforeUnmount\(cleanup\)/);
});

const {boardingState,acceptsWorldKey}=await import(join(temp,'boarding.mjs'));
const {createJump}=await import(join(temp,'jumping.mjs'));
test('all stations share truthful eligibility and accessible continuous approaches',async()=>{
 const {createTreeWorld}=await import(join(temp,'world.mjs')),w=createTreeWorld(new T.Scene());
 for(const r of routes)for(const from of [r.from,r.to]){
 const i=islandById(from),anchor=new T.Vector3(...i.stations[r.id]),direction=anchor.clone().sub(new T.Vector3(...i.position)).normalize();
 const position=anchor.clone().addScaledVector(direction,-2);
 const context={island:from,position,owner:'walk',map:false,overview:false,airborne:false,ready:true};
 const state=boardingState(context);assert.equal(state.nearest.route.id,r.id);assert.equal(state.accepted,true);assert.equal(state.destination,from===r.from?r.to:r.from);
 assert.ok(onGround(i,position,2));assert.ok(w.canWalk(position));
 for(const [patch,reason] of [[{arrivalStation:true},'arrival-platform'],[{map:true},'map-open'],[{overview:true},'overview'],[{airborne:true},'airborne'],[{owner:'lightstream'},'passenger'],[{ready:false},'not-ready'],[{editing:true},'ui-focus'],[{position:position.clone().addScaledVector(direction,-10)},'outside-platform']]){const rejected=boardingState({...context,...patch});assert.equal(rejected.accepted,false);assert.equal(rejected.reason,reason);}
 const p=createPassenger(),c=new T.PerspectiveCamera();c.position.copy(position);assert.ok(p.start(r,from,c));const initial=c.position.clone();p.update(0,c,false);assert.ok(c.position.distanceTo(initial)<1e-10);p.update(.05,c,false);assert.ok(c.position.distanceTo(initial)<.02,'no boarding snap');assert.equal(p.start(r,from,c),false);let arrived;for(let n=0;n<3000&&!arrived;n++)arrived=p.update(.05,c,false);assert.equal(arrived,state.destination);assert.equal(p.owner,'walk');assert.ok(onGround(islandById(arrived),c.position,2));assert.ok(w.canWalk(c.position));
 }
 const start=islandById('malkhut'),a=new T.Vector3(...start.spawn),b=new T.Vector3(...start.stations['malkhut-yesod']);for(let n=0;n<=100;n++){const p=a.clone().lerp(b,n/100);assert.ok(onGround(start,p,2));assert.ok(w.canWalk(p),'spawn to station corridor is clear');}w.dispose();
});
test('focus policy accepts world E from canvas and buttons but preserves editing and dialogs',()=>{
 for(const tag of ['canvas','button','body'])assert.ok(acceptsWorldKey({closest:selector=>selector.includes(tag)?{}:null}));
 for(const tag of ['input','textarea','select','[role=dialog]'])assert.equal(acceptsWorldKey({closest:selector=>selector.includes(tag)?{}:null}),false);
});
test('shared jump has gravity, grounded landing, repeat protection, ceiling collision and disabled transit',()=>{
 const ceiling=new T.Mesh(new T.BoxGeometry(5,.2,5),new T.MeshBasicMaterial());ceiling.position.y=2.5;ceiling.updateMatrixWorld(true);
 const j=createJump([]),p=new T.Vector3(0,1.65,0);j.request();j.update(.05,p,1.65,true);assert.ok(j.airborne);assert.ok(p.y>1.65);let peak=p.y;for(let n=0;n<100;n++){j.request();j.update(.02,p,1.65,true);peak=Math.max(peak,p.y);if(!j.airborne)break;}assert.ok(peak>2.5);assert.equal(j.airborne,false);assert.equal(p.y,1.65);
 j.reset();j.request();j.update(.05,p,1.65,false);assert.equal(p.y,1.65);j.update(.05,p,1.65,true);assert.equal(j.airborne,false);
 const c=createJump([ceiling]);c.request();let max=1.65;for(let n=0;n<100;n++){c.update(.01,p,1.65,true);max=Math.max(max,p.y);}assert.ok(max<2.5);assert.equal(c.airborne,false);ceiling.geometry.dispose();ceiling.material.dispose();
});

test('cancel releases ownership and a reduced-motion round trip remains restartable',()=>{
 const route=routes.find(r=>r.id==='malkhut-yesod'),camera=new T.PerspectiveCamera(),p=createPassenger();camera.position.copy(route.start);assert.ok(p.start(route,'malkhut',camera));p.update(.05,camera,false);p.cancel();assert.equal(p.owner,'walk');assert.equal(p.active,false);
 camera.position.copy(route.start);assert.ok(p.start(route,'malkhut',camera));let arrived;
 let previous=0;for(let n=0;n<3000&&!arrived;n++){arrived=p.update(.05,camera,n%100<50);if(!arrived){assert.ok(p.progress>=previous&&p.progress<=1);previous=p.progress;}}assert.equal(arrived,'yesod');assert.ok(p.start(route,'yesod',camera));arrived=undefined;for(let n=0;n<3000&&!arrived;n++)arrived=p.update(.05,camera,false);assert.equal(arrived,'malkhut');assert.equal(p.owner,'walk');
});

test('all station corridors preserve a full walking width and landmarks retain reachable courts',async()=>{
 const {createTreeWorld}=await import(join(temp,'world.mjs')),w=createTreeWorld(new T.Scene());
 for(const i of islands){
  const group=w.root.children.find(o=>o.userData.island===i.id),[x,z]=group.userData.landmark;
  for(let j=0;j<=80;j++){const p=new T.Vector3(i.position[0]+x*j/80,1.65,i.position[2]+z*j/80);assert.ok(w.canWalk(p),`${i.id} landmark approach ${j}/80`);}
  for(const a of Object.values(i.stations)){
   const center=new T.Vector3(...i.position).setY(1.65),end=new T.Vector3(...a),side=end.clone().sub(center).normalize().cross(new T.Vector3(0,1,0));
   for(let j=0;j<=80;j++)for(const offset of [-1,0,1]){const p=center.clone().lerp(end,j/80).addScaledVector(side,offset);assert.ok(w.canWalk(p),`${i.id} station corridor ${j}/80 offset ${offset}`);}
  }
 }
 w.dispose();
});
test('effects retain geometry, isolate path state, budget detail and release curve textures',async()=>{
 const {createLightstream}=await import(join(temp,'lightstream.mjs'));
 const {journeyState}=await import(join(temp,'lightstream-effects.mjs'));
 const root=new T.Group(),stream=createLightstream(root),n=stream.networks[0],other=stream.networks[1],g=n.ribbon.geometry;
 assert.equal(stream.networks.length,22);assert.deepEqual(Object.fromEntries(['air','water','fire','duality','geometry'].map(f=>[f,stream.networks.filter(n=>n.config.family===f).length])),{air:1,water:1,fire:1,duality:7,geometry:12});
 const colors=other.uniforms.uC0.value.clone();n.apply({colors:['#abcdef','#fedcba'],intensity:.8});assert.ok(other.uniforms.uC0.value.equals(colors));assert.notEqual(n.uniforms,other.uniforms);assert.notEqual(n.uniforms.uCurve.value,other.uniforms.uCurve.value);
 for(let j=0;j<100;j++)stream.update(j*.02,n.route.from,n.route.start,n.route.id,false,.5,'low');
 assert.ok(n.uniforms.uRich.value>.9);assert.equal(n.ribbon.geometry,g);assert.ok(n.particles.geometry.drawRange.count<=192);const before=n.uniforms.uC0.value.clone();stream.update(3,n.route.to,n.route.end,n.route.id,false,.5);assert.ok(n.uniforms.uC0.value.equals(before));
 assert.equal(journeyState(.2,true).u,1-journeyState(.2,false).u);assert.equal(journeyState(.2,true).direction,-1);
 for(let j=0;j<200;j++)stream.update(4+j*.05,n.route.to,new T.Vector3(9999,0,9999),undefined,true);assert.ok(n.uniforms.uRich.value<.001);assert.equal(n.particles.visible,false);
 let disposed=0;for(const e of stream.networks)e.uniforms.uCurve.value.addEventListener('dispose',()=>disposed++);stream.dispose();assert.equal(disposed,22);assert.equal(root.children.length,0);
});
test('firmament restores previous fog and architecture reserves ten explicit future courts',async()=>{
 const {createTreeWorld}=await import(join(temp,'world.mjs')),{createFirmament}=await import(join(temp,'firmament.mjs'));
 const scene=new T.Scene(),fog=new T.Fog('#abcdef',10,100);scene.fog=fog;const w=createTreeWorld(scene),f=createFirmament(scene),reserves=[];
 w.root.traverse(o=>{if(o.userData.future)reserves.push(o);});assert.equal(reserves.length,10);assert.ok(reserves.every(o=>o.userData.footprint.width>=18));
 w.update(1,'malkhut',new T.Vector3(...islandById('malkhut').spawn),routes[0].id,'yesod');const activity=w.activity();assert.equal(activity.islands.malkhut,'FULL');assert.equal(activity.islands.yesod,'FULL');assert.equal(activity.islands.keter,'DORMANT');assert.equal(activity.routes[routes[0].id],'FULL');
 f.update(40,true,new T.Vector3(0,0,-1000));f.dispose();assert.equal(scene.fog,fog);w.dispose();
});

test('Netzach scenic risers can be walked up with the existing support resolver',async()=>{
 const {createTreeWorld}=await import(join(temp,'world.mjs')),w=createTreeWorld(new T.Scene()),landmark=w.root.getObjectByName('Netzach · landmark exterior'),jump=createJump(w.jumpSolids),p=new T.Vector3();let previousHeight=1.65;
 for(let j=0;j<=400;j++){p.set(0,0,26-j*.05).applyMatrix4(landmark.matrixWorld);p.y=previousHeight;jump.update(.02,p,1.65,true);previousHeight=p.y;assert.equal(jump.airborne,false);}
 assert.ok(p.y>2.4,'walkable raised overlook');w.dispose();
});

test('Tiferet staircase shares the actual walking and jump pipeline in both directions',async()=>{
 const {createTreeWorld}=await import(join(temp,'world.mjs')),w=createTreeWorld(new T.Scene()),home=w.home,jump=createJump(w.jumpSolids);
 const p=home.root.localToWorld(new T.Vector3(1.9,1.65,12.5)),direction=new T.Vector3(0,0,-1).transformDirection(home.root.matrixWorld).multiplyScalar(.05);
 let previous=p.y;
 for(let n=0;n<205;n++){const floor=w.move(p,direction,'tiferet',jump.offset);jump.update(.02,p,floor,true);assert.equal(jump.airborne,false);assert.ok(Math.abs(p.y-previous)<=.175001);previous=p.y;}
 assert.equal(p.y,5.85);
 direction.negate();for(let n=0;n<205;n++){const floor=w.move(p,direction,'tiferet',jump.offset);jump.update(.02,p,floor,true);assert.equal(jump.airborne,false);assert.ok(Math.abs(p.y-previous)<=.175001);previous=p.y;}
 assert.ok(Math.abs(p.y-1.65)<1e-8);w.dispose();
});
test('home activation yields to Lightstream and restores island detail when returning outdoors',async()=>{
 const {createTreeWorld}=await import(join(temp,'world.mjs')),w=createTreeWorld(new T.Scene()),home=w.home,tiferet=islandById('tiferet'),route=routes.find(r=>r.from==='tiferet'||r.to==='tiferet');
 w.update(0,'tiferet',home.entrance());assert.equal(home.active,true);assert.equal(w.activity().islands.hod,'REDUCED');
 w.update(1,'tiferet',home.entrance(),route.id,route.from===tiferet.id?route.to:route.from);assert.equal(home.active,false);assert.equal(home.exterior.visible,true);
 w.update(2,'tiferet',new T.Vector3(...tiferet.spawn));assert.equal(home.active,false);assert.equal(w.activity().islands.hod,'REDUCED');
 w.update(3,'tiferet',home.entrance());assert.equal(home.active,true);const p=home.root.localToWorld(new T.Vector3(0,1.65,18.5)),d=new T.Vector3(0,0,1).transformDirection(home.root.matrixWorld).multiplyScalar(.1);
 for(let n=0;n<200;n++){w.move(p,d,'tiferet');assert.ok(w.canWalk(p));}w.update(4,'tiferet',p);assert.equal(home.active,false);w.dispose();
});

test('all 22 actual portal rings share tube centers, radii, cross-sections and endpoint tangents',async()=>{
 const {createTreeWorld}=await import(join(temp,'world.mjs')),{streamSection}=await import(join(temp,'lightstream.mjs')),w=createTreeWorld(new T.Scene()),portals=[];
 w.root.updateMatrixWorld(true);w.root.traverse(o=>{if(o.userData.lightstreamPortal)portals.push(o);});assert.equal(portals.length,routes.length*2);
 for(const portal of portals){const {routeId,endpoint}=portal.userData.lightstreamPortal,n=w.lightstream.networks.find(n=>n.route.id===routeId),route=n.route,center=route.curve.getPointAt(endpoint),tangent=route.curve.getTangentAt(endpoint),worldCenter=portal.getWorldPosition(new T.Vector3());
  assert.ok(worldCenter.distanceTo(center)<1e-8);assert.ok(new T.Vector3(0,0,1).applyQuaternion(portal.getWorldQuaternion(new T.Quaternion())).dot(tangent)>.999999);assert.equal(portal.geometry.parameters.radius,streamSection.radius);
  const shell=n.shell.geometry.getAttribute('position');
  for(let j=0;j<=streamSection.radialSegments;j++){const point=new T.Vector3().fromBufferAttribute(shell,endpoint*(streamSection.radialSegments+1)+j).sub(center);assert.ok(Math.abs(point.dot(tangent))<.0001);assert.ok(Math.abs(point.length()-streamSection.radius)<.0001);}
  // Average the radial vertices of the ACTUAL torus to recover its circular centerline.
  const torus=portal.geometry.getAttribute('position'),radial=portal.geometry.parameters.radialSegments,tubular=portal.geometry.parameters.tubularSegments,ring=[];
  for(let i=0;i<tubular;i++){const p=new T.Vector3();for(let j=0;j<radial;j++)p.add(new T.Vector3().fromBufferAttribute(torus,j*(tubular+1)+i));ring.push(p.divideScalar(radial).applyMatrix4(portal.matrixWorld));}
  const geometry=n.ribbon.geometry,positions=geometry.getAttribute('position'),normals=geometry.getAttribute('aN'),bins=geometry.getAttribute('aB');
  for(let strand=0;strand<6;strand++){const index=(strand*129+endpoint*128)*2,p=new T.Vector3().fromBufferAttribute(positions,index);assert.ok(p.distanceTo(center)<.0001);assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(normals,index).dot(tangent))<.0001);assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(bins,index).dot(tangent))<.0001);}

 }
 w.dispose();
});
test('decorative rings use the same transported section frames, including unequal endpoint elevations',async()=>{
 const {createLightstream,lightstreamSection,portalAttachment,streamSection}=await import(join(temp,'lightstream.mjs')),root=new T.Group(),stream=createLightstream(root);
 for(const n of stream.networks)for(let j=0;j<=128;j++){const section=lightstreamSection(n.route,j/128);assert.ok(Math.abs(section.normal.dot(section.tangent))<1e-8);assert.ok(Math.abs(section.binormal.length()-1)<1e-8);assert.ok(Number.isFinite(section.rotation.w));}
 for(const height of [-18,7,38]){const start=new T.Vector3(12,1.65,22),end=new T.Vector3(70,height,-90),curve=new T.CubicBezierCurve3(start,new T.Vector3(25,26,-5),new T.Vector3(55,height+18,-65),end),route={...routes[0],start,end,curve};
  const tube=new T.TubeGeometry(curve,streamSection.segments,streamSection.radius,streamSection.radialSegments,false),positions=tube.getAttribute('position');
  for(const endpoint of [0,1]){const frame=portalAttachment(route,endpoint),offset=endpoint*streamSection.segments*(streamSection.radialSegments+1),center=new T.Vector3();for(let j=0;j<streamSection.radialSegments;j++){const p=new T.Vector3().fromBufferAttribute(positions,offset+j);center.add(p);assert.ok(Math.abs(p.clone().sub(frame.center).dot(frame.tangent))<.00001);}assert.ok(center.divideScalar(streamSection.radialSegments).distanceTo(frame.center)<.00001);assert.ok(Math.abs(frame.platform.y-(frame.center.y-1.65+.08))<1e-9);}
  tube.dispose();
 }
 stream.dispose();
});
test('visible tunnel centerline remains the unmodified passenger trajectory in both directions',async()=>{
 for(const route of routes)for(const from of [route.from,route.to]){const p=createPassenger(),camera=new T.PerspectiveCamera();camera.position.copy(from===route.from?route.start:route.end);assert.ok(p.start(route,from,camera));
  for(let j=0;j<2000&&p.active;j++){p.update(.05,camera,false);if(p.active){const u=from===route.from?travelProgress(p.progress,route.flight.ramp):1-travelProgress(p.progress,route.flight.ramp);assert.ok(camera.position.distanceTo(route.curve.getPointAt(u))<1e-8);}}
  assert.equal(p.owner,'walk');assert.ok(camera.position.distanceTo(from===route.from?route.end:route.start)<1e-8);
 }
});
test('a real jump onto a bedroom mattress lands on the visible furniture surface',async()=>{
 const {createTreeWorld}=await import(join(temp,'world.mjs')),w=createTreeWorld(new T.Scene()),h=w.home,jump=createJump(w.jumpSolids),p=h.root.localToWorld(new T.Vector3(-13.75,5.85,9.5));
 const direction=new T.Vector3(-1,0,0).transformDirection(h.root.matrixWorld).multiplyScalar(.08);jump.request();let travelled=0;
 for(let n=0;n<120;n++){const d=jump.offset>.7&&travelled<1.2?direction:new T.Vector3();const before=p.clone(),floor=w.move(p,d,'tiferet',jump.offset);travelled+=before.distanceTo(p);jump.update(.02,p,floor,true);}
 assert.ok(travelled>1.1,'walked onto the bed while airborne');
 assert.ok(Math.abs(p.y-(4.2+.605+1.65))<.001,`standing on the visible mattress: ${p.y}`);assert.equal(jump.airborne,false);w.dispose();
});

test('straight passages keep the passenger corridor clear of fixed buildings and landmarks',async()=>{
 const {createTreeWorld}=await import(join(temp,'world.mjs')),w=createTreeWorld(new T.Scene());
 for(const r of routes){const tangent=r.end.clone().sub(r.start).normalize(),side=new T.Vector3(-tangent.z,0,tangent.x);
  for(let j=0;j<=400;j++){const p=r.curve.getPointAt(j/400);for(const offset of [-.5,0,.5])assert.ok(w.canWalk(p.clone().addScaledVector(side,offset)),`${r.id} building clearance at ${j}/400`);}
 }
 w.dispose();
});

test('Tiferet playground is grounded, with solid fixtures and open circulation',async()=>{
 const {createTreeWorld}=await import(join(temp,'world.mjs'));
 const w=createTreeWorld(new T.Scene());
 try{
  const {home}=w,island=islandById('tiferet');
  const playground=home.exterior.getObjectByName('Harmony · outdoor playground');
  const bounds=new T.Box3().setFromObject(playground);
  assert.ok(Math.abs(bounds.min.y+.103)<.005);
  const local=(x,z)=>home.root.localToWorld(new T.Vector3(x,1.65,z));
  const pad=playground.getObjectByName('Playground · wood-chip bed');
  const groundRay=new T.Raycaster(local(-8.5,26),new T.Vector3(0,-1,0));
  const hits=groundRay.intersectObject(w.root,true);
  assert.ok(hits.some(({object})=>object===pad));
  assert.ok(hits.some(hit=>Math.abs(hit.point.y+.1)<1e-5),'existing terrain is directly beneath the bed');
  for(const [x,z] of [[-12.08,24.02],[-8.3,24.8],[-3.7,29.75],[-8.8,30.9]])assert.equal(w.canWalk(local(x,z)),false,`solid fixture ${x}, ${z}`);
  for(const [a,b] of [
   [[0,34],[0,13]], [[18,5],[21,5]], [[-2.8,20],[-2.8,33]],
   [[-2.8,33],[-15,33]], [[-15,33],[-15,21]], [[-15,21],[-2.8,21]],
   [[-9.7,27],[-4.7,27]],
  ]){
   const start=local(...a),end=local(...b),p=start.clone(),step=end.clone().sub(start).multiplyScalar(.01);
   for(let i=0;i<100;i++){
    p.y=w.move(p,step,'tiferet');
    assert.ok(onGround(island,p,2)&&w.canWalk(p));
   }
   assert.ok(p.distanceTo(end)<.005,'walk through the approach without a detour');
  }
  // Check the walkable bed as well as solid clearance in the station-corridor test above.
  for(const station of Object.values(island.stations)){
   const end=new T.Vector3(...station),center=new T.Vector3(...island.position);
   const lateral=end.clone().sub(center).cross(new T.Vector3(0,1,0)).normalize();
   for(const side of [-1,0,1])for(let i=0;i<=80;i++){
    const p=center.clone().lerp(end,i/80).addScaledVector(lateral,1.5*side);
    const q=pad.worldToLocal(p);
    assert.ok(q.x*q.x+q.z*q.z>1,'station paving does not cross the bed');
   }
  }
 }finally{w.dispose();}
});

test('M9.1 sandbox entire timber footprint clears radial paving, plaza and swing runouts',async()=>{
 const {createTreeWorld}=await import(join(temp,'world.mjs'));const w=createTreeWorld(new T.Scene());try{
 const h=w.home,pg=h.playground.root,sand=pg.getObjectByName('Playground · raised sand surface'),island=islandById('tiferet'),center=new T.Vector3(...island.position);
 // Sample the timber outer edges, including corners, against every station strip.
 for(let ix=0;ix<=12;ix++)for(let iz=0;iz<=10;iz++){
  const p=pg.localToWorld(new T.Vector3(sand.position.x-1.26+ix*2.52/12,0,sand.position.z-.96+iz*1.92/10));
  assert.ok(Math.hypot(p.x-center.x,p.z-center.z)>20.2,'outside central paved plaza');
  for(const station of Object.values(island.stations)){const end=new T.Vector3(...station),v=end.clone().sub(center).setY(0),d=p.clone().sub(center).setY(0),t=T.MathUtils.clamp(d.dot(v)/v.lengthSq(),0,1);assert.ok(d.addScaledVector(v,-t).length()>1.7,'outside radial strips');}
  const local=h.root.worldToLocal(p.clone());assert.ok(Math.abs(local.x)>2.7||local.z<17.5||local.z>37,'outside main entrance walk');
 }
 for(const swing of pg.children.filter(o=>o.isGroup&&o.position.y===2.35)){assert.ok(Math.abs(sand.position.z-swing.position.z)>3,'full pendulum/dismount clearance');}
 }finally{w.dispose();}
});

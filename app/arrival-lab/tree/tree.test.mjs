import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import ts from 'typescript';
import * as T from 'three';
const temp=await mkdtemp(join(tmpdir(),'tree-preview-'));after(()=>rm(temp,{recursive:true,force:true}));
await symlink(new URL('../../../node_modules',import.meta.url),join(temp,'node_modules'),'dir');
for(const name of ['architecture','lightstream','topology','world','firmament','passenger','boarding','jumping','traversal']){
 const source=await readFile(new URL(['traversal','jumping'].includes(name)?`../${name}.ts`:`./${name}.ts`,import.meta.url),'utf8');
 await writeFile(join(temp,name+'.mjs'),ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText.replace(/(['"])(?:\.\.\/|\.\/)(topology|world|traversal|lightstream|architecture)\1/g,"'./$2.mjs'"));
}
const {islands,routes,islandById,onGround,progress}=await import(join(temp,'topology.mjs'));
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
 // Beyond the recessed station mouths, the full tube clears the terrain surface.
 if(j>=24&&j<=76)assert.ok(p.y>3.4);}
 }
});
test('routes do not cross except at separated station approaches',()=>{
 for(let a=0;a<routes.length;a++)for(let b=a+1;b<routes.length;b++)for(let j=0;j<=40;j++)for(let k=0;k<=40;k++)assert.ok(routes[a].curve.getPointAt(j/40).distanceTo(routes[b].curve.getPointAt(k/40))>6.6);
});
test('bidirectional passenger ownership, monotonic easing, stable arrival and release',()=>{
 let last=0;for(let n=0;n<=100;n++){assert.ok(progress(n/100)>=last);last=progress(n/100);}
 for(const r of routes)for(const reverse of [false,true]){const p=createPassenger(),camera=new T.PerspectiveCamera(),from=reverse?r.to:r.from,to=reverse?r.from:r.to;camera.position.copy(reverse?r.end:r.start);assert.equal(p.owner,'walk');assert.ok(p.start(r,from,camera));assert.equal(p.owner,'skytube');assert.equal(p.start(r,from,camera),false);
 let arrived;for(let n=0;n<3000&&!arrived;n++)arrived=p.update(.05,camera,false);assert.equal(arrived,to);assert.equal(p.owner,'walk');assert.ok(camera.position.distanceTo(reverse?r.start:r.end)<1e-8);assert.ok(Math.abs(new T.Euler().setFromQuaternion(camera.quaternion,'YXZ').z)<1e-8);}
 const p=createPassenger();p.start(routes[0],routes[0].from,new T.PerspectiveCamera());p.cancel();assert.equal(p.owner,'walk');
});
test('world and firmament share explicit disposable ownership and route detail survives transit',async()=>{
 const scene=new T.Scene(),{createTreeWorld}=await import(join(temp,'world.mjs')),{createFirmament}=await import(join(temp,'firmament.mjs'));
 const w=createTreeWorld(scene),f=createFirmament(scene);for(const i of islands){assert.ok(w.canWalk(new T.Vector3(...i.spawn)));for(const a of Object.values(i.stations))assert.ok(w.canWalk(new T.Vector3(...a)));}let allocations=0,disposed=0;const unique=new Set();scene.traverse(o=>{if(o instanceof T.InstancedMesh)unique.add(o);if(o.geometry)unique.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])unique.add(m);});for(const asset of unique){allocations++;asset.addEventListener('dispose',()=>disposed++);}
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
 for(const [patch,reason] of [[{map:true},'map-open'],[{overview:true},'overview'],[{airborne:true},'airborne'],[{owner:'skytube'},'passenger'],[{ready:false},'not-ready'],[{editing:true},'ui-focus'],[{position:position.clone().addScaledVector(direction,-10)},'outside-platform']]){const rejected=boardingState({...context,...patch});assert.equal(rejected.accepted,false);assert.equal(rejected.reason,reason);}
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
 let previous=0;for(let n=0;n<3000&&!arrived;n++){p.look(1,-1);arrived=p.update(.05,camera,n%100<50);if(!arrived){assert.ok(p.progress>=previous&&p.progress<=1);previous=p.progress;}}assert.equal(arrived,'yesod');assert.ok(p.start(route,'yesod',camera));arrived=undefined;for(let n=0;n<3000&&!arrived;n++)arrived=p.update(.05,camera,false);assert.equal(arrived,'malkhut');assert.equal(p.owner,'walk');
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
test('ribbons stay at the inner perimeter, carry physical UV distance and remain static across states',async()=>{
 const {ribbonGeometry,createLightstream}=await import(join(temp,'lightstream.mjs'));
 for(const route of routes){const g=ribbonGeometry(route),p=g.getAttribute('position'),uv=g.getAttribute('uv');assert.equal(p.count,8*129*2);
  for(let strand=0;strand<8;strand++)for(let j=0;j<=128;j++)for(let side=0;side<2;side++){const n=(strand*129+j)*2+side,v=new T.Vector3().fromBufferAttribute(p,n);assert.ok(Math.abs(v.distanceTo(route.curve.getPointAt(j/128))-2.96)<.0001);assert.ok(Math.abs(uv.getX(n)-j/128*route.length/28)<.00001);}g.dispose();}
 const root=new T.Group(),stream=createLightstream(root),route=routes[0],n=stream.networks[0],geometry=n.ribbons.geometry;
 stream.update(1,route.from,route.start,route.id,false,0);const boarding=n.energy;
 for(let j=1;j<=50;j++)stream.update(1+j*.02,route.from,route.start,route.id,false,.5);
 assert.ok(n.energy>boarding);assert.equal(n.tier,'FULL');assert.ok(n.near.visible);assert.ok(n.ribbons.visible);assert.equal(n.ribbons.geometry,geometry);
 stream.update(3,route.to,route.end,route.id,true,.5);assert.equal(n.material.uniforms.phase.value,0);assert.equal(n.material.uniforms.energy.value,0);
 for(let j=0;j<100;j++)stream.update(3+j*.05,route.to,new T.Vector3(9999,0,9999),undefined,false);assert.ok(n.energy<.001);assert.equal(n.tier,'DORMANT');assert.ok(n.far.visible);assert.ok(!n.near.visible);
 const {disposeTree}=await import(join(temp,'world.mjs'));disposeTree(root);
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

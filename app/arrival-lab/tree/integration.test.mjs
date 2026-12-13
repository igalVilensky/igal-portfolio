import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
let assetStub;const cache=new Map();
function load(path,parent=import.meta.url){const url=new URL(path,parent);if(!/\.(ts|js)$/.test(url.pathname))url.pathname+='.ts';if(cache.has(url.href))return cache.get(url.href);const exports={};cache.set(url.href,exports);const source=readFileSync(url,'utf8');new Function('require','exports',ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(id=>id==='./character-assets'&&assetStub?assetStub:id==='three'?T:id.includes('RoundedBoxGeometry')?{RoundedBoxGeometry}:id.includes('BufferGeometryUtils')?{mergeGeometries}:load(id,url),exports);return exports;}
const discovery=load('./discovery.ts'),{islands}=load('./topology.ts');
test('one discovery model tolerates corrupt/old storage, merges progress and rejects undiscovered or busy travel',()=>{
 for(const raw of [null,'bad','{}','null'])assert.deepEqual([...discovery.readDiscovery(raw)],['malkhut']);
 const visited=discovery.readDiscovery(JSON.stringify({visited:['yesod','fake','yesod']}));assert.deepEqual([...visited],['malkhut','yesod']);
 const merged=discovery.mergeDiscovery(visited,['hod']);const reloaded=discovery.readDiscovery(JSON.stringify([...merged]));assert.deepEqual([...reloaded],[...merged]);
 assert.equal(discovery.fastTravelDestination('tiferet',reloaded,false),undefined);assert.equal(discovery.fastTravelDestination('hod',reloaded,true),undefined);
 for(const i of islands){assert.equal(discovery.fastTravelDestination(i.id,new Set(islands.map(i=>i.id)),false).distanceTo(new T.Vector3(...i.spawn)),0);}
});
const {createHarmonyHome}=load('./harmony/home.ts'),{createInhabitantNavigation}=load('./inhabitant-navigation.ts'),{createFamily}=load('../family.ts'),{createMango}=load('./mango.ts');
const scene=new T.Scene(),home=createHarmonyHome(scene,{photoLoader:{load(){}}});scene.updateMatrixWorld(true);const nav=createInhabitantNavigation(home);
test('Tiferet graph has connected activity anchors, safe bidirectional edges, rooms and outdoor access',()=>{
 const connected=new Set([0]);for(let n=0;n<nav.nodes.length;n++){let changed=false;for(const [a,b] of nav.edges){if(connected.has(a)&&!connected.has(b)){connected.add(b);changed=true;}if(connected.has(b)&&!connected.has(a)){connected.add(a);changed=true;}}if(!changed)break;}assert.equal(connected.size,nav.nodes.length);assert.ok(nav.nodes.length>100);assert.ok(nav.spots.some(s=>s.room==='outdoors'));assert.ok(nav.spots.some(s=>s.room==='family'));assert.ok(nav.spots.some(s=>s.activity==='sitting'));
 for(let i=0;i<5;i++)for(const s of nav.spots)if(i!==s.node)assert.ok(nav.route(i,s.node).length,`${i} -> ${s.room}`);
 const upper=nav.spots.filter(s=>['igal','amelia','nataniel','adriel'].includes(s.room));assert.equal(upper.length,4);for(const s of upper)assert.ok(nav.nodes[s.node][2]>4,'personal room is upstairs');
 for(const [a,b] of nav.edges){for(const [from,to] of [[a,b],[b,a]]){const p=nav.points[from].clone().add(new T.Vector3(0,1.65,0)),end=nav.points[to].clone().add(new T.Vector3(0,1.65,0)),d=end.clone().sub(p).setY(0);nav.move(p,d);assert.ok(p.distanceTo(end)<.15,`${from} -> ${to}`);assert.ok(home.canWalk(p));}}
});
test('family reuses identities, owns instances, pauses outside Tiferet and cleans up exactly once',()=>{
 const family=createFamily(scene,[],{},nav),other=createFamily(new T.Scene());assert.deepEqual(family.people.map(p=>p.spec.id),['igal','anastasia','amelia','nataniel','adriel']);assert.notEqual(family.people[0].person,other.people[0].person);const before=family.people.map(p=>p.person.position.clone());
 family.update(1000,.1,false,new T.Vector3(),false);family.people.forEach((p,i)=>assert.equal(p.person.position.distanceTo(before[i]),0));
 const moved=new Set();for(let i=0;i<1200;i++){const previous=family.people.map(p=>p.person.position.clone());family.update(i*100,.1,true,new T.Vector3(500,1.65,500),true);family.people.forEach((p,n)=>{assert.ok(p.person.position.distanceTo(previous[n])<.5,'no movement teleport');const eye=p.person.position.clone().add(new T.Vector3(0,1.65,0));assert.ok(home.canWalk(eye));assert.ok(Math.abs(home.floorEye(eye)-eye.y)<.2,'floor support');if(p.person.position.distanceTo(before[n])>2)moved.add(n);});}assert.equal(moved.size,5);
 assert.equal(family.root.children.length,5);for(const p of family.people){const eye=p.person.position.clone().add(new T.Vector3(0,1.65,0));assert.ok(home.canWalk(eye));assert.ok(Number.isFinite(p.person.position.y));}
 let disposals=0;const g=family.people[0].target.geometry;g.addEventListener('dispose',()=>disposals++);family.dispose();family.dispose();assert.equal(disposals,1);assert.equal(family.root.parent,null);other.dispose();
});
test('Mango has feline anatomy, traverses safe graph, rests, observes, pauses and disposes resources',()=>{
 const cat=createMango(scene,nav);const anatomy=[];cat.root.traverse(o=>anatomy.push(o.name));assert.equal(anatomy.filter(n=>n==='Mango leg').length,4);assert.equal(anatomy.filter(n=>n==='Mango eye').length,2);assert.ok(anatomy.includes('Mango tail'));const states=new Set(),player=nav.points[nav.gather[0]].clone();let disposed=0;cat.root.traverse(o=>{if(o.geometry)o.geometry.addEventListener('dispose',()=>disposed++);});
 for(let i=0;i<5000;i++){cat.update(.1,false,player,[player],true);states.add(cat.state);const eye=cat.root.position.clone().add(new T.Vector3(0,1.65,0));assert.ok(home.canWalk(eye));}
 for(const state of ['walking','sitting','resting','observing'])assert.ok(states.has(state),state);
 const p=cat.root.position.clone();cat.update(1,false,player,[player],false);assert.equal(p.distanceTo(cat.root.position),0);assert.equal(cat.root.visible,false);
 cat.dispose();const count=disposed;cat.dispose();assert.ok(count>15);assert.equal(disposed,count);assert.equal(cat.root.parent,null);
});
test('integration uses original dock, touch, conversation and controller while menu ownership gates movement',()=>{
 const source=readFileSync(new URL('./TreePreview.client.vue',import.meta.url),'utf8');assert.match(source,/class="arrival-tools"/);assert.match(source,/import '..\/arrival.css'/);assert.match(source,/<TouchControls/);assert.match(source,/createLook\(camera,canvas/);assert.match(source,/useWorldConversation/);assert.match(source,/Escape'&&map.value\)\{e.preventDefault\(\);e.stopImmediatePropagation\(\)/);assert.match(source,/escape:\(\)=>look\?\.stop\(\)/);assert.match(source,/busy:riding.value\|\|passenger.active/);assert.match(source,/world!\.update\(elapsed,id,camera.position/);assert.doesNotMatch(source,/class="onboarding"|class="touch"|class="eyebrow"/);
});

const {performFastTravel}=load('./fast-travel.ts');
test('fast travel commits all lifecycle state before input resumes and leaves Lightstream ownership intact',()=>{
 const camera=new T.PerspectiveCamera(),events=[],visited=new Set(['malkhut','tiferet']);let current='malkhut';
 const context={ready:true,busy:false,camera,canWalk:()=>true,begin:()=>events.push('close-menu-and-suspend'),reset:()=>events.push('reset-support'),setCurrent:id=>{current=id;events.push('island');},activate:id=>{assert.equal(current,id);assert.equal(camera.position.distanceTo(new T.Vector3(...islands.find(i=>i.id===id).spawn)),0);events.push('world-and-inhabitants');},sync:()=>events.push('look'),resume:()=>events.push('input')};
 assert.equal(performFastTravel('yesod',visited,context),false);assert.equal(events.length,0);
 context.busy=true;assert.equal(performFastTravel('tiferet',visited,context),false);assert.equal(events.length,0);
 context.busy=false;context.canWalk=()=>false;assert.equal(performFastTravel('tiferet',visited,context),false);assert.equal(events.length,0);
 context.canWalk=()=>true;assert.ok(performFastTravel('tiferet',visited,context));assert.deepEqual(events,['close-menu-and-suspend','reset-support','island','world-and-inhabitants','look','input']);
 assert.deepEqual([...visited],['malkhut','tiferet']);assert.ok(camera.quaternion.toArray().every(Number.isFinite));
});

test('late family asset completion disposes its library without touching a removed scene',async()=>{
 const previous=globalThis.window;globalThis.window={};let finish,disposed=0,created=0;const pending=new Promise(resolve=>{finish=resolve;});assetStub={loadCharacterAssets:()=>pending};
 const scene=new T.Scene();let family;
 try{family=createFamily(scene,[],{},nav);family.dispose();finish({dispose(){disposed++;},create(){created++;throw Error('disposed scene must not be modified');}});await family.ready;assert.equal(created,0);assert.equal(disposed,1);assert.equal(scene.children.length,0);}
 finally{family?.dispose();assetStub=undefined;if(previous===undefined)delete globalThis.window;else globalThis.window=previous;}
});
test('navigation derives coordinates from the actual rotated Tiferet house and stays on its island',()=>{
 const {createTreeWorld}=load('./world.ts'),{onGround,islandById}=load('./topology.ts');const scene=new T.Scene(),world=createTreeWorld(scene),graph=createInhabitantNavigation(world.home);
 try{for(const p of graph.points){assert.ok(onGround(islandById('tiferet'),p,2));assert.ok(world.home.canWalk(p.clone().add(new T.Vector3(0,1.65,0))));}for(let i=0;i<5;i++)for(const spot of graph.spots)if(i!==spot.node)assert.ok(graph.route(i,spot.node).length);assert.equal(graph.spots.filter(s=>s.activity==='sitting').length,1);}
 finally{world.dispose();assert.equal(scene.children.length,0);}
});

test('original camera controller releases capture for every modal and resumes without held movement',()=>{
 const oldWindow=globalThis.window,oldDocument=globalThis.document;globalThis.window=new EventTarget();globalThis.document=new EventTarget();
 const canvas=new EventTarget();canvas.focus=()=>{};const doc=globalThis.document;doc.exitPointerLock=()=>{doc.pointerLockElement=null;doc.dispatchEvent(new Event('pointerlockchange'));};
 const {createLook}=load('../camera.ts'),look=createLook(new T.PerspectiveCamera(),canvas,{activate(){},hover(){},escape(){},manual(){},jump(){}});
 function walk(){const e=new Event('keydown',{cancelable:true});Object.defineProperties(e,{key:{value:'w'},code:{value:'KeyW'},target:{value:canvas}});window.dispatchEvent(e);}
 try{for(const menu of ['map','settings','inspection','conversation']){walk();assert.ok(look.movement(.1).active,menu);doc.pointerLockElement=canvas;look.setEnabled(false);assert.equal(doc.pointerLockElement,null);walk();assert.equal(look.movement(.1).active,false);look.setEnabled(true);assert.equal(look.movement(.1).active,false);walk();assert.ok(look.movement(.1).active);}}
 finally{look.dispose();if(oldWindow===undefined)delete globalThis.window;else globalThis.window=oldWindow;if(oldDocument===undefined)delete globalThis.document;else globalThis.document=oldDocument;}
});
test('Mango reaches and eats a real kitchen portion through the existing house graph',()=>{
 const {createMangoBehavior}=load('./mango-behavior.ts'),root=new T.Group();scene.add(root);const b=createMangoBehavior(root,nav,{domestic:home.domestic,random:()=>.3,allowed:p=>{const q=home.root.worldToLocal(p.clone());return Math.abs(q.x)<17.6&&Math.abs(q.z)<13.6&&!(q.y<1&&q.x< -4&&q.z>3);}});b.needs.hunger=.7;home.domestic.activate('fridge');home.domestic.connectFood({carried:()=>true,feed:()=>true});home.domestic.activate('cat-bowl');const player=new T.Vector3(14,1.65,8),seen=new Set();
 try{for(let i=0;i<600;i++){const previous=root.position.clone();home.domestic.update(.1,{matrixWorld:new T.Matrix4(),updateMatrixWorld(){}},true);b.update(.1,player);seen.add(b.state);assert.ok(root.position.distanceTo(previous)<.2);assert.ok(home.canWalk(root.position.clone().add(new T.Vector3(0,1.65,0))));if(b.state==='eating')assert.ok(root.position.distanceTo(home.domestic.bowlApproach)<1); }assert.ok(seen.has('eating'));assert.ok(seen.has('grooming'));assert.equal(home.domestic.full,false);assert.ok(b.needs.hunger<.3);}finally{b.dispose();root.removeFromParent();}
});
test('Christmas foliage is a reachable contextual light switch rather than a self-occluding target',()=>{const eye=new T.Vector3(16.6,1.65,6.4);home.update(eye);scene.updateMatrixWorld(true);const ray=new T.Raycaster(eye,new T.Vector3(16.6,1.3,8.6).sub(eye).normalize());const target=home.nearest(eye,'en',ray);assert.equal(target?.id,'christmas');const before=home.domestic.lights;assert.ok(home.activate(target.id));assert.equal(home.domestic.lights,!before);});

test('both new stair flights connect their levels through the actual visitor and NPC collision graph',()=>{
 const {houseFlights}=load('./harmony/plan.ts');
 for(const f of houseFlights.filter(f=>f.id!=='main')){
  const [a,b,z0,z1]=f.bounds,x=(a+b)/2;
  for(const reverse of [false,true]){
   const from=reverse?z1+.48:z0-.48,to=reverse?z0-.48:z1+.48;
   const lower=f.ascendingZ!==reverse,start=lower?f.low:f.high,end=lower?f.high:f.low;
   const p=new T.Vector3(x,start+1.65,from);
   const count=Math.ceil(Math.abs(to-from)/.05);
   for(let j=0;j<count;j++)p.y=home.move(p,new T.Vector3(0,0,(to-from)/count));
   assert.ok(p.distanceTo(new T.Vector3(x,end+1.65,to))<.08,`${f.id} reverse=${reverse}: ${p.toArray()}`);
  }
  const elevation=f.id==='cellar'?f.low:f.high;
  assert.ok(nav.points.some(p=>Math.abs(p.y-elevation)<.001),`${f.id} is reachable in the NPC graph`);
 }
});

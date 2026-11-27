import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import * as T from 'three';
const cache=new Map();
function load(file){const url=new URL(file,import.meta.url);if(cache.has(url.href))return cache.get(url.href);const out={};cache.set(url.href,out);new Function('require','exports',ts.transpileModule(readFileSync(url,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(name=>name==='three'?T:load(new URL(name+'.ts',url).href),out);return out;}
// Labels are the only DOM dependency; no renderer, browser or screenshot is used.
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>({fillRect(){},fillText(){}})})};
const {createActivityEnvironments,activityEntrances,buildCreationStudio}=load('./activity-environments.ts');
const {createBuilderStore,builderKey,parseCreation}=load('./builder-model.ts');
const {readPrints,storageKey}=load('./print-model.ts');
const aquatic=load('./lagoon-model.ts');
test('exclusive activation restores exact scene visibility, atmosphere and player pose',()=>{
 const scene=new T.Scene(),visible=new T.Group(),hidden=new T.Group();hidden.visible=false;scene.add(visible,hidden);const fog=new T.Fog('#abc',1,100),background=new T.Color('#123');scene.fog=fog;scene.background=background;
 const worlds=createActivityEnvironments(scene),camera=new T.PerspectiveCamera();const roots=activityEntrances.map(e=>{const root=new T.Group();scene.add(root);worlds.register(e.id,root,[]);return root;});
 camera.position.set(...activityEntrances[0].point);camera.rotation.set(.1,.7,0);const position=camera.position.clone(),rotation=camera.quaternion.clone();
 assert.equal(worlds.enter('creation-yard',camera,false),false);assert.equal(worlds.enter('creation-yard',camera,true),true);assert.equal(worlds.enter('print-lab',camera,true),false);assert.equal(visible.visible,false);assert.equal(roots[0].visible,true);assert.equal(hidden.visible,false);
 visible.visible=true;worlds.enforce();assert.equal(visible.visible,false);camera.position.set(0,0,0);assert.equal(worlds.leave(camera),true);assert(camera.position.equals(position));assert(camera.quaternion.equals(rotation));assert.equal(scene.fog,fog);assert.equal(scene.background,background);assert.equal(visible.visible,true);assert.equal(hidden.visible,false);assert(roots.every(r=>!r.visible));assert.equal(worlds.leave(camera),false);worlds.dispose();
});
test('each registered entrance activates only from its physical location and has bounded movement',()=>{
 const scene=new T.Scene(),worlds=createActivityEnvironments(scene),camera=new T.PerspectiveCamera();
 for(const entry of activityEntrances){const root=new T.Group();scene.add(root);worlds.register(entry.id,root,[]);camera.position.set(0,1.65,0);assert.equal(worlds.enter(entry.id,camera,true),false);camera.position.set(...entry.point);assert(worlds.enter(entry.id,camera,true));assert.deepEqual(camera.position.toArray(),[...entry.spawn]);if(entry.id==='creation-yard'){worlds.move(camera.position,new T.Vector3(1000,0,1000));assert(camera.position.x<=-143.5&&camera.position.z<=151);}assert(worlds.leave(camera));}
 assert.equal(new Set(worlds.targets.map(t=>t.userData.activityEntrance)).size,3);worlds.dispose();assert.equal(worlds.entranceRoot.parent,null);
});
test('legacy construction coordinates, storage identifier, orientation and undo survive studio relocation',()=>{
 const piece={id:1,type:'block',x:-166,y:.5,z:132,rotation:1,color:'#ed896a'},raw=JSON.stringify({version:1,pieces:[piece]});assert.equal(builderKey,'arrival-creation-yard-v1');const loaded=parseCreation(raw);assert.deepEqual(loaded,[piece]);let saved;const store=createBuilderStore(loaded,v=>saved=v);assert(store.put({...piece,color:'#76cbb7'}));assert.equal(parseCreation(saved)[0].rotation,1);store.undo();assert.deepEqual(parseCreation(saved),[piece]);assert.equal(store.put({...piece,x:-142}),false);
});
test('figurine storage retains designs without duplication and swim reset returns walking state',()=>{
 const design={type:'rocket',base:'sphere',addon:'ears',color:'#66d8cb'};const saved=readPrints(JSON.stringify({selected:design,collection:[design]}));assert.equal(saved.collection.length,1);assert.deepEqual(readPrints(JSON.stringify(saved)),saved);assert.equal(typeof storageKey,'string');const swim=aquatic.createSwimming(),p={x:-165,y:-2,z:65};swim.update(.05,p,{x:0,z:0},0);assert(swim.active);swim.reset();assert.equal(swim.state,'land');assert.equal(aquatic.waterState({x:-180,y:-5.35,z:65}),'land');
});
test('studio teardown releases owned geometry and material resources',()=>{
 const scene=new T.Scene(),solids=[],studio=buildCreationStudio(scene,solids);let geometry=0,material=0;solids[0].geometry.addEventListener('dispose',()=>geometry++);solids[0].material.addEventListener('dispose',()=>material++);studio.dispose();assert.equal(geometry,1);assert.equal(material,1);assert.equal(studio.root.parent,null);
});

test('teardown of an active environment relinquishes ownership and restores the outdoor scene',()=>{
 const scene=new T.Scene(),outdoors=new T.Group(),root=new T.Group();scene.add(outdoors,root);const worlds=createActivityEnvironments(scene),camera=new T.PerspectiveCamera();worlds.register('creation-yard',root,[]);camera.position.set(...activityEntrances[0].point);const before=camera.position.clone();assert(worlds.enter('creation-yard',camera,true));worlds.dispose();assert.equal(worlds.active,null);assert(outdoors.visible);assert(!root.visible);assert(camera.position.equals(before));
});
test('the explicit carry return rule preserves a held figurine and its pickup transform',()=>{
 const {createCarryables}=load('./carryables.ts'),carry=createCarryables([]),parent=new T.Group(),toy=new T.Group();parent.add(toy);toy.position.set(-74,.9,50);toy.rotation.y=.7;toy.scale.setScalar(.8);toy.updateMatrix();const before=toy.matrix.clone();carry.register(toy);assert(carry.pickup(toy));toy.position.set(0,0,0);carry.cancel();toy.updateMatrix();assert(toy.matrix.equals(before));assert.equal(toy.parent,parent);assert.equal(carry.held,undefined);carry.dispose();
});

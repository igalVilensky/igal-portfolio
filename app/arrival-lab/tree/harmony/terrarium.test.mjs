import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import * as T from 'three';

const modules=new Map();
function load(path,origin=import.meta.url){
 const url=new URL(path.endsWith('.ts')?path:path+'.ts',origin);
 if(modules.has(url.href))return modules.get(url.href);
 const exports={};
 modules.set(url.href,exports);
 const source=ts.transpileModule(readFileSync(url,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 new Function('require','exports',source)(id=>id==='three'?T:load(id,url),exports);
 return exports;
}
const {createTerrarium,restoreDune,duneStorageKey,duneId}=load('./terrarium');
const {PhysicalObjectRegistry}=load('../physical-objects');
function setup(t,initial){
 const previous=globalThis.localStorage;
 const storage=new Map(initial?[[duneStorageKey,JSON.stringify({version:1,...initial})]]:[]);
 globalThis.localStorage={getItem:id=>storage.get(id)??null,setItem:(id,value)=>storage.set(id,value)};
 const dune=createTerrarium(),scene=new T.Scene(),camera=new T.PerspectiveCamera(),registry=new PhysicalObjectRegistry();
 scene.add(dune.root);dune.bind(registry,scene);camera.position.set(0,.61,.92);
 t.after(()=>{dune.dispose();if(previous===undefined)delete globalThis.localStorage;else globalThis.localStorage=previous;});
 const tick=seconds=>{for(let i=0;i<Math.round(seconds*20);i++)dune.update(.05,camera,false,true);};
 return {dune,scene,camera,registry,storage,tick};
}

test('drinking drains stored water and the open door enables one refill',t=>{
 const {dune,camera,tick}=setup(t,{water:.9,thirst:.85});
 const start=dune.dragon.position.clone();
 tick(5);
 assert.ok(dune.dragon.position.distanceTo(start)>.05);
 assert.ok(dune.dragon.children[0].position.y>.13,'climbing raises the articulated body');
 tick(19);
 assert.ok(dune.read().water<.87,JSON.stringify(dune.read()));
 assert.equal(dune.interact('refill',camera),false);
 assert.equal(dune.interact('open',camera),true);
 assert.equal(dune.interact('refill',camera),false,'door must be physically open');
 tick(.9);
 assert.equal(dune.interact('refill',camera),true);
 assert.equal(dune.read().water,1);
 assert.equal(dune.interact('refill',camera),false);
});

test('one bounded cricket batch moves and can be hunted without accumulating',t=>{
 const {dune,camera,tick}=setup(t,{door:true,hunger:.75,thirst:.15,water:.7});
 assert.equal(dune.interact('feed',camera),true);
 assert.equal(dune.read().crickets,3);
 assert.equal(dune.interact('feed',camera),false);
 tick(35);
 assert.ok(dune.read().crickets<3,JSON.stringify(dune.read()));
 assert.ok(dune.read().hunger<.75,'hunting satisfies hunger before prey expire');
});

test('carry uses one live rig, blocks competing owners and recovers at its home',t=>{
 const {dune,camera,scene,registry,storage,tick}=setup(t,{door:true});
 const same=dune.dragon;
 assert.equal(dune.interact('pickup',camera,true),false);
 registry.register({...registry.get(duneId),id:'book'});
 registry.pickup('book');
 assert.equal(dune.interact('pickup',camera),false);
 registry.release('book');
 assert.equal(dune.interact('pickup',camera),true);
 assert.equal(registry.held,duneId);
 assert.notEqual(same.parent,dune.root);
 assert.equal(same.parent.parent,scene);
 assert.equal(dune.interact('close',camera),false);
 assert.equal(dune.interact('pet',camera),true);
 assert.equal(dune.interact('pet',camera),false);
 camera.position.z=2;
 assert.equal(dune.interact('return',camera),false);
 assert.equal(dune.recover(),true);
 assert.equal(same.parent,dune.root);
 assert.equal(registry.held,undefined);
 assert.ok(!('held' in JSON.parse(storage.get(duneStorageKey))));
 camera.position.z=.92;
 tick(3);
 assert.equal(dune.interact('pickup',camera),true);
 assert.equal(dune.interact('return',camera),true);
 assert.equal(dune.dragon,same);
});

test('validated saves restore lighting, door and volume, with no held state',t=>{
 const {dune,camera,storage}=setup(t,{door:true,lamp:false,water:.34,hunger:3,held:true});
 assert.equal(dune.held,false);
 assert.equal(dune.dragon.parent,dune.root);
 assert.equal(dune.read().hunger,1);
 assert.equal(dune.read().water,.34);
 assert.equal(dune.read().lamp,false);
 assert.equal(dune.interact('lampOn',camera),true);
 const restored=restoreDune(storage.get(duneStorageKey));
 assert.equal(restored.lamp,true);
 assert.equal(restored.water,.34);
 assert.equal(restoreDune('invalid').water,1);
});

test('owned geometry, materials and textures dispose once and registry detaches Dune',t=>{
 const {dune,scene,registry}=setup(t,{door:true});
 const resources=new Set();
 scene.traverse(o=>{
  if(o.geometry)resources.add(o.geometry);
  if(o.material){
   resources.add(o.material);
   if(o.material.map)resources.add(o.material.map);
   if(o.material.bumpMap)resources.add(o.material.bumpMap);
  }
  if(o.isInstancedMesh)resources.add(o);
 });
 let disposed=0;
 for(const resource of resources)resource.addEventListener('dispose',()=>disposed++);
 dune.dispose();dune.dispose();
 assert.equal(disposed,resources.size);
 assert.equal(registry.get(duneId),undefined);
 assert.equal(dune.root.parent,null);
});

test('the moving door and habitat keep the body and tail inside the walkable space',t=>{
 const {dune,camera,tick}=setup(t,{thirst:.9,water:.7});
 assert.equal(dune.blocks(.2,.32,.12,.1),true);
 assert.equal(dune.interact('open',camera),true);
 tick(1);
 assert.equal(dune.blocks(.2,.32,.12,.1),false);
 assert.equal(dune.blocks(-.546,.8,.12,.1),true);
 const body=dune.dragon.children[0],tip=new T.Vector3();
 for(let i=0;i<36;i++){
  tick(.75);
  const position=dune.dragon.position;
  assert.ok(Math.hypot(position.x-.085,position.z-.237)>.104,'the body avoids the dish');
  let joint=body.children.find(o=>o.isGroup&&o.position.z<-.04);
  while(joint){
   joint.getWorldPosition(tip);
   assert.ok(Math.abs(tip.x)<.459&&Math.abs(tip.z)<.28,'tail remains inside the glass');
   joint=joint.children.find(o=>o.isGroup);
  }
 }
});

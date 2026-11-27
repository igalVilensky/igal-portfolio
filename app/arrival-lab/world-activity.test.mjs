import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import * as T from 'three';
const exports={};new Function('require','exports',ts.transpileModule(readFileSync(new URL('./world-activity.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(()=>T,exports);
const {createWorldActivity}=exports;
const bounds=()=>new T.Box3(new T.Vector3(-5,-5,-5),new T.Vector3(5,5,5));
function setup(){const manager=createWorldActivity(),camera=new T.PerspectiveCamera(60,1,.1,3000);manager.register({id:'zone',bounds:bounds(),fullDistance:20,exitMargin:10});return {manager,camera};}
function move(manager,camera,x,look=0,dt=0){camera.position.set(x,0,0);camera.lookAt(look,0,0);manager.evaluate(camera,dt,false);return manager.tier('zone');}
test('inside, boundary hysteresis, reduced visibility and dormant camera context',()=>{
 const {manager,camera}=setup();assert.equal(move(manager,camera,0),'FULL');
 assert.equal(move(manager,camera,30),'FULL');assert.equal(move(manager,camera,36),'REDUCED');
 assert.equal(move(manager,camera,30),'REDUCED');assert.equal(move(manager,camera,24),'FULL');
 assert.equal(move(manager,camera,600),'REDUCED'); // distant landmark in frustum
 assert.equal(move(manager,camera,600,900),'DORMANT');
 assert.equal(move(manager,camera,0),'FULL');
});
test('fast movement preactivates before arrival and dt-zero reevaluation retains lookahead',()=>{
 const {manager,camera}=setup();move(manager,camera,150,500,.05);
 assert.equal(move(manager,camera,100,500,.5),'FULL');
 assert.equal(move(manager,camera,100,500,0),'FULL');
});
test('isolation never writes visibility; restore recomputes with fresh position',()=>{
 const {manager,camera}=setup(),root=new T.Group(),child=new T.Mesh(new T.BoxGeometry(),new T.MeshBasicMaterial());root.add(child);
 manager.register({id:'other',bounds:bounds(),roots:[root]});root.visible=false;
 manager.evaluate(camera,.016,true);assert.equal(manager.tier('other'),'ISOLATED');assert.equal(root.visible,false);
 root.visible=true;camera.position.set(800,0,0);camera.lookAt(900,0,0);manager.evaluate(camera,.016,false);
 assert.equal(manager.tier('zone'),'DORMANT');assert.equal(root.visible,true);assert.equal(child.geometry.attributes.position.count,24);
 manager.dispose();assert.equal(root.children.length,1);assert.equal(root.visible,true);
 child.geometry.dispose();child.material.dispose();
});
test('reduced scheduler conserves elapsed logical time, full and passenger callbacks run each frame',()=>{
 const {manager,camera}=setup();move(manager,camera,600);
 let elapsed=0,calls=0;for(let i=0;i<100;i++)manager.schedule('zone','analytic',.01,dt=>{elapsed+=dt;calls++;});
 assert.equal(calls,10);assert(Math.abs(elapsed-1)<1e-9);
 for(let i=0;i<10;i++)manager.schedule('zone','passenger',.01,()=>calls++,true);
 assert.equal(calls,20);const snapshot=manager.snapshot();assert.equal(snapshot.callbacksSkipped,90);
 move(manager,camera,0);manager.schedule('zone','analytic',.01,()=>calls++);assert.equal(calls,21);
 manager.dispose();manager.schedule('zone','analytic',1,()=>calls++);assert.equal(calls,21);
 assert.throws(()=>manager.register({id:'late',bounds:bounds()}));
});
test('registration and reentry retain resources; duplicate identifiers rejected',()=>{
 const {manager,camera}=setup();assert.throws(()=>manager.register({id:'zone',bounds:bounds()}));
 for(let i=0;i<20;i++){move(manager,camera,600,900);move(manager,camera,0);}
 assert.equal(manager.snapshot().FULL,1);manager.dispose();assert.equal(manager.snapshot().FULL,0);
});

test('isolated activities stay dormant outdoors and only the active owner receives FULL',()=>{
 const manager=createWorldActivity(),camera=new T.PerspectiveCamera();let active=false;
 manager.register({id:'studio',bounds:bounds(),isolatedActive:()=>active});manager.register({id:'island',bounds:bounds()});
 manager.evaluate(camera,.016,false);assert.equal(manager.tier('studio'),'DORMANT');assert.equal(manager.tier('island'),'FULL');
 active=true;manager.evaluate(camera,.016,true);assert.equal(manager.tier('studio'),'FULL');assert.equal(manager.tier('island'),'ISOLATED');
 active=false;manager.evaluate(camera,.016,false);assert.equal(manager.tier('studio'),'DORMANT');assert.equal(manager.tier('island'),'FULL');manager.dispose();
});

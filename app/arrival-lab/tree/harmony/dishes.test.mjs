import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,symlink,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import ts from 'typescript';
import * as T from 'three';
const temp=await mkdtemp(join(tmpdir(),'kitchen-'));after(()=>rm(temp,{recursive:true,force:true}));
await symlink(new URL('../../../../node_modules',import.meta.url),join(temp,'node_modules'),'dir');
for(const name of ['dishes','physical-objects','object-placement','topology']){
 const source=await readFile(new URL(name==='dishes'?'./dishes.ts':`../${name}.ts`,import.meta.url),'utf8');
 await writeFile(join(temp,name+'.mjs'),ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText.replaceAll("'../topology'","'./topology.mjs'").replaceAll("'./topology'","'./topology.mjs'"));
}
const {createKitchenDishes}=await import(join(temp,'dishes.mjs'));
const {PhysicalObjectRegistry}=await import(join(temp,'physical-objects.mjs'));
const {createObjectPlacement}=await import(join(temp,'object-placement.mjs'));
const values=new Map();globalThis.localStorage={getItem:k=>values.get(k)||null,setItem:(k,v)=>values.set(k,v)};
test('cupboard dishes share registry identity, validated supports, carry exclusion and reload',()=>{
 values.clear();const scene=new T.Scene(),house=new T.Group();house.position.z=-415.15;scene.add(house);scene.updateMatrixWorld(true);
 const top=new T.Mesh(new T.BoxGeometry(3,.1,2),new T.MeshStandardMaterial());top.position.set(10,.9,-409);scene.add(top);scene.updateMatrixWorld(true);
 const registry=new PhysicalObjectRegistry(),placement=createObjectPlacement([top]);let open=false;
 const kitchen=createKitchenDishes(house,()=>open);kitchen.bind(registry,scene,placement);const camera=new T.PerspectiveCamera();camera.position.set(10,1.65,-410.2);camera.lookAt(kitchen.dishes[0].mesh.position);camera.updateMatrixWorld(true);
 kitchen.update(camera,'tiferet',true);assert.ok(kitchen.dishes.every(d=>!d.mesh.visible));assert.equal(kitchen.activate('harmony-dish-plate',camera,'tiferet'),false);
 open=true;kitchen.update(camera,'tiferet',true);assert.equal(kitchen.dishes[0].mesh.visible,true);assert.equal(kitchen.activate('harmony-dish-plate',camera,'tiferet',true),false);
 const mesh=kitchen.dishes[0].mesh;assert.equal(kitchen.activate('harmony-dish-plate',camera,'tiferet'),true);assert.equal(registry.held,'harmony-dish-plate');assert.equal(registry.get(registry.held).capabilities.throw,false);
 camera.position.set(10,1.65,-410);camera.lookAt(10,.95,-409);camera.updateMatrixWorld(true);kitchen.update(camera,'tiferet',true);assert.equal(kitchen.activate('dish-place',camera,'tiferet'),true);assert.equal(kitchen.held,false);assert.equal(registry.held,undefined);assert.equal(kitchen.dishes[0].mesh,mesh);assert.ok(Math.abs(mesh.position.y-.95)<1e-5);
 const saved=mesh.position.clone();kitchen.dispose();assert.equal(registry.snapshot().objects.length,0);
 const restored=createKitchenDishes(house,()=>true);restored.bind(registry,scene,placement);assert.ok(restored.dishes[0].mesh.position.distanceTo(saved)<1e-6);assert.equal(registry.snapshot().objects.length,2);restored.dispose();top.geometry.dispose();top.material.dispose();
});
test('malformed saves recover fixed dish defaults and rejected placement keeps held identity',()=>{
 values.set('tree.kitchen-dishes.v1',JSON.stringify({version:1,dishes:[{id:'harmony-dish-cup',type:'kitchen-dish',reconstruction:{version:1,kind:'cup'},stored:false,island:'invalid',position:[1,2,3],rotation:[0,0,0]}]}));
 const scene=new T.Scene(),house=new T.Group();scene.add(house);const registry=new PhysicalObjectRegistry(),placement=Object.assign(()=>undefined,{visible:()=>true}),k=createKitchenDishes(house,()=>true);k.bind(registry,scene,placement);
 assert.equal(k.dishes[1].stored,true);const camera=new T.PerspectiveCamera();camera.position.set(10,1.6,5);k.update(camera,'tiferet',true);k.activate('harmony-dish-cup',camera,'tiferet');k.activate('dish-place',camera,'tiferet');assert.equal(k.held,true);assert.equal(registry.held,'harmony-dish-cup');k.recover();assert.equal(registry.held,undefined);assert.deepEqual(k.dishes[1].mesh.position.toArray(),k.dishes[1].safe.toArray());k.dispose();
});

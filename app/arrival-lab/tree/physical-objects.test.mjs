import { OBB } from 'three/addons/math/OBB.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import * as T from 'three';
const cache=new Map();
function load(path,parent=import.meta.url){const url=new URL(path,parent);if(!/\.(ts|js)$/.test(url.pathname))url.pathname+='.ts';if(cache.has(url.href))return cache.get(url.href);const exports={};cache.set(url.href,exports);new Function('require','exports',ts.transpileModule(readFileSync(url,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(id=>id==='three'?T:id==='three/addons/math/OBB.js'?{OBB}:load(id,url),exports);return exports;}
const {PhysicalObjectRegistry,validPhysicalData}=load('./physical-objects');
const {createObjectPlacement}=load('./object-placement');
const data=()=>({version:1,id:'stable-object',type:'fixture',reconstruction:{parts:[]},appearance:{color:'#abcdef'},origin:'chokhmah:creation-studio',island:'chokhmah',environment:'creation-studio',position:[1,0,2],rotation:[0,1,0],scale:[1,1,1],capabilities:{pickup:true,rotate:true,throw:true},state:'placed',persistent:true});
test('stable identity, one held object, duplicate prevention and representation unloading',()=>{
 const r=new PhysicalObjectRegistry(),mesh=new T.Group(),scene=new T.Scene();scene.add(mesh);r.register(data(),mesh);assert.throws(()=>r.register(data(),new T.Group()));assert.throws(()=>r.attach('stable-object',new T.Group()));r.pickup('stable-object');assert.equal(r.unload('stable-object'),false);assert.equal(mesh.parent,scene);r.register({...data(),id:'other'});assert.throws(()=>r.pickup('other'));r.release('stable-object');assert.equal(r.unload('stable-object'),true);assert.equal(r.get('stable-object').id,'stable-object');r.attach('stable-object',mesh);assert.equal(r.snapshot().objects.length,2);
});
test('scene-independent transforms survive island unload and restore; invalid data never mutates registry',()=>{
 const r=new PhysicalObjectRegistry();r.register(data());r.update('stable-object',{island:'tiferet',environment:'tiferet-house',position:[1,.8,-370],rotation:[0,2,0]});r.pickup('stable-object');const saved=r.snapshot();assert.equal(saved.objects[0].state,'placed');const restored=new PhysicalObjectRegistry();restored.register(JSON.parse(JSON.stringify(saved.objects[0])));assert.deepEqual(restored.get('stable-object').position,[1,.8,-370]);assert.throws(()=>restored.update('stable-object',{position:[NaN,0,0]}));assert.equal(validPhysicalData({...data(),scale:[0,1,1]}),false);assert.equal(validPhysicalData({...data(),island:'unknown'}),false);const copy=restored.get('stable-object');copy.position[0]=999;assert.equal(restored.get('stable-object').position[0],1);
});
test('placement requires visible support and full footprint; swept throw settles on a surface',()=>{
 const scene=new T.Scene();const floor=new T.Mesh(new T.BoxGeometry(8,.2,8));floor.position.set(270,-.2,-790);scene.add(floor);const table=new T.Mesh(new T.BoxGeometry(1,.8,1));table.position.set(270,.3,-790);scene.add(table);scene.updateMatrixWorld(true);const place=createObjectPlacement([floor,table]);const camera=new T.PerspectiveCamera();camera.position.set(270,1.65,-788.5);camera.lookAt(270,.7,-790);camera.updateMatrixWorld(true);const hit=place(camera,.1,.15,'chokhmah');assert.ok(hit);assert.ok(Math.abs(hit.position.y-.7)<1e-6);assert.equal(place.visible(camera.position,new T.Vector3(270,.2,-791),.1),false);
 const p=new T.Vector3(270,1.5,-790),v=new T.Vector3(0,0,0);let state;for(let i=0;i<100&&state!=='settled';i++)state=place.step(p,v,.1,.15,'chokhmah',.016);assert.equal(state,'settled');assert.ok(Math.abs(p.y-.7)<1e-6);assert.equal(place.step(new T.Vector3(1000,1,0),v,.1,.15,'chokhmah',.016),'recover');
});
test('rotated lightstream approach bounds do not block empty exterior ground',()=>{
 const floor=new T.Mesh(new T.BoxGeometry(40,.2,40));floor.position.set(270,-.2,-790);const path=new T.Mesh(new T.BoxGeometry(.5,.12,20));path.position.set(270,.08,-790);path.rotation.y=Math.PI/4;floor.updateMatrixWorld(true);path.updateMatrixWorld(true);const camera=new T.PerspectiveCamera();camera.position.set(276,1.65,-794.5);camera.lookAt(276,-.1,-796);camera.updateMatrixWorld(true);const hit=createObjectPlacement([floor,path])(camera,.1,.15,'chokhmah');assert.ok(hit);assert.ok(Math.abs(hit.position.y+.1)<1e-6);
});
test('placement refreshes only registered moving door bounds after a hinge changes',()=>{
 const scene=new T.Scene(),hinge=new T.Group();scene.add(hinge);const leaf=new T.Mesh(new T.BoxGeometry(2,2.8,.08));leaf.position.set(1,1.4,0);hinge.add(leaf);scene.updateMatrixWorld(true);
 const placement=createObjectPlacement([],{nearby:()=>true,dynamicMeshes:[leaf]});const from=new T.Vector3(1,1.4,2),to=new T.Vector3(1,1.4,-2);
 assert.equal(placement.visible(from,to,.05),false);hinge.rotation.y=-Math.PI/2;assert.equal(placement.visible(from,to,.05),true);hinge.rotation.y=0;assert.equal(placement.visible(from,to,.05),false);leaf.geometry.dispose();
});

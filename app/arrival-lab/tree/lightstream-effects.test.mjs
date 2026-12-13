import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import * as T from 'three';
const cache=new Map();
function load(path,parent=import.meta.url){const url=new URL(path,parent);if(!url.pathname.endsWith('.ts'))url.pathname+='.ts';if(cache.has(url.href))return cache.get(url.href);const exports={};cache.set(url.href,exports);new Function('require','exports',ts.transpileModule(readFileSync(url,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(id=>id==='three'?T:load(id,url),exports);return exports;}
const {routes,travelProgress}=load('./topology'),{createLightstream,lightstreamSection}=load('./lightstream'),{journeyState}=load('./lightstream-effects');
test('all 22 presets follow registry metadata, retain endpoint identities and isolate GPU curve data',()=>{
 const streams=createLightstream(new T.Group());const expected={Alef:'air',Mem:'water',Shin:'fire'};
 for(const n of streams.networks){assert.equal(n.config.family,n.route.letter.category==='mother'?expected[n.route.letter.name]:n.route.letter.category==='double'?'duality':'geometry');assert.notEqual(n.uniforms,streams.networks.find(p=>p!==n).uniforms);assert.notEqual(n.uniforms.uCurve.value,streams.networks.find(p=>p!==n).uniforms.uCurve.value);const c=n.uniforms.uC0.value.clone();streams.update(1,n.route.to,n.route.end,n.route.id,false,.4);assert.ok(n.uniforms.uC0.value.equals(c));assert.ok(Math.abs(n.uniforms.uCamU.value-(1-travelProgress(.4,n.route.flight.ramp)))<1e-10);}
 assert.equal(journeyState(.25,true).u,1-journeyState(.25,false).u);assert.equal(journeyState(0,false).energy,0);assert.ok(journeyState(1,true).energy<1e-12);streams.dispose();
});
test('numeric tuning retains programs and geometry; family changes dispose old materials; teardown owns textures',()=>{
 const stream=createLightstream(new T.Group()),n=stream.networks[0],geometry=n.ribbon.geometry,material=n.ribbon.material;
 n.apply({intensity:.5,complexity:.9,particles:1,colors:['#abcdef','#fedcba']});assert.equal(n.ribbon.material,material);assert.equal(n.ribbon.geometry,geometry);assert.equal(n.config.intensity,.5);assert.throws(()=>n.apply({speed:NaN}));assert.throws(()=>n.apply({colors:['bad','#abcdef']}));
 let disposed=0;material.addEventListener('dispose',()=>disposed++);n.apply({family:'air'});assert.equal(disposed,1);for(let i=0;i<100;i++)stream.update(i*.05,n.route.from,n.route.start,n.route.id,false,.5,'low');assert.ok(n.particles.geometry.drawRange.count<=192);stream.update(6,n.route.from,n.route.start,n.route.id,true,.5,'high');assert.equal(n.particles.visible,false);
 let textures=0;stream.networks.forEach(n=>n.uniforms.uCurve.value.addEventListener('dispose',()=>textures++));stream.dispose();assert.equal(textures,22);
});
test('transport frames remain finite and continuous through straight and synthetic vertical curves',()=>{
 const curve=new T.LineCurve3(new T.Vector3(),new T.Vector3(0,100,0));for(const route of [routes.find(r=>r.id==='keter-tiferet'),{...routes[0],curve},{...routes[0],curve:new T.LineCurve3(new T.Vector3(),new T.Vector3())}]){let previous;for(let i=0;i<=128;i++){const f=lightstreamSection(route,i/128);assert.ok(f.normal.toArray().every(Number.isFinite));assert.ok(Math.abs(f.normal.dot(f.tangent))<1e-8);assert.ok(Math.abs(f.binormal.length()-1)<1e-8);if(previous)assert.ok(f.normal.dot(previous)>0);previous=f.normal;}}
});

test('continuous cylindrical shells survive every quality and reduced motion and dispose exactly once',()=>{
 const stream=createLightstream(new T.Group());
 for(const n of stream.networks){
  assert.equal(n.shell.geometry.parameters.radius,3.25);assert.equal(n.shell.material.blending,T.NormalBlending);assert.equal(n.shell.material.depthWrite,false);
  for(const quality of ['low','medium','high']){n.update(.05,1,new T.Vector3(2000,500,2000),false,0,false,true,quality);assert.ok(n.shell.visible);assert.ok(n.shell.geometry.index.count>0);}
  const resources=[n.shell.geometry,n.shell.material,n.ribbon.geometry,n.ribbon.material,n.particles.geometry,n.particles.material,n.uniforms.uCurve.value];
  let disposed=0;resources.forEach(r=>r.addEventListener('dispose',()=>disposed++));n.dispose();assert.equal(disposed,resources.length);assert.equal(n.group.parent,null);
 }
});

test('crossing isolation follows the active route in either direction and clears on arrival and teardown',()=>{
 const root=new T.Group(),stream=createLightstream(root);
 const active=stream.networks.find(n=>n.route.id==='chesed-gevurah');
 const crossing=stream.networks.find(n=>n.route.id==='chokhmah-tiferet');
 const {route}=active;
 const enabled=()=>stream.networks.filter(n=>n.uniforms.uIsolationLength.value>0);
 assert.equal(enabled().length,0);
 for(const [from,reverse,quality,reduced] of [
  [route.from,false,'low',false],[route.to,true,'medium',true],[route.from,false,'high',false],
 ]){
  stream.update(1,from,route.curve.getPointAt(.31),route.id,reduced,reverse ? .7 : .3,quality);
  assert.equal(enabled().length,21);
  assert.equal(active.uniforms.uIsolationLength.value,0);
  assert.ok(crossing.shell.visible);
  for(const material of [crossing.shell.material,crossing.ribbon.material,crossing.particles.material]){
   const u=material.uniforms;
   assert.ok(u.uIsolationStart.value.equals(route.start));
   assert.ok(u.uIsolationAxis.value.equals(route.curve.getTangentAt(0)));
   assert.equal(u.uIsolationLength.value,route.length);
   assert.equal(u.uIsolationRadiusSquared.value,active.shell.geometry.parameters.radius**2);
  }
  stream.update(2,reverse?route.from:route.to,reverse?route.start:route.end);
  assert.equal(enabled().length,0);
 }
 stream.update(3,route.from,route.start,route.id);
 stream.dispose();
 assert.equal(enabled().length,0);
 assert.equal(root.children.length,0);
});

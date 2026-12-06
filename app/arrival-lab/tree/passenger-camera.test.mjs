import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import * as T from 'three';
const cache=new Map();function load(path,parent=import.meta.url){const url=new URL(path,parent);if(!url.pathname.endsWith('.ts'))url.pathname+='.ts';if(cache.has(url.href))return cache.get(url.href);const exports={};cache.set(url.href,exports);new Function('require','exports',ts.transpileModule(readFileSync(url,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(id=>id==='three'?T:load(id,url),exports);return exports;}
const {createPassenger,flightFrame}=load('./passenger'),{routes,travelProgress,flightProfile,travelVelocity,islandById}=load('./topology');
const view=c=>c.getWorldDirection(new T.Vector3());
const advance=(p,c,to,dt=1/60)=>{let arrival;for(let frame=0;frame<10000&&p.active&&p.progress<to;frame++)arrival=p.update(dt,c,false);return arrival;};
test('all 44 directions look along the straight route during acceleration, cruise and approach',()=>{
 for(const route of routes)for(const reverse of [false,true]){const p=createPassenger(),camera=new T.PerspectiveCamera();camera.position.copy(reverse?route.end:route.start);assert.ok(p.start(route,reverse?route.to:route.from,camera));for(const fraction of [.2,.5,.75]){advance(p,camera,fraction);const v=reverse?1-travelProgress(p.progress,route.flight.ramp):travelProgress(p.progress,route.flight.ramp),direction=route.curve.getTangentAt(v).multiplyScalar(reverse?-1:1);assert.ok(view(camera).dot(direction)>.985,`${route.id} reverse=${reverse} fraction=${fraction}`);assert.ok(Math.abs(view(camera).y)<1e-8);}advance(p,camera,1);const into=new T.Vector3(...islandById(reverse?route.from:route.to).position).sub(camera.position).setY(0).normalize();assert.ok(view(camera).dot(into)>.999999,'standing view faces into destination');}
});
test('departure has no snap; landing is continuous, upright and releases walking ownership',()=>{
 for(const reverse of [false,true]){const route=routes.find(r=>r.id==='keter-tiferet'),p=createPassenger(),camera=new T.PerspectiveCamera();camera.position.copy(reverse?route.end:route.start);camera.rotation.set(.3,2.4,0,'YXZ');const origin=camera.quaternion.clone();p.start(route,reverse?route.to:route.from,camera);p.update(0,camera,false);assert.ok(camera.quaternion.angleTo(origin)<1e-7);let previous=origin.clone(),arrived,maxTurn=0;for(let i=0;i<10000&&!arrived;i++){arrived=p.update(1/60,camera,false);maxTurn=Math.max(maxTurn,previous.angleTo(camera.quaternion));previous.copy(camera.quaternion);assert.ok(camera.quaternion.toArray().every(Number.isFinite));}assert.equal(arrived,reverse?route.from:route.to);assert.equal(p.owner,'walk');assert.ok(maxTurn<.12,`maximum per-frame transition ${maxTurn}`);assert.ok(Math.abs(view(camera).y)<1e-8);const up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);assert.ok(up.distanceTo(new T.Vector3(0,1,0))<1e-8);assert.equal(p.update(.05,camera,false),undefined);}
});
test('relative free look can turn behind, return forward and pitch independently of the steep base',()=>{
 const route=routes.find(r=>r.id==='keter-tiferet'),p=createPassenger(),camera=new T.PerspectiveCamera();camera.position.copy(route.start);p.start(route,route.from,camera);advance(p,camera,.25);p.look(-Math.PI/.002,0);advance(p,camera,.32);let direction=route.curve.getTangentAt(travelProgress(p.progress,route.flight.ramp));assert.ok(view(camera).dot(direction)<-.97);p.look(Math.PI/.002,0);advance(p,camera,.4);direction=route.curve.getTangentAt(travelProgress(p.progress,route.flight.ramp));assert.ok(view(camera).dot(direction)>.98);p.look(0,-400);advance(p,camera,.45);direction=route.curve.getTangentAt(travelProgress(p.progress,route.flight.ramp));assert.ok(view(camera).angleTo(direction)>.7);p.look(0,800);advance(p,camera,.52);direction=route.curve.getTangentAt(travelProgress(p.progress,route.flight.ramp));assert.ok(view(camera).angleTo(direction)>.7);advance(p,camera,1);assert.ok(Math.abs(view(camera).y)<1e-8);
});
test('vertical and nearly vertical frames remain finite without jitter, roll or pole flips',()=>{
 let heading=1.2,last;for(let i=0;i<200;i++){const f=flightFrame(new T.Vector3(Math.sin(i)*1e-6,1,Math.cos(i)*1e-6),heading);assert.equal(f.heading,heading);assert.ok(f.rotation.toArray().every(Number.isFinite));if(last)assert.ok(last.angleTo(f.rotation)<1e-5);last=f.rotation;heading=f.heading;}
 for(const value of [new T.Vector3(),new T.Vector3(NaN,1,0)])assert.ok(flightFrame(value,heading).rotation.toArray().every(Number.isFinite));
 const curve=new T.CubicBezierCurve3(new T.Vector3(0,1.65,0),new T.Vector3(0,40,0),new T.Vector3(0,80,0),new T.Vector3(0,101.65,0));const route={...routes[0],curve,start:curve.getPoint(0),end:curve.getPoint(1),duration:8};for(const reverse of [false,true]){const p=createPassenger(),camera=new T.PerspectiveCamera();camera.position.copy(reverse?route.end:route.start);p.start(route,reverse?route.to:route.from,camera);advance(p,camera,.4);assert.ok(view(camera).y*(reverse?-1:1)>.999);advance(p,camera,1);assert.ok(Math.abs(view(camera).y)<1e-8);}
});
test('reduced motion, invalid deltas and frame partitioning retain finite smooth orientation',()=>{
 const route=routes.find(r=>r.id==='chokhmah-tiferet');for(const dt of [1/120,1/30,.1]){const camera=new T.PerspectiveCamera(),p=createPassenger();camera.position.copy(route.start);p.start(route,route.from,camera);for(const invalid of [-1,NaN,Infinity]){p.update(invalid,camera,false);assert.equal(p.progress,0);}let arrived;for(let i=0;i<10000&&!arrived;i++)arrived=p.update(dt,camera,true);assert.equal(arrived,route.to);assert.ok(Math.abs(view(camera).y)<1e-8);assert.equal(p.active,false);}
});
test('flight input uses pointer-lock deltas and the same relative look for mouse and touch',()=>{
 const vue=readFileSync(new URL('./TreePreview.client.vue',import.meta.url),'utf8');assert.match(vue,/document.pointerLockElement===canvas\)\{passenger.look\(e.movementX,e.movementY\)/);assert.match(vue,/passenger.look\(e.clientX-lastX,e.clientY-lastY\)/);
});

test('distance-aware profiles integrate continuous acceleration, cruise and deceleration',()=>{
 let previousDuration=0;
 for(const distance of [50,170,300,450,650,1000]){
  const f=flightProfile(distance),r=f.ramp;
  assert.ok(f.duration>previousDuration);previousDuration=f.duration;
  assert.ok(Math.abs(distance/(f.duration-f.acceleration)-f.speed)<1e-8);
  assert.equal(travelProgress(0,r),0);assert.equal(travelProgress(1,r),1);
  assert.equal(travelVelocity(0,r),0);assert.equal(travelVelocity(1,r),0);
  for(const join of [r,1-r]){assert.ok(Math.abs(travelVelocity(join-1e-7,r)-travelVelocity(join+1e-7,r))<1e-6);assert.ok(Math.abs(travelProgress(join-1e-7,r)-travelProgress(join+1e-7,r))<1e-6);}
  let last=0;for(let i=1;i<=1000;i++){const t=i/1000,s=travelProgress(t,r);assert.ok(s>=last);last=s;assert.ok(Math.abs(s+travelProgress(1-t,r)-1)<1e-10);}
 }
});
test('equal normal elapsed times give equal positions across frame partitions and tuning is bounded',()=>{
 const route=routes[0],positions=[];
 for(const dt of [1/120,1/60,1/30,.1]){const p=createPassenger(),c=new T.PerspectiveCamera();c.position.copy(route.start);p.start(route,route.from,c);for(let n=0;n<3/dt;n++)p.update(dt,c,false);positions.push(c.position.clone());}
 for(const p of positions)assert.ok(p.distanceTo(positions[0])<1e-8);
 const p=createPassenger(),c=new T.PerspectiveCamera();assert.throws(()=>p.configure({maxSpeed:NaN}));p.configure({maxSpeed:55});assert.equal(p.config.maxSpeed,55);c.position.copy(route.start);p.start(route,route.from,c);assert.throws(()=>p.configure({maxSpeed:60}));p.cancel();p.configure({maxSpeed:64});
});

test('intentional steering stays in the tube and boost releases before upright arrival',()=>{
 const route=routes.find(r=>r.id==='keter-tiferet'),p=createPassenger(),camera=new T.PerspectiveCamera();
 camera.position.copy(route.start);assert.ok(p.start(route,route.from,camera));
 let peakSpeed=1,peakOffset=0,arrived;
 for(let i=0;i<2000&&!arrived;i++){
  p.steer(1,1,true);
  arrived=p.update(1/60,camera,false);
  const center=route.curve.getPointAt(travelProgress(arrived?1:p.progress,route.flight.ramp));
  const offset=camera.position.distanceTo(center);
  peakOffset=Math.max(peakOffset,offset);peakSpeed=Math.max(peakSpeed,p.speed);
  assert.ok(offset<=1.151);
 }
 assert.ok(peakSpeed>1.3&&peakOffset>.8);
 assert.equal(arrived,route.to);assert.ok(p.speed<1.03);
 assert.ok(camera.position.distanceTo(route.end)<1e-8);
 assert.ok(new T.Vector3(0,1,0).applyQuaternion(camera.quaternion).distanceTo(new T.Vector3(0,1,0))<1e-8);
});

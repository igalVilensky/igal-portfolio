import * as T from 'three';
export {groups,lighting,preset,restore,storageKey,patterns,presets,palettes} from './garland';
import {groups,lighting,restore,storageKey,createGarland} from './garland';
export type {Preset} from './garland';
export const activityRooms={lights:'adriel',basketball:'play'} as const;
export const hoop=new T.Vector3(-5.05,2.55,8),radius=.12,rimRadius=.36;
export const ballSpawn=new T.Vector3(-8,.82,8);
export type BallPhase='idle'|'holding'|'charging'|'inFlight'|'resting'|'scored'|'resetting';
export function throwSpeed(charge:number){return 4.5+T.MathUtils.clamp(charge,0,1)*4.5;}
/** A small aiming cone chooses a real descending ballistic arc; inaccurate throws remain free. */
export function shotVelocity(position:T.Vector3,direction:T.Vector3,charge:number){
 const raw=direction.clone().normalize().multiplyScalar(throwSpeed(charge));
 const delta=hoop.clone().sub(position),distance=Math.hypot(delta.x,delta.z);
 if(distance<1.3||distance>6.5||position.y<.8||position.y>2.2)return raw;
 const apex=3.35+T.MathUtils.clamp(charge,0,1)*.12;
 const vy=Math.sqrt(2*9.81*(apex-position.y));
 const time=vy/9.81+Math.sqrt(2*(apex-hoop.y)/9.81);
 const aimed=new T.Vector3(delta.x/time,vy,delta.z/time);
 const horizontal=new T.Vector3(direction.x,0,direction.z);
 if(horizontal.lengthSq()<.01)return raw;
 const yaw=horizontal.normalize().angleTo(new T.Vector3(delta.x,0,delta.z).normalize());
 const pitch=Math.atan2(direction.y,Math.hypot(direction.x,direction.z));
 const ideal=Math.atan2(vy,distance/time);
 // No attraction after launch and no assistance through walls or at very low/high aim.
 return yaw<.13&&Math.abs(pitch-ideal)<.32?aimed:raw;
}
export function downward(a:T.Vector3,b:T.Vector3){if(a.y<=hoop.y||b.y>hoop.y)return false;const t=(a.y-hoop.y)/(a.y-b.y);return Math.hypot(T.MathUtils.lerp(a.x,b.x,t)-hoop.x,T.MathUtils.lerp(a.z,b.z,t)-hoop.z)<rimRadius-radius-.015;}
export function inActivityRoom(p:T.Vector3,room:'adriel'|'play'){return p.x>(room==='play'?-18:4)&&p.x<(room==='play'?-4:18)&&p.z>3&&p.z<14&&p.y>(room==='play'?0:4.2)&&p.y<(room==='play'?3.96:8.16);}
/** Local-space controller. Only the owner calls tick; no DOM, renderer or clock dependency. */
export function createBasketball(obstacles:readonly {bounds:T.Box3}[]){
 const position=ballSpawn.clone(),velocity=new T.Vector3();
 let phase:BallPhase='idle',charge=0,score=0,shots=0,round=false,scored=false,acc=0,age=0,quiet=0,feedback=0;
 const boxes=obstacles.map(o=>o.bounds).filter(b=>b.max.x>=-18&&b.min.x<=-4&&b.max.z>=3&&b.min.z<=14&&b.min.y<3.96&&b.max.y>.05);
 boxes.push(new T.Box3(new T.Vector3(-8.25,.58,7.75),new T.Vector3(-7.75,.70,8.25)));
 boxes.push(new T.Box3(new T.Vector3(-4.41,2.35,7.15),new T.Vector3(-4.29,3.55,8.85)));
 const held=()=>phase==='holding'||phase==='charging';
 const moving=()=>phase==='inFlight'||phase==='scored';
 const done=()=>round&&shots>=5&&!moving()&&!held();
 function reset(){phase='resetting';position.copy(ballSpawn);velocity.set(0,0,0);charge=acc=age=quiet=0;scored=false;feedback=0;}
 function accessible(eye:T.Vector3){if(!inActivityRoom(eye,'play')||eye.distanceTo(position)>2.4||moving()||held()||done())return false;const delta=position.clone().sub(eye),distance=delta.length(),ray=new T.Ray(eye,delta.normalize()),hit=new T.Vector3();return !boxes.some(b=>ray.intersectBox(b,hit)&&eye.distanceTo(hit)<distance-radius-.03);}
 function pickup(eye:T.Vector3){if(!accessible(eye))return false;phase='holding';velocity.set(0,0,0);charge=0;return true;}
 function holdAt(p:T.Vector3){if(held())position.copy(p);}
 function startCharge(){if(phase==='holding')phase='charging';}
 function cancelCharge(){if(phase==='charging')phase='holding';charge=0;}
 function release(direction:T.Vector3){if(!held()||!Number.isFinite(direction.lengthSq())||direction.lengthSq()<.001)return false;velocity.copy(shotVelocity(position,direction,charge));phase='inFlight';shots++;scored=false;charge=0;age=quiet=acc=0;return true;}
 function reflect(n:T.Vector3,bounce=.62){const v=velocity.dot(n);if(v<0)velocity.addScaledVector(n,-(1+bounce)*v);}
 function collideBox(b:T.Box3){const near=position.clone().clamp(b.min,b.max),n=position.clone().sub(near);let d=n.length();if(d>=radius)return;
  if(d<1e-8){ // Resolve embedded starts through the nearest face as well as ordinary surface contacts.
   const faces=[position.x-b.min.x,b.max.x-position.x,position.y-b.min.y,b.max.y-position.y,position.z-b.min.z,b.max.z-position.z];let index=0;faces.forEach((v,i)=>{if(v<faces[index]!)index=i;});n.set(0,0,0);n.setComponent(Math.floor(index/2),index%2?1:-1);position.addScaledVector(n,faces[index]!+radius+.001);
  }else{n.divideScalar(d);position.addScaledVector(n,radius-d+.0001);}reflect(n);
 }
 function valid(){return position.toArray().every(Number.isFinite)&&velocity.toArray().every(Number.isFinite)&&velocity.lengthSq()<900&&position.x>=-17.9&&position.x<=-4.1&&position.z>=3.12&&position.z<=13.88&&position.y>=-.2&&position.y<4.1;}
 function step(dt:number){if(!valid()){reset();return;}const previous=position.clone();age+=dt;velocity.y-=9.81*dt;position.addScaledVector(velocity,dt);for(const b of boxes)collideBox(b);
  const dx=position.x-hoop.x,dz=position.z-hoop.z,rad=Math.hypot(dx,dz);if(rad>1e-8){const contact=new T.Vector3(hoop.x+dx/rad*rimRadius,hoop.y,hoop.z+dz/rad*rimRadius),n=position.clone().sub(contact),d=n.length();if(d<radius+.025&&d>1e-8){n.divideScalar(d);position.copy(contact).addScaledVector(n,radius+.025);reflect(n,.68);}}
  if(!scored&&downward(previous,position)){scored=true;score++;phase='scored';feedback=1.6;}
  if(position.y<radius){position.y=radius;velocity.y=Math.abs(velocity.y)<.65?0:Math.abs(velocity.y)*.55;const drag=Math.exp(-2.8*dt);velocity.x*=drag;velocity.z*=drag;}
  if(position.y>3.8){position.y=3.8;velocity.y=-Math.abs(velocity.y)*.6;}
  if(!valid()){reset();return;}
  quiet=velocity.lengthSq()<.06?quiet+dt:0;
  if(quiet>.3){velocity.set(0,0,0);phase='resting';}
  // Also recover shots trapped on/inside furniture. R remains available throughout the room.
  if(age>12)reset();
 }
 function tick(dt:number,enabled:boolean){if(!enabled){if(held()||moving())reset();return;}if(phase==='resetting')phase='idle';feedback=Math.max(0,feedback-Math.max(0,dt));if(phase==='charging')charge=Math.min(1,charge+Math.max(0,dt)/1.2);if(!moving())return;acc+=T.MathUtils.clamp(dt,0,.05);while(acc>=1/240&&moving()){step(1/240);acc-=1/240;}}
 return {position,velocity,pickup,accessible,holdAt,startCharge,cancelCharge,release,reset,tick,get phase(){return phase;},get held(){return held();},get charging(){return phase==='charging';},get charge(){return charge;},get score(){return score;},get shots(){return shots;},get round(){return round;},get done(){return done();},get success(){return feedback>0;},startRound(){reset();score=shots=0;round=true;},free(){reset();score=shots=0;round=false;}};
}
/** Gesture-initiated aiming ownership; pointer denial and asynchronous cancellation are explicit. */
export function createBasketballAim(deps:{pickup:()=>boolean;reset:()=>void;focus:()=>void;stop:()=>void;isLocked:()=>boolean;lock:()=>Promise<boolean>;touch?:()=>boolean;unlock:()=>void;changed:(active:boolean,fallback:boolean)=>void}){
 let active=false,owned=false,hadLock=false,generation=0;
 function exit(reset=true){generation++;active=false;hadLock=false;deps.changed(false,false);if(reset||!deps.touch?.())deps.stop();if(reset)deps.reset();const release=owned;owned=false;if(release)deps.unlock();}
 async function enter(){if(active||!deps.pickup())return false;deps.focus();active=true;const attempt=++generation,prior=deps.isLocked();hadLock=prior;deps.changed(true,!prior);let locked=prior;try{if(!prior&&!deps.touch?.())locked=await deps.lock();}catch{locked=false;}
  if(attempt!==generation){if(locked&&!prior&&!active)deps.unlock();return false;}
  owned=locked&&!prior;hadLock=locked;deps.changed(true,!locked);return true;
 }
 return {enter,exit,lockChanged(locked:boolean){if(active&&hadLock&&!locked)exit();},get active(){return active;}};
}
export function createActivities(parent:T.Group,obstacles:{bounds:T.Box3}[]){
 const root=new T.Group();root.name='Adriel garland wonderland · Nataniel and Adriel basketball';parent.add(root);
 const resources:{dispose:()=>void}[]=[];const own=<V extends {dispose:()=>void}>(v:V)=>{resources.push(v);return v;};
 const mat=(c:string)=>own(new T.MeshStandardMaterial({color:c,roughness:.65}));const wood=mat('#9a704f'),wire=mat('#665c53'),orange=mat('#c9692d'),white=mat('#eee5d8');
 const sphere=own(new T.SphereGeometry(1,16,12)),unit=own(new T.BoxGeometry(1,1,1));
 function mesh(g:T.BufferGeometry,m:T.Material,p:T.Vector3){const o=new T.Mesh(g,m);o.position.copy(p);o.userData.noCollision=true;root.add(o);return o;}
 function box(w:number,h:number,d:number,x:number,y:number,z:number,m=wood){const o=mesh(unit,m,new T.Vector3(x,y,z));o.scale.set(w,h,d);return o;}
 function cable(points:T.Vector3[],m=wire,r=.009){return mesh(own(new T.TubeGeometry(new T.CatmullRomCurve3(points),32,r,5,false)),m,new T.Vector3());}
 let state=lighting();try{if(typeof localStorage!=='undefined')state=restore(localStorage.getItem(storageKey));}catch{}
 const garland=createGarland(root,state,own);
 const board=box(.12,1.2,1.7,-4.35,2.95,8,white);box(.04,.55,.8,-4.43,2.8,8,orange);
 // Small seven-segment scoreboard mounted above the hoop; meshes are reused.
 const segments:number[][]=[[0,1,2,4,5,6],[1,4],[0,1,3,5,6],[0,1,3,4,6],[1,2,3,4],[0,2,3,4,6],[0,2,3,4,5,6],[0,1,4],[0,1,2,3,4,5,6],[0,1,2,3,4,6]];
 box(.08,.42,.65,-4.42,3.73,8,wire);
 const digits=[-.17,.17].map(offset=>[[0,.14],[.10,.07],[-.10,.07],[0,0],[.10,-.07],[-.10,-.07],[0,-.14]].map(([z,y],i)=>box(.025,i%3===0?.025:.10,i%3===0?.15:.025,-4.48,3.73+y!,8+offset+z!,white)));
 const ring=mesh(own(new T.TorusGeometry(rimRadius,.025,8,48)),orange,hoop);ring.rotation.x=Math.PI/2;
 for(let i=0;i<12;i++){const a=i*Math.PI/6,b=a+.45;cable([new T.Vector3(hoop.x+Math.cos(a)*.35,hoop.y,8+Math.sin(a)*.35),new T.Vector3(hoop.x+Math.cos(b)*.23,2.02,8+Math.sin(b)*.23)],white,.008);}
 const zone=mesh(own(new T.RingGeometry(.65,.69,48)),wood,new T.Vector3(-8,.035,8));zone.rotation.x=-Math.PI/2;
 box(.5,.12,.5,-8,.64,8,wood);box(.09,.58,.09,-8,.29,8,wood);
 const ball=mesh(sphere,orange,ballSpawn);ball.scale.setScalar(radius);
 for(const axis of ['x','y','z'] as const){const seam=new T.Mesh(own(new T.TorusGeometry(1.003,.025,4,32)),wire);seam.rotation[axis]=Math.PI/2;ball.add(seam);}

 const preview=new T.InstancedMesh(own(new T.SphereGeometry(.025,6,4)),white,24);preview.name='Basketball trajectory';preview.userData.noCollision=true;root.add(preview);const previewMatrix=new T.Matrix4(),previewPoint=new T.Vector3();
 const game=createBasketball(obstacles);let disposed=false,wasPlay=false;
 const eye=new T.Vector3();
 function update(dt:number,camera:T.Camera,reduced:boolean,enabled:boolean){if(disposed)return;camera.updateMatrixWorld();parent.updateWorldMatrix(true,false);const p=parent.worldToLocal(camera.getWorldPosition(eye)),inPlay=enabled&&inActivityRoom(p,'play'),inRoom=enabled&&inActivityRoom(p,'adriel');
  if(wasPlay&&!inPlay)game.reset();wasPlay=inPlay;
  if(game.held&&inPlay){const hold=new T.Vector3(.28,-.24,-.65).applyMatrix4(camera.matrixWorld);game.holdAt(parent.worldToLocal(hold));}
  game.tick(dt,inPlay);ball.position.copy(game.position);
  preview.visible=game.held&&inPlay;
  if(preview.visible){const direction=camera.getWorldDirection(new T.Vector3()).transformDirection(parent.matrixWorld.clone().invert()),v=shotVelocity(game.position,direction,game.charge);for(let i=0;i<24;i++){const t=(i+1)*.045;previewPoint.copy(game.position).addScaledVector(v,t);previewPoint.y-=4.905*t*t;previewMatrix.makeTranslation(previewPoint.x,previewPoint.y,previewPoint.z);preview.setMatrixAt(i,previewMatrix);}preview.instanceMatrix.needsUpdate=true;}
  garland.update(dt,inRoom,reduced);
  const display=String(Math.min(game.score,99)).padStart(2,'0');digits.forEach((digit,i)=>digit.forEach((segment,j)=>segment.visible=segments[Number(display[i])]!.includes(j)));
  orange.emissive.set(game.success&&!reduced?'#59401c':'#000000');
  return {inPlay,inRoom,phase:game.phase,held:game.held,charge:game.charge,score:game.score,shots:game.shots,round:game.round,done:game.done,near:inPlay&&game.accessible(p),success:game.success,show:garland.show,directorNear:inRoom&&Math.hypot(p.x-8.6,p.z-3.75)<2.8};
 }
 function save(){try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{}}
 return {state,update,startShow:garland.startShow,stopShow:garland.stopShow,toggleMobile(){state.mobilePaused=!state.mobilePaused;save();},reset:()=>game.reset(),pickup:()=>game.pickup(eye),release:game.release,startCharge:game.startCharge,cancelCharge:game.cancelCharge,get phase(){return game.phase;},get ballPosition(){return game.position.clone();},get velocity(){return game.velocity.clone();},get held(){return game.held;},get charging(){return game.charging;},save,startRound:game.startRound,free:game.free,dispose(){if(disposed)return;disposed=true;game.reset();root.removeFromParent();preview.dispose();resources.forEach(r=>r.dispose());}};
}

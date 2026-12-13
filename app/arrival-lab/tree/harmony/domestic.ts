import * as T from 'three';
import {createFridgeModel} from './fridge-model.js';
import {companionCopy} from './companion-copy';
import {playerRadius} from './plan';
import type {Locale} from '../topology';
/** House-owned props and atomic portions. No timers, DOM listeners, or separate inventory. */
export function createDomestic(parent:T.Group){
 if(parent.children.some(o=>o.name==='Harmony · Christmas and Mango belongings'))throw new Error('Domestic props already initialized');
 const root=new T.Group();root.name='Harmony · Christmas and Mango belongings';parent.add(root);
 const resources=new Set<{dispose:()=>void}>();const own=<V extends {dispose:()=>void}>(v:V)=>{resources.add(v);return v;};
 const mat=(color:string)=>own(new T.MeshStandardMaterial({color,roughness:.7}));
 const green=mat('#264e38'),tips=mat('#39684a'),wood=mat('#795b42'),gold=mat('#d7af5c'),red=mat('#9e4342'),cream=mat('#f1e8d8'),blue=mat('#738a9b');
 const sphere=own(new T.SphereGeometry(1,10,7)),box=own(new T.BoxGeometry(1,1,1));
 function mesh(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,sx=1,sy=1,sz=1,p:T.Object3D=root){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.userData.noCollision=true;p.add(o);return o;}
 const tree=new T.Group();tree.name='Family Christmas tree';tree.position.set(16.6,0,8.6);root.add(tree);
 const stand=mesh(box,wood,0,.14,0,1.8,.28,1.8,tree);
 mesh(own(new T.CylinderGeometry(.065,.11,2.4,8)),wood,0,1.3,0,1,1,1,tree);
 // Dense overlapping tapered sprigs, built in two instanced batches, rather than cone foliage.
 const sprig=own(new T.SphereGeometry(1,7,5)),matrix=new T.Matrix4(),rotation=new T.Quaternion(),scale=new T.Vector3(),point=new T.Vector3();
 const branches=[green,tips].map(m=>{const batch=new T.InstancedMesh(sprig,m,180);batch.userData.noCollision=true;tree.add(batch);own(batch);return batch;});
 for(let i=0;i<360;i++){const layer=Math.floor(i/30),a=i*2.39996,y=.42+layer*.19,r=.82*(1-layer/13),length=.26+r*.38;point.set(Math.cos(a)*r*.68,y,Math.sin(a)*r*.68);rotation.setFromEuler(new T.Euler(.12*Math.sin(a),-a,Math.sin(a)*.12));scale.set(length,.085,.18);matrix.compose(point,rotation,scale);branches[i%2]!.setMatrixAt(Math.floor(i/2),matrix);}
 const lamp=own(new T.MeshStandardMaterial({color:'#ffdf9a',emissive:'#ffbc58',emissiveIntensity:1.6,roughness:.4}));
 const bulbs=new T.InstancedMesh(sphere,lamp,90);bulbs.userData.noCollision=true;tree.add(bulbs);own(bulbs);
 for(let i=0;i<90;i++){const y=.5+i/90*2.2,a=i*.62,r=.9*(1-(y-.3)/2.8);matrix.makeScale(.027,.027,.027);matrix.setPosition(Math.cos(a)*r,y,Math.sin(a)*r);bulbs.setMatrixAt(i,matrix);}
 for(let i=0;i<30;i++){const y=.6+(i%9)*.22,a=i*2.4,r=.84*(1-(y-.3)/2.8);mesh(sphere,i%3===0?gold:i%3===1?red:blue,Math.cos(a)*r,y,Math.sin(a)*r,.045+(i%3)*.016,.065+(i%3)*.015,.045+(i%3)*.016,tree);}
 const star=new T.Shape();for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2,r=i%2?.09:.21; i?star.lineTo(Math.cos(a)*r,Math.sin(a)*r):star.moveTo(Math.cos(a)*r,Math.sin(a)*r);}star.closePath();mesh(own(new T.ExtrudeGeometry(star,{depth:.045,bevelEnabled:false})),gold,0,2.87,0,1,1,1,tree);
 for(let i=0;i<4;i++){const x=-.6+i*.38,z=i%2?.55:-.5,h=.22+(i%3)*.1;mesh(box,i%2?red:blue,x,.28+h/2,z,.33,h,.3,tree);mesh(box,gold,x,.285+h,z,.06,.015,.31,tree);mesh(box,gold,x,.29+h/2,z,.34,h+.02,.045,tree);}
 // One house-owned mechanism; occupancy is evaluated independently of NPC intent.
 const litter=new T.Group();litter.name='Mango · automatic litter box';litter.position.set(4.7,0,-10.4);litter.rotation.y=Math.PI/2;root.add(litter);
 const drawer=mesh(box,wood,0,.12,0,.76,.24,.8,litter);mesh(box,gold,0,.13,.415,.24,.04,.025,litter);
 const drum=new T.Group();drum.position.y=.69;litter.add(drum);
 const shell=own(new T.SphereGeometry(.48,24,16,0,Math.PI*2,.75,Math.PI-.75));
 mesh(shell,cream,0,0,0,1,1,1,drum).rotation.x=Math.PI/2;
 const rim=mesh(own(new T.TorusGeometry(.327,.035,8,24)),blue,0,0,.35,1,1,1,drum);
 const bed=mesh(own(new T.CylinderGeometry(.31,.28,.05,20)),wood,0,-.27,0,1,1,1,drum);
 mesh(box,blue,0,-.19,-.25,.55,.035,.08,drum).rotation.z=.15;
 const waste=mesh(sphere,wood,0,.43,-.1,.035,.025,.035,litter);waste.visible=false;
 mesh(box,cream,0,.15,.57,.38,.16,.3,litter);
 let litterPhase:'ready'|'occupied'|'delay'|'cleaning'='ready',cleanTime=0,delay=0,occupancy=false;
 const litterLocal=new T.Vector3();
 function litterSafety(p:T.Vector3){root.updateWorldMatrix(true,true);litterLocal.copy(p);litter.worldToLocal(litterLocal);return Math.abs(litterLocal.y)<1.25&&Math.hypot(litterLocal.x,litterLocal.z)<1.15;}
 const litterBox={root:litter,drum,drawer,get phase(){return litterPhase;},get occupied(){return occupancy;},get approach(){return litter.localToWorld(new T.Vector3(0,0,1.05));},get entrance(){return litter.localToWorld(new T.Vector3(0,.27,.1));},ready(){return litterPhase==='ready'&&Math.abs(drum.rotation.z)<.001;},occupy(){if(!this.ready())return false;occupancy=true;litterPhase='occupied';return true;},leave(){if(!occupancy)return;occupancy=false;litterPhase='delay';delay=7;},update(dt:number,p:T.Vector3){dt=T.MathUtils.clamp(dt,0,.1);const unsafe=occupancy||litterSafety(p);if(litterPhase==='delay'){if(unsafe){delay=7;return;}delay-=dt;if(delay<=0){litterPhase='cleaning';cleanTime=0;}}if(litterPhase==='cleaning'){if(unsafe)return;cleanTime+=dt;const u=Math.min(1,cleanTime/12);drum.rotation.z=Math.PI*2*(u*u*(3-2*u));waste.visible=u>.35&&u<.6;waste.position.y=.43-Math.max(0,(u-.35)/.25)*.28;if(u===1){drum.rotation.z=0;waste.visible=false;litterPhase='ready';}}}};
 const fridge=createFridgeModel();fridge.root.position.set(15.55,0,3.7);root.add(fridge.root);
 let foodBridge:{carried:()=>boolean;feed:()=>boolean}|undefined;
 const bowl=new T.Group();bowl.name='Mango food bowl';bowl.position.set(11,.06,7.7);root.add(bowl);mesh(own(new T.TorusGeometry(.23,.045,8,24)),cream,0,.07,0,1,1,1,bowl).rotation.x=Math.PI/2;mesh(own(new T.CylinderGeometry(.23,.19,.07,20)),blue,0,0,0,1,1,1,bowl);const portion=mesh(own(new T.CylinderGeometry(.18,.18,.035,16)),wood,0,.045,0,1,1,1,bowl);
 const toy=new T.Group();toy.name='Mango soft toy mouse';root.add(toy);toy.position.set(12,.08,8);mesh(sphere,blue,0,0,0,.12,.065,.065,toy);mesh(sphere,cream,.07,.06,.04,.035,.035,.018,toy);mesh(sphere,cream,.07,.06,-.04,.035,.035,.018,toy);mesh(box,wood,-.16,0,0,.12,.015,.015,toy);
 portion.visible=false;
 let full=false,on=true,clock=0,disposed=false,flight=0,toyRevision=0;
 const throwStart=new T.Vector3(),throwEnd=new T.Vector3();
 const world=(o:T.Object3D)=>o.getWorldPosition(new T.Vector3());
 function activate(id:string,player?:T.Camera){if(disposed)return false;
  if(id==='christmas'){on=!on;return true;}if(id==='fridge'){fridge.toggleDoor();return true;}
  if(id==='cat-bowl'&&foodBridge?.carried()&&!full&&foodBridge.feed()){full=true;return true;}
  if(id==='cat-toy'&&toy.parent===root&&!flight&&player){const p=parent.worldToLocal(player.getWorldPosition(new T.Vector3()));if(p.y>3.9||p.x<4||p.x>18||p.z<3||p.z>14)return false;const d=player.getWorldDirection(new T.Vector3()).transformDirection(parent.matrixWorld.clone().invert());const target=p.addScaledVector(d,2.2);throwStart.copy(toy.position);throwEnd.set(T.MathUtils.clamp(target.x,10,14),.08,8);flight=.65;toyRevision++;return true;}return false;
 }
 function update(dt:number,camera:T.Camera,reduced:boolean){if(disposed)return;clock+=dt;if(flight>0){flight=Math.max(0,flight-dt);const t=1-flight/.65;toy.position.lerpVectors(throwStart,throwEnd,t);toy.position.y+=Math.sin(t*Math.PI)*.65;}portion.visible=full;
  lamp.emissiveIntensity=on?(reduced?1.5:1.5+Math.sin(clock*1.1)*.18):0;lamp.color.set(on?'#ffdf9a':'#6b5942');
 }
 function nearest(player:T.Vector3,lang:Locale,aim?:T.Raycaster){const c=companionCopy[lang];const entries=[{id:'christmas',mesh:tree,title:on?c.treeOff:c.treeOn},{id:'fridge',mesh:fridge.doorMesh,title:fridge.door.target?c.fridgeClose:c.fridgeOpen},...(foodBridge?.carried()&&!full?[{id:'cat-bowl',mesh:bowl,title:c.bowl}]:[]),...(toy.parent===root?[{id:'cat-toy',mesh:toy,title:c.toy}]:[])];return entries.map(t=>({...t,position:world(t.mesh),body:''})).filter(t=>t.position.distanceTo(player)<3.2&&(!aim||aim.intersectObject(t.mesh,true).length)).sort((a,b)=>a.position.distanceToSquared(player)-b.position.distanceToSquared(player))[0];}
 // Collision includes the trays, which protrude behind the moving leaf.
 function fridgeBlocks(x:number,y:number,z:number,radius:number,angle=fridge.hinge.rotation.y){
  if(y>1.9||y+1.92<0)return false;
  const dx=x-(15.55-.35),dz=z-(3.7+.34),c=Math.cos(angle),s=Math.sin(angle),lx=dx*c-dz*s,lz=dx*s+dz*c;
  return lx> -radius&&lx<.7+radius&&lz>-.18-radius&&lz<.09+radius;
 }
 function updateFridge(dt:number,player:T.Vector3){
  if(!fridge.door.moving)return false;
  const old=fridge.door.angle,q=parent.worldToLocal(player.clone());
  // Small angular substeps test the complete swept leaf; pause if occupied.
  const diff=fridge.door.target-old,next=old+Math.sign(diff)*Math.min(Math.abs(diff),Math.max(1.2*dt,Math.abs(diff)*(1-Math.exp(-7*dt))));
  const steps=Math.max(1,Math.ceil(Math.abs(next-old)/.015));
  for(let i=1;i<=steps;i++)if(fridgeBlocks(q.x,q.y-1.65,q.z,playerRadius,-(old+(next-old)*i/steps)))return false;
  return fridge.update(dt);
 }
 return {litterBox,root,tree,stand,fridge,updateFridge,bowl,toy,connectFood(bridge:NonNullable<typeof foodBridge>){foodBridge=bridge;},update,activate,nearest,acceptsPlay(player:T.Vector3){const p=parent.worldToLocal(player.clone());return p.y<3.9&&p.x>4&&p.x<18&&p.z>3&&p.z<14;},blocks(x:number,y:number,z:number,radius:number){if(y<1.9&&y+1.92>0&&Math.abs(x-15.55)<.35+radius&&Math.abs(z-3.7)<.34+radius)return true;
  return y<1.3&&y+1.92>0&&Math.abs(x-4.7)<.48+radius&&Math.abs(z+10.4)<.49+radius||fridgeBlocks(x,y,z,radius);
 },get toyRevision(){return toyRevision;},get toyFlying(){return flight>0;},get full(){return full;},get lights(){return on;},get open(){return fridge.door.target>0;},consume(){if(!full)return false;full=false;return true;},get bowlApproach(){return parent.localToWorld(new T.Vector3(11,.0,8.3));},dispose(){if(disposed)return;disposed=true;foodBridge=undefined;fridge.dispose();root.removeFromParent();resources.forEach(r=>r.dispose());}};
}

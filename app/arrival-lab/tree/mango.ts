import * as T from 'three';
import type {createInhabitantNavigation} from './inhabitant-navigation';
import {createMangoBehavior,type MangoState} from './mango-behavior';
export type {MangoState} from './mango-behavior';
/** A young domestic cat: all proportions and poses belong to this instance. */
export function createMango(parent:T.Object3D,nav:ReturnType<typeof createInhabitantNavigation>,options:Parameters<typeof createMangoBehavior>[2]={}){
 if(parent.children.some(o=>o.userData.pet==='mango'))throw new Error('Mango already has a controller in this scene');
 const root=new T.Group();root.name='Mango · young gray family cat';root.userData={pet:'mango',species:'domestic cat',ageYears:1};parent.add(root);
 const body=new T.Group();body.name='Mango body';root.add(body);const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
 const gray=new T.MeshStandardMaterial({color:'#858b91',roughness:.92}),nose=new T.MeshStandardMaterial({color:'#62676c'}),eye=new T.MeshStandardMaterial({color:'#a8ab91'}),pupil=new T.MeshStandardMaterial({color:'#20282a'});for(const m of [gray,nose,eye,pupil])materials.add(m);
 function ellipsoid(x:number,y:number,z:number,sx:number,sy:number,sz:number,m=gray,p:T.Object3D=body){const g=new T.SphereGeometry(1,12,8);geometries.add(g);const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o;}
 const torso=ellipsoid(0,.34,0,.15,.18,.32);const head=ellipsoid(0,.49,.29,.145,.14,.14);head.name='Mango head';ellipsoid(0,.44,.4,.085,.055,.05,nose);
 for(const x of [-.09,.09]){const g=new T.ConeGeometry(.075,.15,3);geometries.add(g);const ear=new T.Mesh(g,gray);ear.name='Mango ear';ear.position.set(x,.64,.27);ear.rotation.y=Math.PI/4;body.add(ear);ellipsoid(x*.8,.51,.407,.032,.036,.014,eye).name='Mango eye';ellipsoid(x*.8,.51,.419,.009,.026,.005,pupil).name='Mango pupil';}
 const neck=new T.Group();neck.name='Mango neck pivot';neck.position.set(0,.49,.29);const face=body.children.filter(o=>o!==torso);body.add(neck);body.updateWorldMatrix(true,true);face.forEach(o=>neck.attach(o));
 const legs=[[-.1,.2], [.1,.2],[-.1,-.22],[.1,-.22]].map(([x,z])=>{const pivot=new T.Group();pivot.name='Mango leg';pivot.position.set(x!,.3,z!);body.add(pivot);ellipsoid(0,-.12,0,.043,.14,.045,gray,pivot);ellipsoid(0,-.25,.025,.047,.035,.07,gray,pivot);return pivot;});
 const tail=new T.Group();tail.name='Mango tail';tail.position.set(0,.4,-.27);body.add(tail);const segments:T.Group[]=[];let last:T.Object3D=tail;for(let i=0;i<6;i++){const joint=new T.Group();joint.position.z=i?-.075:0;last.add(joint);ellipsoid(0,0,-.04,.025,.025,.06,gray,joint);segments.push(joint);last=joint;}
 const eyes=face.filter(o=>o.name==='Mango eye'||o.name==='Mango pupil');
 const behavior=createMangoBehavior(root,nav,options);let clock=0,disposed=false,pose=0,locomotion=0;
 function update(dt:number,reduced:boolean,player:T.Vector3,_family:readonly T.Vector3[],enabled:boolean){root.visible=enabled;if(disposed||!enabled)return;dt=Math.min(dt,.1);clock+=dt;behavior.update(dt,player,enabled);const state=behavior.state;
  if(options.domestic&&behavior.carrying&&options.domestic.toy.parent!==neck){neck.attach(options.domestic.toy);options.domestic.toy.position.set(0,-.055,.19);}
  pose=T.MathUtils.damp(pose,state==='resting'||state==='sleeping'?1:state==='toileting'?.8:state==='sitting'||state==='grooming'?.55:0,5,dt);body.position.y=-pose*.15+(!reduced&&state==='playing'?Math.max(0,Math.sin(clock*4))*.06:0);torso.rotation.x=pose*.08;
  locomotion=T.MathUtils.damp(locomotion,behavior.moving?1:0,6,dt);const affection=state==='petting'||state==='rubbing';
  neck.rotation.y=T.MathUtils.damp(neck.rotation.y,reduced?0:state==='grooming'?Math.sin(clock*3)*.65:Math.sin(clock*.7)*(state==='observing'?.16:.04),6,dt);
  neck.rotation.x=T.MathUtils.damp(neck.rotation.x,state==='eating'||state==='playing'||state==='carrying'?.72:state==='grooming'?.45:affection?-.18:0,6,dt);
  neck.position.y=T.MathUtils.damp(neck.position.y,(state==='eating'?.3:.49)+(state==='eating'&&!reduced?Math.sin(clock*7)*.012:0),6,dt);
  body.rotation.z=T.MathUtils.damp(body.rotation.z,state==='rubbing'?Math.sin(clock*1.5)*.1:0,5,dt);
  torso.scale.y=T.MathUtils.damp(torso.scale.y,affection?.205:.18-pose*.04,5,dt);
  eyes.forEach(o=>o.scale.y=T.MathUtils.damp(o.scale.y,affection||state==='sleeping'?.006:o.name==='Mango pupil'?.026:.036,5,dt));
  legs.forEach((leg,i)=>{leg.rotation.z=T.MathUtils.damp(leg.rotation.z,state==='grooming'&&i===0?-.7:0,5,dt);leg.rotation.x=pose*(i>1?-1.5:1.5)+(!reduced&&state==='playing'&&i<2?Math.sin(clock*5+i)*.55:0)+(!reduced?Math.sin(clock*9+(i===0||i===3?0:Math.PI))*.42*locomotion:0);});
  tail.rotation.x=T.MathUtils.damp(tail.rotation.x,affection?1.5:state==='walking'?.7:.1,4,dt);segments.forEach((s,i)=>{s.rotation.y=reduced?0:Math.sin(clock*1.7-i*.4)*.12;s.rotation.x=affection&&i>3?.45:.12;});
 }
 return {root,update,pet:behavior.pet,get state(){return behavior.state;},get node(){return behavior.node;},dispose(){if(disposed)return;disposed=true;behavior.dispose();root.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
}

import * as T from 'three';
import type {createInhabitantNavigation} from './inhabitant-navigation';
export type MangoState='walking'|'sitting'|'resting'|'observing';
/** A young domestic cat: all proportions and poses belong to this instance. */
export function createMango(parent:T.Object3D,nav:ReturnType<typeof createInhabitantNavigation>){
 const root=new T.Group();root.name='Mango · young gray family cat';root.userData={pet:'mango',species:'domestic cat',ageYears:1};parent.add(root);
 const body=new T.Group();body.name='Mango body';root.add(body);const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
 const gray=new T.MeshStandardMaterial({color:'#858b91',roughness:.92}),nose=new T.MeshStandardMaterial({color:'#62676c'}),eye=new T.MeshStandardMaterial({color:'#a8ab91'}),pupil=new T.MeshStandardMaterial({color:'#20282a'});for(const m of [gray,nose,eye,pupil])materials.add(m);
 function ellipsoid(x:number,y:number,z:number,sx:number,sy:number,sz:number,m=gray,p:T.Object3D=body){const g=new T.SphereGeometry(1,12,8);geometries.add(g);const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);p.add(o);return o;}
 const torso=ellipsoid(0,.34,0,.15,.18,.32);const head=ellipsoid(0,.49,.29,.145,.14,.14);head.name='Mango head';ellipsoid(0,.44,.4,.085,.055,.05,nose);
 for(const x of [-.09,.09]){const g=new T.ConeGeometry(.075,.15,3);geometries.add(g);const ear=new T.Mesh(g,gray);ear.name='Mango ear';ear.position.set(x,.64,.27);ear.rotation.y=Math.PI/4;body.add(ear);ellipsoid(x*.8,.51,.407,.032,.036,.014,eye).name='Mango eye';ellipsoid(x*.8,.51,.419,.009,.026,.005,pupil);}
 const legs=[[-.1,.2], [.1,.2],[-.1,-.22],[.1,-.22]].map(([x,z])=>{const pivot=new T.Group();pivot.name='Mango leg';pivot.position.set(x!,.3,z!);body.add(pivot);ellipsoid(0,-.12,0,.043,.14,.045,gray,pivot);ellipsoid(0,-.25,.025,.047,.035,.07,gray,pivot);return pivot;});
 const tail=new T.Group();tail.name='Mango tail';tail.position.set(0,.4,-.27);body.add(tail);const segments:T.Group[]=[];let last:T.Object3D=tail;for(let i=0;i<6;i++){const joint=new T.Group();joint.position.z=i?-.075:0;last.add(joint);ellipsoid(0,0,-.04,.025,.025,.06,gray,joint);segments.push(joint);last=joint;}
 let node=nav.gather[0],route:number[]=[],wait=4,cycle=0,clock=0,disposed=false,state:MangoState='observing',pose=0,locomotion=0;
 root.position.copy(nav.points[node]!);
 function update(dt:number,reduced:boolean,player:T.Vector3,family:readonly T.Vector3[],enabled:boolean){root.visible=enabled;if(disposed||!enabled)return;dt=Math.min(dt,.1);clock+=dt;
  if(!route.length){wait-=dt;if(wait<=0){cycle++;const near=cycle%4===0?player:cycle%3===0?family[cycle%family.length]:undefined;let target=nav.spots[cycle%nav.spots.length]!.node;if(near&&near.distanceTo(root.position)<30){let best=Infinity;target=node;nav.points.forEach((point,i)=>{const distance=point.distanceTo(near);if(Math.abs(point.y-near.y)>2||distance<1||distance>2.4)return;const cost=Math.abs(distance-1.4)+point.distanceTo(root.position)*.02;if(cost<best){best=cost;target=i;}});}route=nav.route(node,target);state=route.length?'walking':(['sitting','resting','observing'] as const)[cycle%3]!;wait=5+cycle%9;}}
  if(route.length){state='walking';const next=nav.points[route[0]!]!,d=next.clone().sub(root.position);d.y=0;const distance=d.length();if(distance<.025){root.position.copy(next);node=route.shift()!;if(!route.length){state=(['sitting','resting','observing'] as const)[cycle%3]!;wait=6+cycle%12;}}else{d.multiplyScalar(Math.min(distance,.85*dt)/distance);const p=root.position.clone().add(new T.Vector3(0,1.65,0));nav.move(p,d);root.position.copy(p).add(new T.Vector3(0,-1.65,0));const heading=Math.atan2(d.x,d.z);root.rotation.y+=Math.atan2(Math.sin(heading-root.rotation.y),Math.cos(heading-root.rotation.y))*(1-Math.exp(-7*dt));}}
  pose=T.MathUtils.damp(pose,state==='resting'?1:state==='sitting'?.55:0,5,dt);body.position.y=-pose*.15;torso.rotation.x=pose*.08;torso.scale.y=.18-pose*.04;
  locomotion=T.MathUtils.damp(locomotion,state==='walking'?1:0,6,dt);head.rotation.y=reduced?0:Math.sin(clock*.7)*(state==='observing'?.16:.04);
  legs.forEach((leg,i)=>{leg.rotation.x=pose*(i>1?-1.5:1.5)+(!reduced?Math.sin(clock*9+(i===0||i===3?0:Math.PI))*.42*locomotion:0);});
  tail.rotation.x=T.MathUtils.damp(tail.rotation.x,state==='walking'?.7:.1,4,dt);segments.forEach((s,i)=>{s.rotation.y=reduced?0:Math.sin(clock*1.7-i*.4)*.12;s.rotation.x=.12;});
 }
 return {root,update,get state(){return state;},get node(){return node;},dispose(){if(disposed)return;disposed=true;root.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
}

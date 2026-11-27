import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const abyssalStation = new T.Vector3(76, 1.65, -148);
export const abyssalOrigin = new T.Vector3(0, -800, 0);
type Cell = readonly [number, number, number];
const cells = new Map<string, Cell>();
const key = (x:number,y:number,z:number)=>`${x},${y},${z}`;
function lane(a:Cell,b:Cell){const p=[...a];cells.set(key(...a),a);while(p.some((v,i)=>v!==b[i])){const i=p.findIndex((v,i)=>v!==b[i]);p[i]!+=Math.sign(b[i]!-p[i]!);const c:Cell=[p[0]!,p[1]!,p[2]!];cells.set(key(...c),c);}}
// Deliberately drawn circulation: a western loop, eastern loop, branching galleries,
// a nine-cell central atrium and an upper observation circuit reached by two shafts.
for(const [a,b] of [
 [[0,0,0],[0,0,-8]],[[0,0,-2],[-5,0,-2]],[[-5,0,-2],[-5,0,-8]],[[-5,0,-8],[5,0,-8]],[[5,0,-8],[5,0,0]],[[5,0,0],[0,0,0]],
 [[0,0,-4],[5,0,-4]],[[-5,0,-5],[-2,0,-5]],[[-3,0,-2],[-3,0,1]],[[2,0,0],[2,0,-2]],[[5,0,-6],[7,0,-6]],[[2,0,-8],[2,0,-10]],
 [[0,0,-4],[0,1,-4]],[[0,1,-4],[-5,1,-4]],[[-5,1,-4],[-5,1,-8]],[[-5,1,-8],[0,1,-8]],[[0,1,-8],[0,0,-8]],
] as [Cell,Cell][])lane(a,b);
for(let x=-1;x<=1;x++)for(let z=-5;z<=-3;z++)cells.set(key(x,0,z),[x,0,z]);
export const abyssalCells = [...cells.values()];
export function abyssalContains(p:{x:number;y:number;z:number}){return cells.has(key(Math.floor((p.x+3)/6),Math.floor((p.y+3)/6),Math.floor((p.z+3)/6)));}
export function createAbyssal(scene:T.Scene,solids:T.Mesh[]=[]){
 const root=new T.Group();root.name='The Abyssal Labyrinth · flooded aquarium';root.position.copy(abyssalOrigin);root.visible=false;scene.add(root);
 const surface=new T.Group();surface.name='Abyssal exploration airlock';surface.position.set(76,0,-151);scene.add(surface);
 const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures:T.Texture[]=[];const targets:T.Mesh[]=[],ownedSolids:T.Mesh[]=[];
 const mat=(color:string,glow=0,opacity=1)=>{const m=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:glow,roughness:.4,transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide});materials.add(m);return m;};
 const metal=mat('#245468'),floor=mat('#123747'),light=mat('#78eee1',1.4),amber=mat('#ffc78b',1),glass=mat('#73b9c8',0,.085);
 function mesh(g:T.BufferGeometry,m:T.Material,p:T.Object3D,x=0,y=0,z=0){geometries.add(g);const o=new T.Mesh(g,m);o.position.set(x,y,z);o.userData.noCollision=true;p.add(o);return o;}
 const cube=new T.BoxGeometry(1,1,1);geometries.add(cube);
 function box(p:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material){const o=mesh(cube,m,p,x,y,z);o.scale.set(w,h,d);return o;}
 function label(p:T.Object3D,text:string,x:number,y:number,z:number,w=6){if(typeof document==='undefined')return;const c=document.createElement('canvas');c.width=1024;c.height=128;const ctx=c.getContext('2d');if(!ctx)return;ctx.fillStyle='#d4fffa';ctx.font='36px sans-serif';ctx.textAlign='center';ctx.fillText(text,512,76);const t=new T.CanvasTexture(c);textures.push(t);const m=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:T.DoubleSide});materials.add(m);mesh(new T.PlaneGeometry(w,w/8),m,p,x,y,z);}
 for(const x of [-2,2]){const post=box(surface,x,2,0,.35,4,.4,metal);post.userData.noCollision=false;post.userData.room='abyssal-station';solids.push(post);ownedSolids.push(post);}
 box(surface,0,4,0,4.6,.4,2,metal);box(surface,0,.05,0,4.6,.1,4,metal);
 const control=box(surface,0,1.5,0,2.8,2.7,.15,light);control.userData.secret='abyss:enter';targets.push(control);
 label(surface,'THE ABYSSAL LABYRINTH',0,4.8,0,7);label(surface,'FLOODED EXPLORATION STATION',0,3.3,.15,4);
 // Only exposed voxel faces become panels: no overlapping walls at junctions.
 const directions:Cell[]=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
 for(const [x,y,z] of abyssalCells){
  const cx=x*6,cy=y*6,cz=z*6;
  for(const [dx,dy,dz] of directions){if(cells.has(key(x+dx,y+dy,z+dz)))continue;
   const panel=mesh(new T.PlaneGeometry(6,6),dy<0?floor:glass,root,cx+dx*3,cy+dy*3,cz+dz*3);
   if(dx)panel.rotation.y=Math.PI/2;if(dy)panel.rotation.x=Math.PI/2;
   // Inset perimeter beams stay distinct from the transparent sheet.
   if(!dy){for(const h of [-2.88,2.88])box(root,cx+dx*2.91,cy+h,cz+dz*2.91,dx?.12:6,.12,dz?.12:6,metal);}
  }
  if(!cells.has(key(x,y-1,z)))box(root,cx-2.4,cy-2.94,cz,.09,.03,4.6,light);
 }
 root.add(new T.HemisphereLight('#7adfdc','#18354f',2.8));
 const lamp=new T.PointLight('#7cffe4',85,36,1.5);lamp.position.set(0,3,-24);root.add(lamp);
 label(root,'ENTRY AIRLOCK · RETURN TO ISLAND',0,1.8,2.8,5);
 const exit=box(root,0,0,2.85,2,2,.1,amber);exit.userData.secret='abyss:exit';targets.push(exit);
 label(root,'THE HEART OF THE TIDE',0,2,-29.8,7);
 label(root,'KELP GALLERY',-30,2,-47,5);label(root,'LANTERN NURSERY',30,2,-1,5);
 const pearl=mesh(new T.IcosahedronGeometry(1.7,2),light,root,0,0,-24); // Intangible light sculpture in the wide atrium.
 for(let i=0;i<7;i++){const r=mesh(new T.TorusGeometry(2.1+i*.17,.04,6,48),amber,root,0,0,-24);r.rotation.set(i*.4,i*.3,0);}
 // Reef exhibits remain outside the flooded glass visitor volume.
 box(root,0,-7,-25,150,1,150,floor);
 const kelp=mat('#28756b',.2),violet=mat('#be9ee8',.9);
 for(let i=0;i<22;i++){
  const x=-37-(i%3)*1.4,z=-53+i*1.7,h=5+i%5;
  box(root,x,-6+h/2,z,.16,h,.2,kelp);
  for(let j=0;j<3;j++){const leaf=mesh(new T.SphereGeometry(1,8,5),kelp,root,x+.5,-5+j*1.8,z);leaf.scale.set(1.1,.18,.4);leaf.rotation.z=.4;}
 }
 for(let i=0;i<18;i++){const lantern=mesh(new T.SphereGeometry(.45+i%3*.15,10,8),violet,root,35+i%4,1+i%3,3+Math.floor(i/4)*2);box(root,lantern.position.x,lantern.position.y-1,lantern.position.z,.03,1.3,.03,light);}
 // Batch static architecture by material; keep glass panels separate for depth sorting.
 const batches=new Map<T.Material,T.Mesh[]>();
 for(const o of [...root.children])if(o instanceof T.Mesh&&!targets.includes(o)&&o!==pearl&&o.material instanceof T.MeshStandardMaterial&&!o.material.transparent&&!(o.geometry instanceof T.TorusGeometry)){
  const list=batches.get(o.material)||[];list.push(o);batches.set(o.material,list);
 }
 for(const [m,objects] of batches){const parts=objects.map(o=>{o.updateMatrix();const g=o.geometry.clone().applyMatrix4(o.matrix);return g.index?g.toNonIndexed():g;});const g=mergeGeometries(parts);parts.forEach(p=>p.dispose());if(g){geometries.add(g);root.add(new T.Mesh(g,m));objects.forEach(o=>o.removeFromParent());}}
 const fish:T.Mesh[]=[];const body=new T.SphereGeometry(1,10,6);geometries.add(body);
 for(let i=0;i<48;i++){const f=mesh(body,i%3?light:amber,root);f.scale.set(.6,.18,.25);fish.push(f);}
 const motes=new T.BufferGeometry(),particles:number[]=[];
 for(const [x,y,z] of abyssalCells)for(let i=0;i<3;i++)particles.push(x*6+Math.sin(x*7+z+i)*2.6,y*6+Math.cos(z*3+i)*2.5,z*6+Math.sin(x*3+i)*2.6);
 motes.setAttribute('position',new T.Float32BufferAttribute(particles,3));geometries.add(motes);const moteMaterial=new T.PointsMaterial({color:'#a9f6e9',size:.035,transparent:true,opacity:.4,depthWrite:false});materials.add(moteMaterial);root.add(new T.Points(motes,moteMaterial));
 const velocity=new T.Vector3(),desired=new T.Vector3(),local=new T.Vector3(),candidate=new T.Vector3();
 function safe(p:T.Vector3){for(const x of [-.35,.35])for(const y of [-.45,.45])for(const z of [-.35,.35])if(!abyssalContains({x:p.x+x,y:p.y+y,z:p.z+z}))return false;return true;}
 let time=0;
 return {root,surface,targets,fog:new T.FogExp2('#062d40',.013),spawn:abyssalOrigin.clone(),reset(){velocity.set(0,0,0);},
 swim(dt:number,camera:T.PerspectiveCamera,intent:{x:number;z:number;vertical:number;boost:boolean}){
  dt=Math.min(.1,Math.max(0,dt));local.copy(camera.position).sub(abyssalOrigin);
  const horizontal=Math.hypot(intent.x,intent.z);const e=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ');
  // Decompose world horizontal input into view-forward and strafe, then pitch forward thrust.
  const forward=-(intent.x*Math.sin(e.y)+intent.z*Math.cos(e.y));
  desired.set(intent.x+Math.sin(e.y)*forward*(1-Math.cos(e.x)),intent.vertical+forward*Math.sin(e.x),intent.z+Math.cos(e.y)*forward*(1-Math.cos(e.x)));
  if(horizontal===0)desired.set(0,intent.vertical,0);if(desired.lengthSq()>1)desired.normalize();desired.multiplyScalar(intent.boost?5:3);
  const steps=Math.max(1,Math.ceil(dt/.016));for(let i=0;i<steps;i++){const h=dt/steps;velocity.lerp(desired,1-Math.exp(-3*h));for(const axis of ['x','y','z'] as const){candidate.copy(local);candidate[axis]+=velocity[axis]*h;if(safe(candidate))local.copy(candidate);else velocity[axis]=0;}}
  camera.position.copy(local).add(abyssalOrigin);
 },update(dt:number,reduced:boolean){time+=dt;if(!reduced)pearl.rotation.y=time*.13;fish.forEach((f,i)=>{const a=time*.09+i*2.399;if(i<16)f.position.set(-38-Math.cos(a)*2,1+Math.sin(a+i)*1.5,-25+Math.sin(a)*25);else f.position.set(-10+Math.cos(a)*(48+i%4),12+i%5,-25+Math.sin(a)*(42+i%3));f.rotation.y=-a;});},
 dispose(){for(const o of ownedSolids){const i=solids.indexOf(o);if(i>=0)solids.splice(i,1);}root.removeFromParent();surface.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}};
}

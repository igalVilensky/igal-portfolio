import * as T from 'three';
import {surfaceTexture} from '../visual-foundation';
import type {PhysicalObjectRegistry} from '../physical-objects';

export const duneId='harmony.dune';
export const duneStorageKey='tree.harmony.dune.v1';
export type DuneAction='open'|'close'|'lampOn'|'lampOff'|'feed'|'refill'|'pet'|'pickup'|'return';
type Needs={hunger:number;thirst:number;energy:number;comfort:number;temperature:number};
type Save=Needs&{version:1;lamp:boolean;water:number;door:boolean};
const clamp=(v:number,a=0,b=1)=>Math.min(b,Math.max(a,v));
const PI=Math.PI,TAU=PI*2;
type Point=readonly [number,number];
export function restoreDune(raw:string|null):Save{
 let value:Partial<Save>={};
 try{const parsed=JSON.parse(raw||'null');if(parsed?.version===1)value=parsed;}catch{}
 const bounded=(n:unknown,fallback:number)=>typeof n==='number'&&Number.isFinite(n)?clamp(n):fallback;
 return {version:1,lamp:typeof value.lamp==='boolean'?value.lamp:true,door:value.door===true,water:bounded(value.water,1),
  hunger:bounded(value.hunger,.48),thirst:bounded(value.thirst,.58),energy:bounded(value.energy,.8),
  comfort:bounded(value.comfort,.8),temperature:bounded(value.temperature,.58)};
}

export function createTerrarium(){
 const TG=new T.Group();TG.name='Dune’s terrarium';
 const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();
 const instances:T.InstancedMesh[]=[];
 let raw:string|null=null;
 try{raw=globalThis.localStorage?.getItem(duneStorageKey)??null;}catch{}
 const state=restoreDune(raw);
 // Material and mesh vocabulary adapted from the supplied enclosure and dragon.
 const geom=<G extends T.BufferGeometry>(g:G)=>{geometries.add(g);return g;};
 const mat=<M extends T.Material>(m:M)=>{materials.add(m);return m;};
 const M=(color:T.ColorRepresentation,roughness=.85,metalness=0,options:T.MeshStandardMaterialParameters={})=>
  mat(new T.MeshStandardMaterial({color,roughness,metalness,...options}));
 const mesh=<G extends T.BufferGeometry,M extends T.Material>(g:G,m:M,p:number[]|null,par:T.Object3D)=>{
  geometries.add(g);materials.add(m);const o=new T.Mesh(g,m);
  if(p)o.position.set(p[0]!,p[1]!,p[2]!);par.add(o);return o;
 };
 const sg=geom(new T.SphereGeometry(1,20,12).rotateX(PI/2)),unit=geom(new T.BoxGeometry());
 const ell=(rx:number,ry:number,rz:number,m:T.Material,p:number[],par:T.Object3D)=>{const o=mesh(sg,m,p,par);o.scale.set(rx,ry,rz);return o;};
 const box=(w:number,h:number,d:number,m:T.Material,p:number[],par:T.Object3D=TG)=>{
  const o=mesh(unit,m,p,par);o.scale.set(w,h,d);return o;
 };
 let seed=127;
 const R=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 function tex(draw:(context:CanvasRenderingContext2D,size:number)=>void,s=256,rx=1,ry=1){
  const c=typeof document==='undefined'?undefined:document.createElement('canvas');
  if(c)c.width=c.height=s;
  const ctx=c?.getContext('2d');if(ctx)draw(ctx,s);
  const t=ctx&&c?new T.CanvasTexture(c):surfaceTexture('plaster','#b49369');
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.colorSpace=T.SRGBColorSpace;textures.add(t);return t;
 }
 const scalar=(source:T.Texture)=>{const clone=source.clone();clone.colorSpace=T.NoColorSpace;textures.add(clone);return clone;};
const speck=(x:CanvasRenderingContext2D,s:number,n:number,cols:string[],r:number)=>{for(let i=0;i<n;i++){x.fillStyle=cols[i%cols.length]!;x.beginPath();x.arc(R()*s,R()*s,1+R()*r,0,7);x.fill()}};
const skinT=tex((x,s)=>{x.fillStyle='#c79a5e';x.fillRect(0,0,s,s);for(let i=0;i<7;i++){x.fillStyle='rgba(105,65,32,.38)';x.fillRect(0,i*s/7+6,s,s/16)}speck(x,s,2600,['rgba(80,50,25,.35)','rgba(245,215,150,.32)'],2.3)});
const rockT=tex((x,s)=>{x.fillStyle='#8c7c6b';x.fillRect(0,0,s,s);speck(x,s,1800,['rgba(50,40,35,.3)','rgba(210,195,175,.25)'],3.5);x.strokeStyle='rgba(40,30,25,.35)';for(let i=0;i<14;i++){x.beginPath();x.moveTo(R()*s,R()*s);x.lineTo(R()*s,R()*s);x.stroke()}},256,2,2);
const sandT=tex((x,s)=>{x.fillStyle='#d2b17c';x.fillRect(0,0,s,s);speck(x,s,3500,['#b5925c','#e8cf9e','#9c7a4a'],1.6)},256,4,2);
 const base=.06,frameM=M(0x282522,.52,.45);
 const glassM=mat(new T.MeshPhysicalMaterial({color:0xd5ecf0,transparent:true,opacity:.115,roughness:.08,clearcoat:1,depthWrite:false}));
 box(1.06,.04,.68,frameM,[0,.02,0]);
 for(const x of [-.5,.5])for(const z of [-.32,.32])box(.025,.55,.025,frameM,[x,.285,z]);
 for(const z of [-.32,.32])box(1.03,.024,.024,frameM,[0,.56,z]);
 for(const x of [-.5,.5])box(.024,.024,.65,frameM,[x,.56,0]);
 box(.006,.53,.64,glassM,[-.5,.284,0]);box(.006,.53,.64,glassM,[.5,.284,0]);
 const rockBump=scalar(rockT),sandBump=scalar(sandT);
 const rockM=M(0xffffff,.95,0,{map:rockT,bumpMap:rockBump,bumpScale:.013,flatShading:true});
 box(1,.53,.02,rockM,[0,.284,-.317]);
 box(1,.02,.64,M(0xffffff,1,0,{map:sandT,bumpMap:sandBump,bumpScale:.005}),[0,.05,0]);
 for(let i=0;i<17;i++)box(.008,.006,.64,frameM,[-.48+i*.06,.556,0]);
 const door=new T.Group();door.name='Terrarium door hinge';door.position.set(-.5,0,.32);TG.add(door);
 box(1,.52,.008,glassM,[.5,.284,0],door);
 for(const x of [.01,.99])box(.02,.53,.014,frameM,[x,.28,0],door);
 for(const y of [.022,.541])box(1,.02,.014,frameM,[.5,y,0],door);
 mesh(new T.CylinderGeometry(.009,.009,.105,10),M(0xd4b36a,.35,.7),[.95,.28,.024],door);
 door.rotation.y=state.door?-1.65:0;
 const rockCenter:Point=[-.29,-.075],rockRadius=.151,rockHeight=.11;
 const branch={ax:-.08,az:-.115,bx:.13,bz:-.21,y0:.064,y1:.207,r:.036};
 const dishPoint:Point=[.085,.237],cavePoint:Point=[.316,-.159];
function rockG(){const g=new T.IcosahedronGeometry(1,2),p=g.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);v.multiplyScalar(1+.14*Math.sin(v.x*6+1)*Math.cos(v.z*5)+.05*Math.sin(v.y*9));p.setXYZ(i,v.x,v.y,v.z)}g.computeVertexNormals();return g}
 const rock=mesh(rockG(),rockM,[rockCenter[0],base,rockCenter[1]],TG);rock.scale.set(rockRadius,rockHeight,rockRadius);
 const Y=new T.Vector3(0,1,0),segmentDirection=new T.Vector3();
 function seg(m:T.Mesh,a:T.Vector3,b:T.Vector3){
  segmentDirection.subVectors(b,a);const length=segmentDirection.length();
  m.position.copy(a).lerp(b,.5);if(length>1e-6)m.quaternion.setFromUnitVectors(Y,segmentDirection.divideScalar(length));m.scale.y=length;
 }
 const bark=M(0x775135,.95,0,{bumpMap:rockBump,bumpScale:.018});
 const a=new T.Vector3(branch.ax,branch.y0,branch.az),b=new T.Vector3(branch.bx,branch.y1,branch.bz);
 seg(mesh(new T.CylinderGeometry(.029,.037,1,12),bark,null,TG),a,b);
 ell(.03,.036,.03,bark,b.toArray(),TG);
 seg(mesh(new T.CylinderGeometry(.008,.017,1,8),bark,null,TG),a.clone().lerp(b,.55),new T.Vector3(.05,.265,-.25));
 const cave=mesh(new T.SphereGeometry(.146,24,14,PI/2+.63,TAU-1.26,0,PI/2),
  M(0xb19b83,.96,0,{map:rockT,bumpMap:rockBump,bumpScale:.016,side:T.DoubleSide,flatShading:true}),[cavePoint[0],base,cavePoint[1]],TG);
 cave.scale.y=1.17;
 const dishM=M(0xbd704d,.5);
 mesh(new T.CylinderGeometry(.069,.057,.018,24),dishM,[dishPoint[0],base+.009,dishPoint[1]],TG);
 const dishRim=mesh(new T.TorusGeometry(.062,.007,8,24),dishM,[dishPoint[0],base+.027,dishPoint[1]],TG);dishRim.rotation.x=-PI/2;
 const water=mesh(new T.CylinderGeometry(.056,.056,.003,24),mat(new T.MeshPhysicalMaterial({color:0x79bfd4,transparent:true,opacity:.78,roughness:.15,clearcoat:1})),[dishPoint[0],base+.02,dishPoint[1]],TG);
 const foliage=[M(0x427044),M(0x6a8a54),M(0x43613d)];
 const sway:T.Group[]=[];
 function plant(x:number,z:number,n:number,size:number){
  const g=new T.Group();g.position.set(x,base,z);TG.add(g);sway.push(g);
  for(let i=0;i<n;i++){
   const leaf=ell(.012*size,.004*size,.067*size,foliage[i%3]!,[0,0,0],g);
   const angle=i/n*TAU+R()*.65;
   leaf.rotation.set(-.45-R()*.8,angle,0,'YXZ');
   leaf.position.set(Math.sin(angle)*.035*size,.038*size,Math.cos(angle)*.035*size);
  }
 }
 plant(-.435,.255,10,1.3);plant(.43,.227,9,.95);plant(-.43,-.23,9,1.2);
 for(let i=0;i<13;i++)ell(.012,.004,.03,foliage[i%3]!,[-.466+Math.sin(i*.65)*.022,.5-i*.023,-.247+Math.cos(i*.5)*.021],TG).rotation.y=i;
 const bulbM=mat(new T.MeshBasicMaterial({color:0xffcf8a})),uvM=mat(new T.MeshBasicMaterial({color:0xe8f0ff}));
 mesh(new T.CylinderGeometry(.046,.089,.073,18),frameM,[-.28,.595,-.025],TG);
 ell(.029,.022,.029,bulbM,[-.28,.536,-.025],TG);
 mesh(new T.CylinderGeometry(.009,.009,.62,8).rotateZ(PI/2),uvM,[.095,.535,-.259],TG);
 const warm=new T.SpotLight(0xffbb83,1.25,1.15,.84,.68,1.45);
 warm.position.set(-.28,.52,-.025);warm.target.position.set(-.28,.14,-.045);TG.add(warm,warm.target);
 const cool=new T.PointLight(0x8eaafa,.095,.85,1.8);cool.position.set(.03,.49,-.13);TG.add(cool);
 const lightDust=geom(new T.BufferGeometry()),dustPositions=new Float32Array(66);
 for(let i=0;i<dustPositions.length;i+=3){dustPositions[i]=-.28+(R()-.5)*.28;dustPositions[i+1]=.15+R()*.32;dustPositions[i+2]=(R()-.5)*.27;}
 lightDust.setAttribute('position',new T.BufferAttribute(dustPositions,3));
 const dust=new T.Points(lightDust,mat(new T.PointsMaterial({color:0xffdca5,size:.004,sizeAttenuation:true,transparent:true,opacity:.38,depthWrite:false})));TG.add(dust);
 const tin=mesh(new T.CylinderGeometry(.046,.045,.052,16),M(0x486f73,.52,.2),[.55,.026,.22],TG);
 mesh(new T.CylinderGeometry(.049,.049,.008,16),frameM,[.55,.054,.22],TG);
const skin=M(0xffffff,.85,0,{map:skinT,bumpMap:scalar(skinT),bumpScale:.003});
const beardM=M(0x9a7d58,.9);const eyeM=M(0x8a5a1a,.3),blk=M(0x050505,.2),pink=M(0xd9788a,.6);
const cone=new T.ConeGeometry(.0048,.02,6),toeG=new T.CylinderGeometry(.0042,.0028,.03,5).rotateX(PI/2).translate(0,0,.015),limbG=new T.CylinderGeometry(.008,.014,1,8);
const root=new T.Group(),B=new T.Group(),H=new T.Group(),J=new T.Group(),BG=new T.Group();root.add(B);TG.add(root);
ell(.064,.036,.1,skin,[0,0,0],B);ell(.058,.034,.045,skin,[0,.002,.06],B);ell(.062,.034,.045,skin,[0,0,-.06],B);ell(.03,.026,.04,skin,[0,.008,.1],B);
H.position.set(0,.012,.115);B.add(H);ell(.034,.023,.042,skin,[0,0,.02],H);ell(.022,.016,.034,skin,[0,-.004,.058],H);
[-1,1].forEach(s=>{ell(.012,.016,.03,skin,[s*.03,-.006,.0],H);ell(.013,.007,.02,skin,[s*.028,.02,.022],H);
for(let i=0;i<3;i++){const c=mesh(cone,skin,[s*.036,-.003,-.015+i*.016],H);c.rotation.z=-s*PI/2}
for(let i=0;i<9;i++){const c=mesh(cone,skin,[s*.064,-.006,.085-i*.021],B);c.rotation.z=-s*PI/2;c.rotation.x=.3}});
const eyes=[-1,1].map(s=>{const g=new T.Group();g.position.set(s*.031,.016,.026);H.add(g);const r=.0105;ell(r,r,r,eyeM,[0,0,0],g);ell(r*.5,r*.5,r*.5,blk,[s*r*.7,r*.15,r*.55],g);
const lid=ell(r*1.12,r*1.12,r*1.12,skin,[0,0,0],g);return{lid,r}});
J.position.set(0,-.012,.022);H.add(J);ell(.02,.006,.036,skin,[0,0,.03],J);
const tongue=mesh(new T.BoxGeometry(.006,.002,.03).translate(0,0,.015),pink,[0,-.009,.082],H);
BG.position.set(0,-.012,.03);H.add(BG);for(let r=0;r<3;r++)for(let i=-5;i<=5;i++){const a=i*.28,c=mesh(cone,beardM,[Math.sin(a)*(.028-r*.002),-.004-Math.cos(a)*.004,-.006+r*.02],BG);c.rotation.z=PI+a;c.scale.setScalar(1-r*.15)}
const tail:T.Group[]=[];{let par=B;const N=15,sl=.0155;for(let i=0;i<N;i++){const g=new T.Group();g.position.set(0,i?0:-.004,i?-sl:-.095);par.add(g);const w=.034*Math.pow(1-i/(N+1),1.1)+.003;ell(w,w*.78,sl*.9,skin,[0,0,-sl*.5],g);tail.push(g);par=g}}
const legs:{s:number;f:number;o:number;h:T.Vector3;up:T.Mesh;lo:T.Mesh;ft:T.Group}[]=[];([[1,1,0],[-1,1,PI],[1,-1,PI],[-1,-1,0]] as const).forEach(([s,f,o])=>{ // s side, f front(1)/hind(-1)
const h=new T.Vector3(s*.056,-.004,f>0?.072:-.062);ell(.022,.02,.034,skin,[h.x,h.y,h.z],B);
const up=mesh(limbG,skin,null,root),lo=mesh(limbG,skin,null,root),ft=new T.Group();root.add(ft);
for(let k=-2;k<=2;k++){const t=mesh(toeG,skin,[0,0,0],ft);t.rotation.y=k*.3;t.scale.z=1-Math.abs(k)*.12}ell(.011,.005,.012,skin,[0,0,.004],ft);ft.rotation.y=s*.4;
legs.push({s,f,o,h,up,lo,ft})});
 root.name='Dune · articulated bearded dragon';
 const animalScale=.74;
 root.scale.setScalar(animalScale);
 // Batch rigid spikes on each articulated body part. Eyes, jaw and limbs retain independent joints.
 function batchSpikes(parent:T.Group){
  const groups=new Map<T.Material,T.Mesh[]>();
  for(const child of parent.children)if(child instanceof T.Mesh&&child.geometry===cone){
   const material=child.material as T.Material;
   const group=groups.get(material)||[];group.push(child);groups.set(material,group);
  }
  for(const [material,spikes] of groups){
   const batch=new T.InstancedMesh(cone,material,spikes.length);
   spikes.forEach((spike,i)=>{spike.updateMatrix();batch.setMatrixAt(i,spike.matrix);spike.removeFromParent();});
   batch.computeBoundingSphere();parent.add(batch);instances.push(batch);
  }
 }
 [B,H,BG].forEach(batchSpikes);
 const rig=new T.Group();rig.name='Dune · first-person carry';rig.visible=false;
 const palms=new T.Group();rig.add(palms);
 const handSkin=M(0xd0a288,.83),finger=geom(new T.CapsuleGeometry(.008,.045,3,7).rotateX(PI/2));
 for(const side of [-1,1]){
  const hand=new T.Group();hand.position.set(side*.072,.014,.01);hand.rotation.y=side*.19;palms.add(hand);
  ell(.047,.014,.056,handSkin,[0,0,0],hand);
  for(let i=0;i<4;i++)mesh(finger,handSkin,[(i-1.5)*.017,.002,-.059+(Math.abs(i-1.5)*.006)],hand);
  mesh(finger,handSkin,[-side*.044,.006,-.019],hand).rotation.y=-side*.55;
 }
 const insects=Array.from({length:3},()=>{
  const shell=new T.Group();TG.add(shell);shell.visible=false;
  return {shell,x:0,z:0,dx:0,dz:0,turn:0,age:0};
 });
 const cricketM=M(0x50351f,.72);
 for(const {shell} of insects){
  ell(.006,.004,.013,cricketM,[0,.005,0],shell);ell(.004,.004,.005,cricketM,[0,.005,.012],shell);
  for(const s of [-1,1])for(let i=0;i<3;i++)ell(.011,.0014,.002,cricketM,[s*.007,.003,i*.008-.008],shell).rotation.y=s*.45;
 }

 const home:Point=[-.13,.095],hub:Point=[.035,.10],coolSide:Point=[.272,.087],caveMouth:Point=[.309,-.005];
 const baskPath:Point[]=[[-.273,.105],[-.284,.033],[-.29,-.045]];
 const climbPath:Point[]=[[-.086,.027],[-.096,-.085],[-.035,-.138],[.046,-.175],[.114,-.201]];
 const cavePath:Point[]=[coolSide,caveMouth,[.309,-.11]];
 const drinkPoint:Point=[dishPoint[0],.112];
 type Activity='walk'|'bask'|'climb'|'hide'|'drink'|'sleep'|'hunt'|'rest';
 const pos=new T.Vector2(...home);
 let mode:Activity='climb',path:Point[]=[...climbPath],returnPath:Point[]=[...climbPath.slice(0,-1).reverse(),hub];
 let clock=0,wait=1,speed=0,yaw=-PI/2,yawSpeed=0,gait=0,bodyY=.133,pitch=0;
 let blink=2.3,lid=0,headYaw=0,headPitch=0,tailTurn=0,pet=0,chew=0,feedCooldown=0,cycle=0;
 let age=0,poseTime=0,saveTime=0,held=false,disposed=false;
 let registry:PhysicalObjectRegistry|undefined;
 const worldPoint=new T.Vector3(),eye=new T.Vector3(),cameraDirection=new T.Vector3(),eyeLocal=new T.Vector3();
 const hip=new T.Vector3(),foot=new T.Vector3(),knee=new T.Vector3(),pole=new T.Vector3(),direction=new T.Vector3(),tip=new T.Vector3(),tailPoint=new T.Vector3();
 const X=new T.Vector3(1,0,0),brush=new T.Color(),bodyQuaternion=new T.Quaternion(),holdRotation=new T.Quaternion().setFromEuler(new T.Euler(-.20,0,.03));
 const distance=(p:Point)=>Math.hypot(pos.x-p[0],pos.y-p[1]);
 const activeCrickets=()=>insects.filter(c=>c.shell.visible);
 function save(){
  try{globalThis.localStorage?.setItem(duneStorageKey,JSON.stringify(state));}catch{}
 }
 function bind(objects:PhysicalObjectRegistry,scene:T.Object3D){
  if(registry||disposed)return;
  TG.updateWorldMatrix(true,false);TG.localToWorld(worldPoint.set(home[0],base,home[1]));
  objects.register({version:1,id:duneId,type:'animal',reconstruction:{species:'bearded-dragon',name:'Dune'},appearance:null,
   origin:'tiferet',island:'tiferet',environment:'harmony-terrarium',position:worldPoint.toArray(),rotation:[0,0,0],
   scale:root.getWorldScale(new T.Vector3()).toArray(),capabilities:{pickup:true,rotate:false,throw:false},state:'placed',persistent:false},root);
  registry=objects;scene.add(rig);
 }
 function near(camera:T.Camera){
  camera.getWorldPosition(eye);TG.worldToLocal(eyeLocal.copy(eye));
  return eyeLocal.x>-.95&&eyeLocal.x<1.05&&eyeLocal.z>.34&&eyeLocal.z<1.65&&Math.abs(eyeLocal.y-.46)<.85;
 }
 const readyDoor=()=>state.door&&door.rotation.y< -1.35;
 function recover(){
  if(!held)return false;
  held=false;rig.visible=false;TG.add(root);root.scale.setScalar(animalScale);
  if(registry?.held===duneId)registry.release(duneId);
  pos.set(...home);root.position.set(pos.x,0,pos.y);
  yaw=PI/2;root.rotation.set(0,yaw,0);speed=0;mode='rest';bodyY=.13;wait=2;path=[];returnPath=[];save();return true;
 }
 function actions(camera:T.Camera,occupied:boolean):DuneAction[]{
  if(disposed||!near(camera))return [];
  if(held)return [...(readyDoor()?['return' as const]:[]),...(pet<=0?['pet' as const]:[])];
  const reply:DuneAction[]=[state.door?'close':'open',state.lamp?'lampOff':'lampOn'];
  if(readyDoor()){
   if(state.water<.98)reply.push('refill');
   if(feedCooldown<=0&&state.hunger>.19&&activeCrickets().length===0)reply.push('feed');
   if(!occupied&&pet<=0&&mode!=='sleep'&&mode!=='hide'&&mode!=='hunt'&&chew<=0)reply.push('pet');
   if(!occupied&&registry&&(!registry.held)&&mode!=='sleep'&&mode!=='hide'&&mode!=='hunt'&&chew<=0)reply.push('pickup');
  }
  return reply;
 }
 function interact(action:DuneAction,camera:T.Camera,occupied=false){
  if(!actions(camera,occupied).includes(action))return false;
  switch(action){
   case 'open':state.door=true;break;
   case 'close':state.door=false;break;
   case 'lampOn':state.lamp=true;if(mode==='sleep')wait=0;break;
   case 'lampOff':state.lamp=false;break;
   case 'refill':state.water=1;break;
   case 'feed':
    insects.forEach((c,i)=>{c.x=-.19+i*.09;c.z=.19+i*.015;c.dx=c.dz=0;c.turn=.15+i*.2;c.age=0;c.shell.visible=true;});
    feedCooldown=16;if(!path.length)wait=0;break;
   case 'pet':pet=2.3;state.comfort=clamp(state.comfort+.07);break;
   case 'pickup':
    registry!.pickup(duneId);held=true;rig.visible=true;rig.add(root);
    root.scale.setScalar(animalScale);yaw=1.05;bodyY=.033;speed=0;
    state.comfort=clamp(state.comfort-.055);carryPose(camera);break;
   case 'return':return recover();
  }
  updateWater();updateLamp();save();return true;
 }
 function updateWater(){water.visible=state.water>.005;water.position.y=base+.018+state.water*.009;}
 function updateLamp(){
  warm.visible=state.lamp;cool.visible=!state.lamp;dust.visible=state.lamp;
  bulbM.color.setHex(state.lamp?0xffd89a:0x493128);uvM.color.setHex(state.lamp?0xe8f0ff:0x384355);
 }
 function carryPose(camera:T.Camera){
  camera.getWorldPosition(eye);camera.getWorldQuaternion(bodyQuaternion);
  cameraDirection.set(0,-.196,-.55).applyQuaternion(bodyQuaternion);
  rig.position.copy(eye).add(cameraDirection);rig.quaternion.copy(bodyQuaternion).multiply(holdRotation);
  const aspect=camera instanceof T.PerspectiveCamera?camera.aspect:1;
  rig.scale.setScalar(clamp(aspect/.66,.67,1));
  root.position.set(0,.018,-.015);root.rotation.set(0,yaw,0);
 }
 function ground(x:number,z:number){
  const r=Math.hypot(x-rockCenter[0],z-rockCenter[1])/rockRadius;
  const rockY=r<1?rockHeight*Math.sqrt(1-r*r):0;
  const dx=branch.bx-branch.ax,dz=branch.bz-branch.az;
  const s=clamp(((x-branch.ax)*dx+(z-branch.az)*dz)/(dx*dx+dz*dz));
  const across=Math.hypot(x-branch.ax-dx*s,z-branch.az-dz*s);
  const branchY=across<branch.r?branch.y0+s*(branch.y1-branch.y0)+Math.sqrt(branch.r*branch.r-across*across):base;
  return Math.max(base+rockY,branchY);
 }
 function go(next:Activity,route:Point[],exit:Point[]=[]){
  mode=next;path=[...returnPath,...route];returnPath=exit;wait=0;
 }
 function choose(){
  if(activeCrickets().length&&state.hunger>.12){go('hunt',[hub]);return;}
  if(state.water>.006&&state.thirst>.48){go('drink',[hub,drinkPoint],[hub]);return;}
  if((!state.lamp||state.energy<.28)&&mode!=='sleep'){go('sleep',[hub,...cavePath],[caveMouth,coolSide,hub]);return;}
  const choices:Activity[]=['climb','bask','walk','hide','rest'];
  const seeksHeat=state.lamp&&state.temperature<.48&&mode!=='bask';
  const choice=seeksHeat?'bask':choices[cycle++%choices.length]!;
  if(choice==='climb')go(choice,[hub,...climbPath],[...climbPath.slice(0,-1).reverse(),hub]);
  else if(choice==='bask'&&state.lamp)go(choice,[hub,...baskPath],[...baskPath.slice(0,-1).reverse(),hub]);
  else if(choice==='hide')go(choice,[hub,...cavePath],[caveMouth,coolSide,hub]);
  else go(choice,[hub,cycle%2?home:coolSide],[hub]);
 }
 function updateInsects(dt:number){
  for(const c of insects)if(c.shell.visible){
   c.age+=dt;
   if(c.age>70){c.shell.visible=false;continue;}
   c.turn-=dt;
   if(c.turn<=0){const heading=R()*TAU;c.dx=Math.sin(heading)*.048;c.dz=Math.cos(heading)*.035;c.turn=.45+R()*1.25;c.shell.rotation.y=heading;}
   const x=clamp(c.x+c.dx*dt,-.31,.32),z=clamp(c.z+c.dz*dt,.12,.222);
   if(Math.hypot(x-dishPoint[0],z-dishPoint[1])>.079){c.x=x;c.z=z;}else c.turn=0;
   c.shell.position.set(c.x,base+.009*Math.abs(Math.sin(c.age*12)),c.z);
  }
 }
 function updateBehavior(dt:number,nearby:boolean){
  state.hunger=clamp(state.hunger+dt*.0017);state.thirst=clamp(state.thirst+dt*.0028);
  const resting=!path.length&&(mode==='sleep'||mode==='rest'||mode==='bask');
  state.energy=clamp(state.energy+dt*(resting?.015:-.0028));
  state.comfort=clamp(state.comfort+dt*(nearby?.001:.003),.2,1);
  const warmSide=state.lamp&&pos.x<-.14&&pos.y<.09;
  state.temperature=clamp(state.temperature+dt*((warmSide?.78:.43)-state.temperature)*.075);
  if(pet>0||chew>0){speed=0;return;}
  let target=path[0];
  if(!target&&mode==='hunt'){
   const closest=activeCrickets().sort((a,b)=>Math.hypot(a.x-pos.x,a.z-pos.y)-Math.hypot(b.x-pos.x,b.z-pos.y))[0];
   if(closest){
    const d=Math.hypot(closest.x-pos.x,closest.z-pos.y);
    const facing=Math.atan2(closest.x-pos.x,closest.z-pos.y);
    if(d<.13&&Math.abs(Math.atan2(Math.sin(facing-yaw),Math.cos(facing-yaw)))<.5){
     closest.shell.visible=false;state.hunger=clamp(state.hunger-.22);chew=1.15;speed=0;save();return;
    }
    target=[closest.x,Math.min(.143,closest.z-.065)];
   }else{mode='rest';wait=2;returnPath=[hub];}
  }
  if(!target){
   speed=0;yawSpeed=0;
   if(mode==='drink'&&state.water>.001&&wait>0&&state.thirst>.15){
    const sip=Math.min(state.water,dt*.072);state.water-=sip;state.thirst=clamp(state.thirst-sip*1.35);
   }
   if(mode==='sleep'&&!state.lamp&&state.energy>.75&&activeCrickets().length===0)wait=Math.max(wait,2);
   wait-=dt;
   if(wait<=0)choose();
   return;
  }
  const dx=target[0]-pos.x,dz=target[1]-pos.y,d=Math.hypot(dx,dz);
  if(d<.012&&path.length){
   path.shift();
   if(!path.length){
    wait=mode==='drink'?3.2:mode==='sleep'?14:mode==='bask'?6:mode==='climb'?2.8:3.4;
    if(mode==='drink')yaw=0;
   }
   return;
  }
  const heading=Math.atan2(dx,dz);
  const err=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw));
  yawSpeed=clamp(err*5,-3,3);yaw+=yawSpeed*dt;
  const desired=mode==='hunt'?.16:mode==='climb'?.055:.079;
  speed=T.MathUtils.lerp(speed,desired*clamp(1-Math.abs(err)*1.45),Math.min(1,dt*9));
  const step=Math.min(d,speed*dt),nx=pos.x+Math.sin(yaw)*step,nz=pos.y+Math.cos(yaw)*step;
  // The dish is a hard exclusion for the body. Drink and hunt targets stop at its rim.
  if(Math.hypot(nx-dishPoint[0],nz-dishPoint[1])>.104)pos.set(nx,nz);
 }
 function animate(dt:number,lookAtPlayer:boolean,reduced:boolean){
  const sy=Math.sin(yaw),cy=Math.cos(yaw);
  const sleepy=!held&&mode==='sleep'&&!path.length,basking=!held&&mode==='bask'&&!path.length;
  const drinking=!held&&mode==='drink'&&!path.length&&wait>0&&state.water>.001;
  const front=held?0:ground(pos.x+sy*.063,pos.y+cy*.063);
  const rear=held?0:ground(pos.x-sy*.06,pos.y-cy*.06);
  const middle=held?0:ground(pos.x,pos.y);
  const stretch=held?.033:middle*.52+Math.max(front,rear)*.48+animalScale*(sleepy?.033:basking?.041:.052);
  bodyY=T.MathUtils.lerp(bodyY,stretch,Math.min(1,dt*11));
  pitch=T.MathUtils.lerp(pitch,clamp(Math.atan2(front-rear,.123),-.53,.56),Math.min(1,dt*8));
  B.position.y=bodyY/animalScale;
  B.rotation.x=-pitch;
  const breath=reduced?0:Math.sin(clock*(sleepy?1.45:2.6));
  B.scale.set((basking?1.075:1)+.012*breath,1+.019*breath,1);
  if(!held){root.position.set(pos.x,0,pos.y);root.rotation.y=yaw;}
  gait+=dt*(Math.max(speed,Math.abs(yawSpeed)*.016))*PI/(.057*animalScale);
  for(const leg of legs){
   hip.copy(leg.h).applyAxisAngle(X,-pitch);hip.y+=B.position.y;
   const phase=(gait+leg.o)%TAU,swings=phase>PI;
   const stride=phase<PI?.03-.06*phase/PI:-.03+.06*(phase-PI)/PI;
   const lift=!held&&swings?Math.sin(phase-PI)*.016:0;
   foot.set(hip.x+leg.s*(held?.03:.041),0,hip.z+(held?0:stride)+leg.f*.009);
   const wx=pos.x+(foot.x*cy+foot.z*sy)*animalScale,wz=pos.y+(-foot.x*sy+foot.z*cy)*animalScale;
   foot.y=(held?0:ground(wx,wz)/animalScale)+.006+lift;
   const lengthA=.052,lengthB=.058;
   direction.subVectors(foot,hip);
   const distance=clamp(direction.length(),.014,lengthA+lengthB-.002);
   direction.normalize();
   const section=(lengthA*lengthA-lengthB*lengthB+distance*distance)/(2*distance);
   pole.set(leg.s,.48,-leg.f*.5);pole.addScaledVector(direction,-pole.dot(direction)).normalize();
   knee.copy(hip).addScaledVector(direction,section).addScaledVector(pole,Math.sqrt(Math.max(0,lengthA*lengthA-section*section)));
   tip.copy(hip).addScaledVector(direction,distance);
   seg(leg.up,hip,knee);seg(leg.lo,knee,tip);
   leg.ft.position.copy(tip);leg.ft.position.y+=.003;leg.ft.rotation.y=leg.s*(leg.f<0?.55:.4);
  }
  let gazeYaw=held?-.32:0,gazePitch=basking?.26:drinking?-.42:sleepy?-.24:-.04;
  if(lookAtPlayer&&!held&&!sleepy&&!drinking&&mode!=='hunt'){
   const dx=eyeLocal.x-pos.x,dz=eyeLocal.z-pos.y;
   const turn=Math.atan2(dx,dz)-yaw;gazeYaw=clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-.8,.8);
   gazePitch=clamp(Math.atan2(eyeLocal.y-bodyY,Math.hypot(dx,dz)),-.3,.42);
  }
  if(pet>0)gazePitch=-.31;
  headYaw=T.MathUtils.lerp(headYaw,gazeYaw,Math.min(1,dt*5));
  headPitch=T.MathUtils.lerp(headPitch,gazePitch,Math.min(1,dt*5));
  H.rotation.set(-headPitch,headYaw,0);
  J.rotation.x=T.MathUtils.lerp(J.rotation.x,chew>0?.12+.17*Math.abs(Math.sin(clock*20)):basking?.15:drinking?.08:0,Math.min(1,dt*13));
  tongue.visible=drinking&&Math.sin(clock*8)>.35;
  tongue.scale.z=.5+.4*Math.abs(Math.sin(clock*18));
  blink-=dt;if(blink<-.14)blink=2.6+R()*3;
  lid=T.MathUtils.lerp(lid,blink<0||sleepy||pet>0?.94:basking?.45:.06,Math.min(1,dt*14));
  for(const e of eyes){e.lid.scale.set(e.r*1.12,e.r*1.12*lid,e.r*1.12);e.lid.position.y=(1-lid)*e.r*.95;}
  const puff=held?1-state.comfort:pet>0?0:chew>0?.2:.06;
  BG.scale.setScalar(1+.26*puff);
  beardM.color.setHex(0x9a7d58).lerp(brush.setHex(0x3f281b),puff);
  tailTurn=T.MathUtils.lerp(tailTurn,-yawSpeed*.19,Math.min(1,dt*4));
  for(const [i,joint] of tail.entries()){
   joint.position.set(0,i?0:-.004,i?-.0155:-.095);
   joint.rotation.y=(reduced?0:Math.sin(gait-i*.4)*Math.min(.10,speed*.9))+tailTurn*.16+(i>5?.067:0);
   joint.rotation.x=i?-.015:.09-pitch*.3;
  }
  // Keep the posed joints inside the case, allowing a slight compression
  // where the curling tail brushes the boundary or rides over terrain.
  if(!held)for(const [i,joint] of tail.entries()){
   joint.getWorldPosition(tailPoint);TG.worldToLocal(tailPoint);
   const x=clamp(tailPoint.x,-.457,.457),z=clamp(tailPoint.z,-.278,.278);
   const overDish=Math.hypot(x-dishPoint[0],z-dishPoint[1])<.075;
   const limit=Math.max(ground(x,z),overDish?base+.034:base)+.007;
   const y=Math.max(tailPoint.y,limit);
   if(x!==tailPoint.x||z!==tailPoint.z||y!==tailPoint.y){
    TG.localToWorld(tailPoint.set(x,y,z));joint.parent!.worldToLocal(tailPoint);
    joint.position.copy(tailPoint);
    if(i>2&&(Math.abs(x)===.457||Math.abs(z)===.278))joint.rotation.y+=.23;
   }
  }
 }
 updateWater();updateLamp();root.position.set(pos.x,0,pos.y);animate(.1,false,false);
 function update(dt:number,camera:T.Camera,reduced:boolean,enabled:boolean){
  if(disposed||(!enabled&&!held))return;
  const nearby=near(camera);
  age+=dt;
  if(!nearby&&!held&&age<.2)return;
  dt=Math.min(.25,age);age=0;clock+=dt;
  if(held)carryPose(camera);
  pet=Math.max(0,pet-dt);chew=Math.max(0,chew-dt);feedCooldown=Math.max(0,feedCooldown-dt);
  updateInsects(dt);if(!held)updateBehavior(dt,nearby);
  door.rotation.y=T.MathUtils.damp(door.rotation.y,state.door?-1.65:0,7,dt);
  updateWater();
  poseTime+=dt;if(nearby||held||poseTime>.19){animate(poseTime,nearby,reduced);poseTime=0;}
  if(state.lamp&&!reduced){dust.position.y=.008*Math.sin(clock*.75);for(const [i,g] of sway.entries())g.rotation.z=Math.sin(clock*.9+i)*.021;}
  saveTime+=dt;if(saveTime>=8){saveTime=0;save();}
 }
 function blocks(x:number,z:number,y:number,radius:number){
  if(y>.56||y+1.92/1.13<0||x< -1.05||x>1.05||z<.05||z>1.67)return false;
  const c=Math.cos(door.rotation.y),s=Math.sin(door.rotation.y);
  const localX=(x+.5)*c-(z-.32)*s,localZ=(x+.5)*s+(z-.32)*c;
  return localX> -radius&&localX<1+radius&&Math.abs(localZ)<.017+radius;
 }
 function dispose(){
  if(disposed)return;recover();save();disposed=true;
  registry?.remove(duneId);rig.removeFromParent();TG.removeFromParent();
  for(const instance of instances)instance.dispose();
  for(const g of geometries)g.dispose();
  for(const m of materials)m.dispose();
  for(const t of textures)t.dispose();
 }
 return {root:TG,dragon:root,door,tin,water,bind,near,blocks,actions,interact,recover,update,dispose,save,
  get held(){return held;},read:()=>({...state,mode,crickets:activeCrickets().length})};
}

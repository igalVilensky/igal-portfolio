import * as T from 'three';
import {type Island,type IslandId} from './topology';
import {createHarmonyHome} from './harmony/home';

/** Shared mineral / bronze vocabulary; all decoration is static and owned by the world root. */
export function architecturalKit(){
 return {
  block:new T.BoxGeometry(1,1,1),disc:new T.CylinderGeometry(1,1,1,32),leaf:new T.SphereGeometry(1,10,6),
  stone:new T.MeshStandardMaterial({color:'#e9e1ce',roughness:.78}),mineral:new T.MeshStandardMaterial({color:'#728b93',roughness:.72}),
  bronze:new T.MeshStandardMaterial({color:'#b99b66',metalness:.65,roughness:.36}),
  foliage:new T.MeshStandardMaterial({color:'#537d6b',roughness:1}),flower:new T.MeshStandardMaterial({color:'#e0b9ab',roughness:.9}),
  light:new T.MeshBasicMaterial({color:'#ffe3ad',toneMapped:false}),
  glass:new T.MeshStandardMaterial({color:'#91b8c7',metalness:.55,roughness:.22}),
 };
}
type Kit=ReturnType<typeof architecturalKit>;
function segmentDistance(x:number,z:number,bx:number,bz:number){const t=T.MathUtils.clamp((x*bx+z*bz)/(bx*bx+bz*bz),0,1);return Math.hypot(x-t*bx,z-t*bz);}
// Authored M1/M2 landmark positions, frozen before expanding the station fan.
const landmarkPositions:Record<IslandId,[number,number]>={"keter": [-14.397207796056248, -18.762806497887706], "chokhmah": [33.2530606504776, -3.8525066686132696], "binah": [-34.4, 4.212784989066895e-15], "chesed": [28.13720516578874, 3.7043333352050634], "gevurah": [-27.52, 3.370227991253516e-15], "tiferet": [-8.293920447225448e-15, -45.15], "netzach": [34.10570323125908, -4.041090911132801], "hod": [-27.95, 3.4228878036168522e-15], "yesod": [25.32258280665699, 13.450399999999998], "malkhut": [24.090190107649363, 6.454946984856867]};
export function buildArchitecture(group:T.Group,detail:T.Group,i:Island,k:Kit){
 const stations=Object.values(i.stations).map(a=>[a[0]-i.position[0],a[2]-i.position[2]]);
 const spawn=[i.spawn[0]-i.position[0],i.spawn[2]-i.position[2]];
 const clearance=(x:number,z:number)=>Math.min(...[...stations,spawn].map(a=>segmentDistance(x,z,a[0]!,a[1]!)));
 // Keep the existing landmark and gameplay footprint stable as stations are added.
 const [ax,az]=landmarkPositions[i.id];
 const solids:T.Mesh[]=[];
 function object(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,sx=1,sy=1,sz=1,solid=false,parent:T.Object3D=group){
  const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.userData.noCollision=!solid;parent.add(o);if(solid){o.userData.architecturalSolid=true;solids.push(o);}return o;
 }
 const block=(x:number,y:number,z:number,sx:number,sy:number,sz:number,m:T.Material=k.stone,solid=true)=>object(k.block,m,ax+x,y,az+z,sx,sy,sz,solid);
 const column=(x:number,z:number,h:number,r=.55,m:T.Material=k.stone)=>object(k.disc,m,ax+x,h/2,az+z,r,h,r,true);
 const circle=(x:number,z:number,r:number,m:T.Material=k.stone,y=.035)=>object(k.disc,m,x,y,z,r,.07,r);
 const hoop=(x:number,y:number,z:number,r:number,m:T.Material=k.bronze,t=.12,arc=Math.PI*2)=>object(new T.TorusGeometry(r,t,6,64,arc),m,x,y,z);
 function path(x:number,z:number,width=4){const len=Math.hypot(x,z),o=object(k.block,k.stone,x/2,.025,z/2,width,.05,len);o.rotation.y=Math.atan2(x,z);}
 const approach=i.id==='tiferet'?Math.max(0,1-18/Math.hypot(ax,az)):1;
 path(ax*approach,az*approach,5);if(i.id!=='tiferet')circle(ax,az,Math.min(19,i.radius*.26));circle(0,0,i.id==='tiferet'?20:8);
 const promenadeRadius=i.id==='tiferet'?39:25;
 const promenade=object(new T.RingGeometry(promenadeRadius-1.2,promenadeRadius+1.2,64,1,i.id==='tiferet'?Math.atan2(-az,ax)+.65:0,i.id==='tiferet'?Math.PI*2-1.3:Math.PI*2),k.stone,0,.095,0);promenade.rotation.x=-Math.PI/2;
 // Reserved footprints are exterior courts, with metadata for future content rather than UI signage.
 const reserve=new T.Group();reserve.name=`Reserved · ${i.future}`;reserve.position.set(ax,.1,az+9);reserve.userData.future=i.future;reserve.userData.footprint={width:18,depth:12};group.add(reserve);
 const firstStructure=group.children.length;
 switch(i.id){
 case 'malkhut':
  for(const x of [-10,10]){block(x,8,-5,3,16,5);block(x,.4,-5,5,.8,7);}
  block(0,16,-5,23,1.5,5);block(0,17,-5,25,.35,6,k.bronze,false);
  for(const x of [-15,15])block(x,1.2,9,5,2.4,3,k.mineral);
  break;
 case 'yesod':
  for(let j=0;j<3;j++){const h=hoop(ax,6+j*4,az-4,12-j*2,k.light,.10);h.rotation.x=Math.PI/2;}
  for(const x of [-12,12])column(x,-4,12,.45,k.bronze);
  for(const r of [8,14,18]){const h=hoop(ax,.12,az,r,k.bronze,.06);h.rotation.x=Math.PI/2;}

  break;
 case 'hod':
  for(const x of [-12,-6,6,12])column(x,-8,9);
  block(0,9.5,-8,28,1,12);block(0,10.2,-8,29,.2,13,k.bronze,false);
  block(0,4,-13,24,8,.7,k.mineral);
  object(k.disc,k.glass,ax, .10,az+6,9,.12,5); // A quiet shallow reflective basin, no reflection render pass.
  for(const x of [-12,12])block(x,.6,8,2,1.2,10);
  break;
 case 'netzach':
  for(let j=0;j<3;j++){const a=hoop(ax+j*3,1,az-7-j*2,10+j*3,k.stone,.55,Math.PI);a.rotation.y=.45;}
  // Broad low risers make the scenic dais accessible with the existing support rays.
  for(let j=0;j<10;j++)object(k.disc,k.stone,ax, .045+j*.08,az+6,12-j*.45,.09,8-j*.25,true);
  for(const x of [-12,12]){const fin=block(x,6,-8,1,12,4,k.bronze);fin.rotation.z=-.3;}
  break;
 case 'tiferet':
  reserve.userData.footprint={width:48,depth:54};
  break;
 case 'gevurah':
  for(const x of [-12,12]){block(x,9,-7,4,18,7);block(x,18.5,-7,5,1,8,k.bronze,false);}
  block(0,2,-12,20,4,2,k.mineral);for(const x of [-8,8])block(x,.8,9,3,1.6,12);
  block(0,.16,4,10,.16,10,k.mineral,false);
  break;
 case 'chesed':
  for(const x of [-12,12])for(const z of [-8,0,8])column(x,z,8,.5);
  for(const x of [-12,12])block(x,8.3,0,4,.6,24,k.stone,false);
  for(const z of [-9,9])block(0,8.3,z,26,.6,2,k.bronze,false);
  for(const x of [-8,8])block(x,.6,5,5,1.2,2);
  break;
 case 'binah':
  for(const x of [-17,-11,-5,5,11,17])column(x,-8,19,.85);
  block(0,20,-8,38,2,14);block(0,21.3,-8,40,.5,16,k.bronze,false);
  for(const x of [-18,18])block(x,9,-13,3,18,8,k.mineral);
  block(0,10,-17,33,20,1.2,k.mineral);
  const arch=hoop(ax,12,az-7,6,k.stone,.65,Math.PI);arch.rotation.z=0;
  for(const x of [-6,6])column(x,-7,12,.65);
  reserve.userData.footprint={width:32,depth:14};
  break;
 case 'chokhmah':
  for(let j=0;j<3;j++){const a=hoop(ax+j*4-4,10+j*3,az-5,10,k.bronze,.3);a.rotation.set(.25*j,.5*j,.4*j);}
  for(const x of [-12,12]){const fin=block(x,6,-8,2,12,6,k.stone);fin.rotation.z=x>0?-.2:.3;}
  circle(ax+7,az+8,6,k.glass,.065);
  break;
 case 'keter':
  const crown=hoop(ax,12,az-4,12,k.light,.12);crown.rotation.y=.25;crown.userData.worldPortal=true;
  for(const x of [-13,13])column(x,-4,12,.2,k.bronze);
  circle(ax,az+4,13,k.stone,.065);break;
 }
 // Orient each facade toward the central plaza so its approach enters through the open court.
 const landmark=new T.Group();landmark.name=`${i.names.en} · landmark exterior`;landmark.position.set(ax,0,az);landmark.rotation.y=Math.atan2(-ax,-az);
 const structures=group.children.slice(firstStructure);for(const o of structures){o.position.x-=ax;o.position.z-=az;landmark.add(o);}
 reserve.position.x-=ax;reserve.position.z-=az;landmark.add(reserve);group.add(landmark);
 if(i.id==='yesod')for(const a of stations){const len=Math.hypot(a[0]!,a[1]!),nx=a[1]!/len,nz=-a[0]!/len,o=object(k.block,k.light,a[0]!/2+nx*2.3,.11,a[1]!/2+nz*2.3,.08,.03,len);o.rotation.y=Math.atan2(a[0]!,a[1]!);}
 // An overlook on every station approach provides a deliberate sightline to its neighbor.
 for(const a of stations){const len=Math.hypot(a[0]!,a[1]!),x=a[0]!*.70,z=a[1]!*.70;circle(x,z,5,k.stone);const rim=hoop(x,.12,z,4.4,k.bronze,.045);rim.rotation.x=Math.PI/2;}
 // Batch the garden canopy and stems per island; keep the radial circulation fan clear.
 const lush=i.id==='chesed'?22:i.id==='keter'?0:i.id==='tiferet'?18:8;
 const plants: T.Matrix4[]=[],stems:T.Matrix4[]=[],flowers:T.Matrix4[]=[],dummy=new T.Object3D();
 for(let j=0;j<lush;j++){
  const a=j*2.39996,x=Math.cos(a)*i.radius*(.55+(j%3)*.06),z=Math.sin(a)*i.radius*(.55+(j%3)*.06)*i.stretch;
  if(clearance(x,z)<6||Math.hypot(x-ax,z-az)<23)continue;
  const h=i.id==='chesed'?5:i.id==='tiferet'?3.2+(j%4)*.65:3.3;
  if(i.id==='tiferet'){
   for(let c=0;c<4;c++){const angle=c*2.4+j,spread=c===0?0:1.1;dummy.position.set(x+Math.cos(angle)*spread,h+(c%2)*.6,z+Math.sin(angle)*spread);dummy.scale.set(1.6+(j%2)*.3,h*(c%2?.28:.34),1.45);dummy.rotation.set(.1*c,angle,.12*Math.sin(angle));dummy.updateMatrix();plants.push(dummy.matrix.clone());}dummy.rotation.set(0,0,0);
  }else{dummy.position.set(x,h,z);dummy.scale.set(2.8,h*.55,2.8);dummy.updateMatrix();plants.push(dummy.matrix.clone());}
  dummy.position.set(x,h*.4,z);dummy.scale.set(.24,h*.8,.24);dummy.updateMatrix();stems.push(dummy.matrix.clone());
  dummy.position.set(x+3,.45,z);dummy.scale.set(i.id==='tiferet'?.85:1.8,.5,i.id==='tiferet'?.7:1.2);dummy.updateMatrix();flowers.push(dummy.matrix.clone());
 }
 for(const [geometry,material,matrices] of [[k.leaf,k.foliage,plants],[k.disc,k.bronze,stems],[k.leaf,k.flower,flowers]] as const){if(!matrices.length)continue;const batch=new T.InstancedMesh(geometry,material,matrices.length);matrices.forEach((m,j)=>batch.setMatrixAt(j,m));batch.userData.noCollision=true;detail.add(batch);}
 const home=i.id==='tiferet'?createHarmonyHome(landmark):undefined;
 return {solids,landmark:[ax,az] as const,reserve,home};
}

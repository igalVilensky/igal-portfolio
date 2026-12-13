import * as THREE from 'three';
// Geometry adapted from the supplied Family Fridge reference; host owns all interactions.
function createSurface(d){return{id:d.id,node:d.node,y:d.y,min:d.min,max:d.max,requiresOpen:!!d.requiresOpen,items:new Set()};}
export function createFridgeModel(){
const W=.7,H=1.9,D=.68,T=.04;
const root=new THREE.Group();root.name='Fridge';
const geoms=new Set(),mats=new Map(),gc=new Map();
const mat=(c,o,ph)=>{const k=c+(ph?'p':'l')+JSON.stringify(o||{});let m=mats.get(k);if(!m){m=new(ph?THREE.MeshPhongMaterial:THREE.MeshLambertMaterial)(Object.assign({color:c},o));mats.set(k,m);}return m;};
const G=(k,f)=>{let x=gc.get(k);if(!x){x=f();gc.set(k,x);geoms.add(x);}return x;};
const unit=G('u',()=>new THREE.BoxGeometry(1,1,1));
const box=(p,w,h,d,x,y,z,m)=>{const e=new THREE.Mesh(unit,m);e.scale.set(w,h,d);e.position.set(x,y,z);p.add(e);return e;};
const cyl=(p,rt,rb,h,s,x,y,z,m)=>{const e=new THREE.Mesh(G('c'+[rt,rb,h,s],()=>new THREE.CylinderGeometry(rt,rb,h,s)),m);e.position.set(x,y,z);p.add(e);return e;};
const sph=(p,sx,sy,sz,x,y,z,m)=>{const e=new THREE.Mesh(G('s',()=>new THREE.SphereGeometry(1,10,8)),m);e.scale.set(sx,sy,sz);e.position.set(x,y,z);p.add(e);return e;};
function slab(w,h,d,r,b){const s=new THREE.Shape(),a=w-2*b,c=h-2*b,x=-a/2,y=-c/2;
s.moveTo(x+r,y);s.lineTo(x+a-r,y);s.quadraticCurveTo(x+a,y,x+a,y+r);s.lineTo(x+a,y+c-r);s.quadraticCurveTo(x+a,y+c,x+a-r,y+c);s.lineTo(x+r,y+c);s.quadraticCurveTo(x,y+c,x,y+c-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
const e=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:4});e.translate(0,0,-(d-2*b)/2);geoms.add(e);return e;}

/* --- cabinet --- */
const ext=mat(0xf0ebe0),inn=mat(0xfdfaf2,{emissive:0xffe8c4,emissiveIntensity:0}),dark=mat(0x4a4038);
const bh=H-.04,by=.04+bh/2;
box(root,T,bh,D,-W/2+T/2,by,0,ext);
box(root,T,bh,D,W/2-T/2,by,0,ext);
box(root,W-2*T,bh,T,0,by,-D/2+T/2,ext);
box(root,W,T,D,0,H-T/2,0,ext);
box(root,W,T,D,0,.04+T/2,0,ext);
box(root,W-.06,.04,D-.06,0,.02,0,dark);
const stripMat=new THREE.MeshBasicMaterial({color:0xffffff});mats.set('strip',stripMat);
const strip=box(root,.4,.012,.06,0,H-T-.006,.2,stripMat);strip.visible=false; /* emissive "LED", no real light */

/* --- door (hinge on left edge, swings outward) --- */
const pivot=new THREE.Group();pivot.name='FridgeHinge';pivot.position.set(-W/2,0,D/2);root.add(pivot);
const dm=new THREE.Mesh(slab(W,H-.07,.07,.03,.012),ext);dm.position.set(W/2,.965,.035);pivot.add(dm);
box(pivot,W-.05,H-.2,.012,W/2,.965,-.006,inn);
const chrome=mat(0xcfd2d6,{shininess:90,specular:0xffffff},true);
const hw=[dm];[.85,1.35].forEach(y=>hw.push(box(pivot,.02,.02,.04,W-.07,y,.09,chrome)));
hw.push(cyl(pivot,.013,.013,.7,10,W-.07,1.1,.115,chrome));hw.forEach(m=>m.userData.fridgeDoor=true);
const bins=new THREE.Group();pivot.add(bins);

// Separate thin liners avoid six material-group draw calls per cabinet box.
const cabinetLiners=[
 box(root,.002,bh,D-2*T,-W/2+T+.001,by,0,inn),
 box(root,.002,bh,D-2*T,W/2-T-.001,by,0,inn),
 box(root,W-2*T,bh,.002,0,by,-D/2+T+.001,inn),
 box(root,W-2*T,.002,D-2*T,0,H-T-.001,0,inn),
 box(root,W-2*T,.002,D-2*T,0,.04+T+.001,0,inn)
];cabinetLiners.forEach(o=>o.visible=false);
const interiorStart=new Set(root.children);
/* --- support surfaces --- */
const surfaces=new Map(),S=s=>{surfaces.set(s.id,s);return s;};
const glass=mat(0xcfe8ee),white=mat(0xffffff),green=mat(0xbfe3c4);
[.42,.78,1.14,1.5].forEach((y,i)=>{const s=S(createSurface({id:'shelf.'+i,node:root,y,min:[-.29,-.28],max:[.29,.22],requiresOpen:true}));
box(root,.6,.012,.52,0,y-.006,-.03,glass).userData.surface=s;box(root,.6,.025,.012,0,y+.005,.23,white);});
[-.155,.155].forEach((xc,i)=>{const s=S(createSurface({id:'drawer.'+i,node:root,y:.115,min:[xc-.13,-.28],max:[xc+.13,.2],requiresOpen:true}));
box(root,.29,.01,.52,xc,.11,-.04,green).userData.surface=s;
box(root,.012,.2,.52,xc-.139,.205,-.04,green);box(root,.012,.2,.52,xc+.139,.205,-.04,green);
box(root,.29,.2,.012,xc,.205,-.3,green);box(root,.29,.12,.014,xc,.165,.22,green);});
const bm=mat(0xdff0f3);
[.55,.95,1.35].forEach((y,i)=>{const s=S(createSurface({id:'door.'+i,node:bins,y,min:[.04,-.16],max:[.66,-.012],requiresOpen:true}));
box(bins,.62,.012,.16,W/2,y-.006,-.086,bm).userData.surface=s;box(bins,.62,.07,.01,W/2,y+.035,-.166,bm);});

const storageMeshes=[];root.traverse(o=>{if(o.isMesh&&(!interiorStart.has(o)&&o.parent===root||o.parent===bins))storageMeshes.push(o);});storageMeshes.forEach(o=>o.visible=false);
/* --- food models (origin = bottom centre) --- */
function build(k){const f=new THREE.Group(),L=(c,o)=>mat(c,o);
switch(k){
case'milk':box(f,.07,.17,.07,0,.085,0,L(0xfafafa));box(f,.072,.06,.072,0,.075,0,L(0x3b7dd8));box(f,.07,.022,.04,0,.181,0,L(0x3b7dd8));break;
case'juice':cyl(f,.033,.036,.16,12,0,.08,0,L(0xf39a1c));cyl(f,.0365,.0365,.05,12,0,.08,0,L(0xffffff));cyl(f,.012,.024,.035,10,0,.1775,0,L(0xf39a1c));cyl(f,.014,.014,.014,10,0,.2,0,L(0x4caf50));break;
case'water':{const gl=L(0x8fd3f0),bl=L(0x2d7fd0);cyl(f,.028,.03,.19,12,0,.095,0,gl);cyl(f,.0305,.0305,.05,12,0,.1,0,bl);cyl(f,.012,.022,.03,10,0,.205,0,gl);cyl(f,.014,.014,.014,10,0,.227,0,bl);break;}
case'eggs':box(f,.2,.035,.08,0,.0175,0,L(0xb9a98f));[-.06,0,.06].forEach(x=>[-.02,.02].forEach(z=>sph(f,.026,.036,.026,x,.055,z,L(0xf4e3c6))));break;
case'cheese':cyl(f,.06,.06,.04,3,0,.02,0,L(0xf6c445));sph(f,.01,.01,.01,.01,.04,.01,L(0xd9a526));sph(f,.01,.01,.01,-.02,.04,-.005,L(0xd9a526));break;
case'butter':box(f,.1,.036,.05,0,.018,0,L(0xfbe9a0));box(f,.04,.038,.052,0,.019,0,L(0xffffff));break;
case'apple':sph(f,.04,.036,.04,0,.036,0,L(0xc72a25));cyl(f,.0025,.0025,.015,5,0,.077,0,L(0x5a3a1c));box(f,.02,.002,.01,.01,.08,0,L(0x4a9e3a));break;
case'tomato':sph(f,.043,.035,.043,0,.035,0,L(0xe23a2b));cyl(f,.02,.02,.004,6,0,.07,0,L(0x3f8f35));cyl(f,.003,.003,.01,5,0,.074,0,L(0x3f8f35));break;
case'cucumber':{const c=new THREE.Group();cyl(c,.02,.02,.2,10,0,0,0,L(0x3a8a2c));c.position.y=.02;c.rotation.z=Math.PI/2;f.add(c);break;}
case'yogurt':cyl(f,.034,.027,.07,12,0,.035,0,L(0xffffff));cyl(f,.0305,.0285,.032,12,0,.04,0,L(0xf08ab4));cyl(f,.035,.035,.008,12,0,.074,0,L(0xf08ab4));break;
case'catfood':{const o=L(0xf08a24);cyl(f,.05,.046,.07,14,0,.035,0,L(0x2f9e98));cyl(f,.0505,.0475,.026,14,0,.035,0,L(0xffffff));cyl(f,.052,.052,.012,14,0,.076,0,o);
[-.022,.022].forEach(x=>{cyl(f,0,.013,.028,3,x,.096,0,o);sph(f,.005,.005,.003,x*.65,.045,.0495,L(0x222222));});sph(f,.005,.004,.003,0,.036,.0495,L(0xf08ab4));break;}}
return f;}
const DEFS=[['milk','Milk',.04,'door.1',.22,-.055,'food.milk'],['water','Water bottle',.035,'door.1',.48,-.055,'food.water'],['juice','Orange juice',.04,'door.2',.2,-.055,'food.juice'],
['cheese','Cheese',.065,'shelf.3',-.18,0,'food.cheese'],['butter','Butter',.055,'shelf.3',.02,-.08,'food.butter'],['yogurt','Yogurt',.036,'shelf.3',.2,.06,'food.yogurt.1'],['yogurt','Yogurt',.036,'shelf.3',.2,-.08,'food.yogurt.2'],
['eggs','Eggs',.1,'shelf.2',-.12,0,'food.eggs'],['apple','Apple',.04,'shelf.2',.12,-.06,'food.apple.1'],['apple','Apple',.04,'shelf.2',.2,.08,'food.apple.2'],
['catfood','Mango’s cat food',.05,'shelf.1',-.18,.14,'food.catfood'],['tomato','Tomato',.043,'drawer.0',-.2,.14,'food.tomato.1'],['tomato','Tomato',.043,'drawer.0',-.1,.14,'food.tomato.2'],['cucumber','Cucumber',.09,'drawer.1',.15,.10,'food.cucumber']];

// The host placement adapter owns support, overlap, persistence and registration.
const items=new Map();
DEFS.forEach(d=>{const mesh=build(d[0]);mesh.name=d[6];items.set(d[6],{id:d[6],kind:d[0],mesh,home:{surface:d[3],x:d[4],z:d[5]}});});
/* --- door animation (only runs while moving) --- */
const door={angle:0,target:0,max:1.55,speed:7,moving:false};
function setDoor(open){door.target=open?door.max:0;door.moving=true;}
function toggleDoor(){setDoor(door.target===0);}
function update(dt){if(!door.moving)return false;
const diff=door.target-door.angle,min=1.2*dt;let st=diff*(1-Math.exp(-door.speed*dt));
if(Math.abs(st)<min)st=Math.sign(diff)*Math.min(min,Math.abs(diff));door.angle+=st;
if(Math.abs(door.target-door.angle)<.002){door.angle=door.target;door.moving=false;}
pivot.rotation.y=-door.angle;inn.emissiveIntensity=.6*Math.min(1,door.angle/.35);strip.visible=door.angle>.02;stripMat.color.setScalar(Math.min(1,door.angle/.35));storageMeshes.forEach(o=>o.visible=door.angle>.02);cabinetLiners.forEach(o=>o.visible=door.angle>.02);
return true;}
function dispose(){root.removeFromParent();geoms.forEach(x=>x.dispose());mats.forEach(m=>m.dispose());items.clear();}
root.traverse(o=>{o.userData.noCollision=true;});
const meshes=[];root.traverse(o=>{if(o.isMesh)meshes.push(o);});
return {root,hinge:pivot,door,doorMesh:dm,surfaces,items,meshes,update,setDoor,toggleDoor,dispose};
}

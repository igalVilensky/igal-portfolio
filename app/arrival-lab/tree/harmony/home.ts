import {createTerrarium} from './terrarium';
import {surfaceTexture,standardMaterial} from '../visual-foundation';
import {createDomestic} from './domestic';
import {mechanismCopy} from './companion-copy';
import {createPlayground} from './playground';
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {homeRooms,homeCopy,photoAssets,personNames,upperHeight,stair,localSupport,insideRect,type PersonId,type Rect,homeDoorways,doorwayClearance,playerRadius,upperOutline,houseFlights,houseLevels,treadHeight,basementHeight,atticHeight,basementBounds,atticBounds,basementOpening,atticOpening,groundBounds,groundSlabRegions,atticSlabRegions,upperSurfaces} from './plan';
import type {Locale} from '../topology';

type Obstacle={bounds:T.Box3;mesh:T.Mesh};
export interface HomeTarget {id:string;kind:'photo'|'workspace'|'garden'|'game'|'blocks'|'curtains'|'mechanism';position:T.Vector3;person?:PersonId;status?:'loading'|'ready'|'unavailable';mesh:T.Object3D;}
export interface PhotoLoader {load:(url:string,onLoad:(texture:T.Texture)=>void,onError:()=>void)=>void;}
export function createHarmonyHome(parent:T.Object3D,options:{photoLoader?:PhotoLoader}={}){
 const root=new T.Group();root.name='Tiferet · House of Harmony';parent.add(root);
 const exterior=new T.Group(),interior=new T.Group();exterior.name='Harmony · permanent residential shell';interior.name='Harmony · stable interior';root.add(exterior,interior);interior.visible=false;
 const rooms=homeRooms(),geometry=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();
 const decorationBatches:T.InstancedMesh[]=[];
 const furniture:T.Mesh[]=[],mounts:{person:PersonId;roomId:string;frame:T.Group;wall:T.Mesh}[]=[];
 const slabBounds:T.Box3[]=[];
 const obstacles:Obstacle[]=[],supportMeshes:T.Mesh[]=[],targets:HomeTarget[]=[],photoFrames=new Map<PersonId,T.Group[]>();
 let disposed=false,active=false,loaded=false,blockState=0;
 const ownGeometry=<G extends T.BufferGeometry>(g:G)=>{geometry.add(g);return g;};
 const material=(color:string,roughness=.75,metalness=0)=>{const m=standardMaterial(color,roughness,metalness);materials.add(m);return m;};
 const stone=material('#eee5d5'),oak=material('#bd9872'),endgrain=material('#795b42'),bronze=material('#8b7150',.36,.65),cream=material('#f1e8d8'),sage=material('#81968a'),blue=material('#738a9b'),clay=material('#ba8d75'),ink=material('#29383b'),leaf=material('#60795e'),soil=material('#485244');
 const plaster=material('#f3eee4'),linen=material('#ddd5c5'),ochre=material('#c5a065');
 const glow=new T.MeshBasicMaterial({color:'#ffe6b5',toneMapped:false});materials.add(glow);
 const glass=new T.MeshStandardMaterial({color:'#b9d5d4',transparent:true,opacity:.16,roughness:.24,metalness:.05,depthWrite:false});materials.add(glass);
 // Deterministic, small CPU textures: no remote assets or browser-only canvas lifecycle.
 function surface(kind:'wood'|'weave'|'plaster',base:string,repeatX=1,repeatY=1){
  const t=surfaceTexture(kind,base,repeatX,repeatY);textures.add(t);return t;
 }
 function textured(m:T.MeshStandardMaterial,kind:'wood'|'weave'|'plaster',x=1,y=1){m.map=surface(kind,'#'+m.color.getHexString(),x,y);m.color.set('#ffffff');m.bumpMap=m.map.clone();m.bumpMap.colorSpace=T.NoColorSpace;textures.add(m.bumpMap);m.bumpScale=kind==='wood'?.018:.009;}
 textured(oak,'wood');textured(endgrain,'wood');textured(stone,'plaster',3,3);textured(plaster,'plaster',3,3);
 for(const m of [linen,sage,blue,clay,cream,ochre])textured(m,'weave',3,3);
 const floorOak=material('#c19b70',.72);textured(floorOak,'wood',9,18);
 const unit=ownGeometry(new T.BoxGeometry(1,1,1)),sphere=ownGeometry(new T.SphereGeometry(1,12,8)),disc=ownGeometry(new T.CylinderGeometry(1,1,1,24));
 function object(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,sx=1,sy=1,sz=1,p:T.Object3D=interior){const mesh=new T.Mesh(g,m);mesh.position.set(x,y,z);mesh.scale.set(sx,sy,sz);mesh.userData={home:true,noCollision:true};p.add(mesh);if(p===interior){mesh.userData.category='furniture';furniture.push(mesh);}return mesh;}
 function collider(mesh:T.Mesh){mesh.userData.noCollision=false;mesh.userData.room='harmony';mesh.updateMatrix();mesh.geometry.computeBoundingBox();const bounds=mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrix);obstacles.push({bounds,mesh});return mesh;}
 function box(w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material=stone,solid=false,p:T.Object3D=interior){const mesh=object(unit,m,x,y,z,w,h,d,p);if(solid)collider(mesh);return mesh;}
 const roundedCache=new Map<string,T.BufferGeometry>();
 function round(w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material=oak,solid=false,p:T.Object3D=interior){const key=[w,h,d].join();let g=roundedCache.get(key);if(!g){g=ownGeometry(new RoundedBoxGeometry(w,h,d,2,Math.min(.16,w/5,h/3,d/5)));roundedCache.set(key,g);}const mesh=object(g,m,x,y,z,1,1,1,p);if(solid)collider(mesh);return mesh;}
 function floor(w:number,d:number,x:number,z:number,y:number){const mesh=box(w,.24,d,x,y-.12,z,floorOak,false,exterior);mesh.userData.noCollision=false;mesh.userData.room='harmony';mesh.userData.structuralLayer=y===0?'ground-floor':'upper-floor';supportMeshes.push(mesh);return mesh;}
 function rail(x:number,z:number,w:number,d:number,y:number){box(w,1.05,d,x,y+.525,z,glass,true,exterior);box(w,.055,d,x,y+1.07,z,bronze,false,exterior);}
 function wall(w:number,d:number,x:number,z:number,y:number,h=3.96,m:T.Material=stone){return box(w,h,d,x,y+h/2,z,m,true,exterior);}
 function doorWall(x1:number,x2:number,z:number,y:number,doorX:number,width=2.2){
  const a=doorX-width/2,b=doorX+width/2;
  if(a>x1)wall(a-x1,.24,(x1+a)/2,z,y);if(x2>b)wall(x2-b,.24,(x2+b)/2,z,y);
  box(width,1.06,.24,doorX,y+3.43,z,stone,true,exterior);
  for(const x of [a,b])box(.10,2.9,.34,x,y+1.45,z,oak,true,exterior);
  box(width+.2,.10,.34,doorX,y+2.92,z,oak,false,exterior);
 }
 // M5: static opaque treatments, built in window-local coordinates (X along glass,
 // Z toward the room). No update, collision, light or transparency owner.
 const windowTreatments=new T.Group();windowTreatments.name='Harmony · window treatments';exterior.add(windowTreatments);
 const treatmentWindows:{room:string;x:number;z:number;y:number;width:number;sill:number;head:number;side:boolean;style:string}[]=[];
 type Motor={value:number;velocity:number;target:number;moving:boolean};
 const curtains=new Map<string,{closed:boolean;panels:T.Group[];fill?:T.PointLight;brightness:number;motor:Motor}>();
 function motor(value:number):Motor{return {value,velocity:0,target:value,moving:false};}
 // Critically damped finite jobs share the world's frame; reversals preserve velocity.
 function stepMotor(m:Motor,dt:number,frequency=4){if(!m.moving)return false;const t=T.MathUtils.clamp(dt,0,.05),error=m.value-m.target,c=m.velocity+frequency*error,e=Math.exp(-frequency*t);m.value=m.target+(error+c*t)*e;m.velocity=(m.velocity-frequency*c*t)*e;if(Math.abs(m.value-m.target)<.0002&&Math.abs(m.velocity)<.0005){m.value=m.target;m.velocity=0;m.moving=false;}return true;}
 const hinged:{id:string;group:T.Group;leaf:T.Mesh;motor:Motor;open:boolean;width:number;sign:number}[]=[];
 function hingedDoor(id:string,x:number,z:number,width:number,height:number,y:number,sign:number,open=false,p:T.Object3D=exterior){
  const group=new T.Group();group.position.set(x,y,z);group.name=id;group.userData.noCollision=true;p.add(group);
  const leaf=box(width,height,.08,width/2,height/2,0,endgrain,false,group);leaf.name=id+' · oak leaf';
  for(const dx of [.09,width-.09])box(.055,height-.18,.025,dx,height/2,.055,oak,false,group);
  for(const dy of [.13,height-.13])box(width-.15,.065,.025,width/2,dy,.055,oak,false,group);
  for(const side of [-1,1])box(.12,.06,.10,width-.18,height*.46,side*.08,bronze,false,group);
  const state={id,group,leaf,motor:motor(open?sign*Math.PI/2:0),open,width,sign};group.rotation.y=state.motor.value;hinged.push(state);
  const position=new T.Vector3(x+width/2,y+height/2,z);targets.push({id,kind:'mechanism',mesh:group,position});return state;
 }
 function mechanismBlocks(x:number,y:number,z:number,doors=hinged){return doors.some(d=>{if(y+1.92<d.group.position.y||y+.18>d.group.position.y+d.leaf.scale.y)return false;const dx=x-d.group.position.x,dz=z-d.group.position.z,c=Math.cos(d.group.rotation.y),s=Math.sin(d.group.rotation.y),lx=dx*c-dz*s,lz=dx*s+dz*c;return lx> -playerRadius&&lx<d.width+playerRadius&&Math.abs(lz)<.04+playerRadius;});}
 function updateMechanisms(dt:number,player?:T.Vector3){
  if(disposed)return;
  for(const state of curtains.values())if(stepMotor(state.motor,dt)){
   const fraction=.25+.75*state.motor.value;
   for(const panel of state.panels){const blind=panel.children[0] as T.Mesh,g=blind.geometry,a=g.getAttribute('position'),uv=g.getAttribute('uv'),h=blind.userData.height,span=blind.userData.span;
    for(let i=0;i<a.count;i++){const bottom=i>=a.count/2;a.setY(i,bottom?-h*fraction:0);uv.setXY(i,uv.getX(i),(bottom?0:h*fraction)/.65);}a.needsUpdate=true;uv.needsUpdate=true;g.computeBoundingSphere();}
   if(state.fill)state.fill.intensity=state.brightness*(1-.65*state.motor.value);
  }
  const q=player?toLocal(player):undefined;
  for(const d of hinged)if(d.motor.moving){const old=d.group.rotation.y,oldValue=d.motor.value,oldVelocity=d.motor.velocity;stepMotor(d.motor,dt,7);d.group.rotation.y=d.motor.value;
   // Pause rather than sweep a moving leaf through the visitor, from either side.
   if(q&&mechanismBlocks(q.x,q.y-1.65,q.z,[d])){d.group.rotation.y=old;d.motor.value=oldValue;d.motor.velocity=oldVelocity;d.motor.moving=true;}
  }
 }
 const treatmentParts=new Map<T.Material,T.BufferGeometry[]>();
 const treatmentFabric=new Map<string,T.MeshStandardMaterial>();
 function fabric(color:string,pattern='weave'){
  const key=color+pattern;let m=treatmentFabric.get(key);if(m)return m;
  m=material(color,.94);m.side=T.DoubleSide;
  // Small deterministic woven color map; motifs repeat with the fabric UVs.
  const size=128,data=new Uint8Array(size*size*4),base=new T.Color(color).getRGB(new T.Color(),T.SRGBColorSpace),gold=new T.Color('#d7b35c').getRGB(new T.Color(),T.SRGBColorSpace);
  const carInk=new T.Color('#243b48').getRGB(new T.Color(),T.SRGBColorSpace);
  for(let py=0;py<size;py++)for(let px=0;px<size;px++){
   const x=(px%64)/64,y=pattern==='cars'?1-(py%64)/64:(py%64)/64,dx=x-.5,dy=y-.48;
   let motif=false,carDetail=false;
   if(pattern==='cipher'){
    const triangle=y>.16&&y<.78&&(Math.abs(Math.abs(dx)-(.78-y)*.48)<.025||y>.745&&Math.abs(dx)<.3);
    const eye=Math.abs((dx/.13)**2+(dy/.065)**2-1)<.25||Math.abs(dx)<.018&&Math.abs(dy)<.06;
    motif=triangle||eye||(Math.abs(dx)<.018&&y>.09&&y<.14);
   }else if(pattern==='cars'){
    const wheels=Math.hypot(dx-.21,y-.62)<.065||Math.hypot(dx+.21,y-.62)<.065;
    motif=(y>.42&&y<.60&&Math.abs(dx)<.32)||(y>.29&&y<.43&&Math.abs(dx)<.20)||wheels;
    carDetail=wheels||(y>.32&&y<.42&&Math.abs(dx)<.16&&Math.abs(dx)>.018);
   }else if(pattern==='confetti'){
    motif=(Math.abs(dx)+Math.abs(dy)<.19)||(x<.13&&y>.74&&y<.81);
   }else if(pattern==='petals'){
    const r=Math.hypot(dx,dy),angle=Math.atan2(dy,dx);
    motif=Math.abs(r-(.14+.055*Math.cos(angle*5)))<.025||Math.abs(dx+.28)<.012&&y>.6;
   }else if(pattern==='stripe')motif=px%32<3;
   const weave=1+(((px%3===0?1:0)+(py%3===0?1:0))-.7)*.035;
   const c=carDetail?carInk:motif?gold:base,i=(py*size+px)*4;data[i]=Math.min(255,c.r*255*weave);data[i+1]=Math.min(255,c.g*255*weave);data[i+2]=Math.min(255,c.b*255*weave);data[i+3]=255;
  }
  const map=new T.DataTexture(data,size,size);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=2;map.needsUpdate=true;textures.add(map);m.map=map;if(pattern==='cipher'){m.emissiveMap=map;m.emissive.set('#ffe5a0');m.emissiveIntensity=.32;}m.color.set('#ffffff');treatmentFabric.set(key,m);return m;
 }
 function treatmentPart(g:T.BufferGeometry,m:T.Material,frame:T.Matrix4){g.applyMatrix4(frame);const parts=treatmentParts.get(m)||[];parts.push(g);treatmentParts.set(m,parts);}
 function dressWindow(room:string,x:number,z:number,width:number,y:number,side=false,sill=.85,head=3.5,override?:string){
  const styles:Record<string,[string,string,string]>={
   family:['curtain','#d8c6ab','weave'],reflection:['curtain','#c4b8aa','weave'],
   'shared-bedroom':['curtain','#baa69e','weave'],igal:['venetian','#a88860','weave'],
   nataniel:['roman','#263b59','cipher'],adriel:['roman','#6faaa2','cars'],
   amelia:['curtain','#a7b3bd','petals'],play:['roman','#b6c4a4','confetti'],
   bath:['roller','#e1dccc','weave'],washroom:['roller','#c6d3cc','weave'],
   courtyard:['roman','#c6bea6','stripe'],hall:['roman','#c6bea6','stripe'],loft:['roller','#c6b997','weave']};
  const [chosen,color,pattern]=styles[room]||styles.hall!,style=override||(sill>2&&chosen==='curtain'?'roman':chosen);
  treatmentWindows.push({room,x,z,y,width,sill,head,side,style});
  const inward=side?(x===-4?-1:x===4?1:x<0?1:-1):(room==='loft'&&z===3?1:z===-5?-1:z<0?1:-1);
  const frame=new T.Matrix4().makeBasis(new T.Vector3(side?0:inward,0,side?-inward:0),new T.Vector3(0,1,0),new T.Vector3(side?inward:0,0,side?0:inward));frame.setPosition(x,y,z);
  const cloth=style==='venetian'?oak:fabric(color,pattern),wood=style==='venetian'?oak:bronze;
  function piece(w:number,h:number,d:number,px:number,py:number,pz:number,m:T.Material){const g=new T.BoxGeometry(w,h,d);g.translate(px,py,pz);treatmentPart(g,m,frame);}
  // Mounts stay inside the existing reveal and do not bridge partition walls.
  const span=width-.26,top=head+.12;
  const interactive=room==='nataniel'||room==='adriel';
  if(interactive){
   let state=curtains.get(room);if(!state){state={closed:false,panels:[],brightness:7,motor:motor(0)};curtains.set(room,state);}
   const panel=new T.Group();panel.name=room+' · adjustable blind';panel.matrix.copy(frame);panel.matrixAutoUpdate=false;windowTreatments.add(panel);
   const fabricGroup=new T.Group();fabricGroup.position.y=head;panel.add(fabricGroup);state.panels.push(fabricGroup);
   const h=head-sill-.07,g=ownGeometry(new T.PlaneGeometry(span,h,12,1)),a=g.getAttribute('position');
   for(let i=0;i<a.count;i++)a.setXYZ(i,a.getX(i),a.getY(i)-h/2,.11+Math.cos(i*Math.PI/3)*.018);const uv=g.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*span/.65,uv.getY(i)*h/.65);g.computeVertexNormals();
   // Vertex UVs reveal fabric at its authored scale; motifs never stretch or flip.
   const blind=new T.Mesh(g,cloth);blind.userData={home:true,noCollision:true};blind.userData.height=h;blind.userData.span=span;fabricGroup.add(blind);
   for(let i=0;i<a.count;i++){const bottom=i>=a.count/2;a.setY(i,bottom?-h*.25:0);uv.setY(i,(bottom?0:h*.25)/.65);}g.computeBoundingSphere();
   piece(span,.065,.065,0,top,.26,wood);return;
  }
  piece(span,.065,.065,0,top,.26,wood);
  for(const end of [-1,1])piece(.07,.12,.17,end*(span/2-.08),top,.23,bronze);
  function folded(w:number,h:number,px:number,py:number,depth:number,folds:number){
   const g=new T.PlaneGeometry(w,h,folds*8,1),p=g.getAttribute('position'),uv=g.getAttribute('uv');
   for(let i=0;i<p.count;i++){const u=uv.getX(i);p.setXYZ(i,p.getX(i)+px,p.getY(i)+py,depth+Math.cos(u*Math.PI*2*folds)*(style==='curtain'?.045:style==='roller'?.004:.025));uv.setXY(i,u*w/.65,uv.getY(i)*h/.65);}
   g.computeVertexNormals();treatmentPart(g,cloth,frame);
  }
  if(style==='curtain'){
   // Side panels leave most glazing open. Raised hems clear perimeter shelving.
   const panel=Math.min(.8,span*.2),bottom=room==='amelia'||room==='play'?1.25:.25,h=top-bottom-.07;
   for(const end of [-1,1]){const px=end*(span/2-panel/2);folded(panel,h,px,bottom+h/2,.27,4);piece(panel,.045,.1,px,bottom+.035,.27,cloth);for(let loop=0;loop<4;loop++)piece(.035,.13,.06,px-panel/2+(loop+.5)*panel/4,top-.045,.27,cloth);}
  }else if(style==='venetian'){
   // Fixed open upper slats: daylight and view remain available below.
   for(let j=0;j<7;j++)piece(span,.045,.14,0,head-.09-j*.12,.25,wood);
   for(const end of [-1,1])piece(.022,.86,.025,end*span*.32,head-.43,.33,bronze);
  }else{
   const h=style==='roller'&&sill>2?head-sill-.07:Math.min(.76,(head-sill)*.42);
   folded(span,h,0,head-h/2,room==='nataniel'?.11:.25,Math.max(3,Math.round(span*2)));
   piece(span,.055,.10,0,head-h,room==='nataniel'?.11:.26,cloth);
   if(style==='roman')for(let j=1;j<=3;j++)piece(span,.045,.11,0,head-h+j*.13,room==='nataniel'?.11:.26,cloth);
  }
 }
 function dressWall(x:number,z:number,w:number,y:number,side:boolean,privateRoom:boolean){
  // Intersect the actual glazing span with actual room bounds. Long side windows
  // cross partitions and must not receive a single house-wide curtain rod.
  const axis=side?z:x,lo=axis-w/2,hi=axis+w/2;
  const inward=side?(x===-4?-1:x===4?1:x<0?1:-1):(z===-5?-1:z<0?1:-1);
  const level=y===0?0:1,cuts=[lo,hi];
  if(side)for(const r of rooms.filter(r=>r.level===level&&x+inward*.45>r.bounds[0]&&x+inward*.45<r.bounds[1]))for(const cut of [r.bounds[2],r.bounds[3]])if(cut>lo&&cut<hi&&!cuts.includes(cut))cuts.push(cut);
  cuts.sort((a,b)=>a-b);
  for(let j=0;j<cuts.length-1;j++){
   const a=cuts[j]!,b=cuts[j+1]!,mid=(a+b)/2;
   const ix=side?x+inward*.45:mid,iz=side?mid:z+inward*.45;
   const room=rooms.find(r=>r.level===(y===0?0:1)&&insideRect(ix,iz,r.bounds))?.id||(privateRoom?'courtyard':'hall');
   const blind=privateRoom||['igal','nataniel','adriel','play','hall','courtyard','bath','washroom'].includes(room);
   const bays=blind?Math.ceil((b-a)/3):1;
   for(let bay=0;bay<bays;bay++){const center=a+(bay+.5)*(b-a)/bays;dressWindow(room,side?x:center,side?center:z,(b-a)/bays,y,side,privateRoom?2.25:.85);}
  }
 }
 function finishTreatments(){
  windowTreatments.userData.windows=treatmentWindows;
  for(const [m,parts] of treatmentParts){const g=ownGeometry(mergeGeometries(parts));parts.forEach(p=>p.dispose());const mesh=new T.Mesh(g,m);mesh.name='Harmony · batched static window fabric and fittings';mesh.userData={home:true,noCollision:true};windowTreatments.add(mesh);}
  treatmentParts.clear();treatmentFabric.clear();
 }

 function windowWall(x:number,z:number,w:number,y:number,side=false,privateRoom=false){
  const dims=(width:number,height:number,depth:number,yy:number,mat:T.Material,solid=true)=>box(side?depth:width,height,side?width:depth,x,y+yy,z,mat,solid,exterior);
  const sill=privateRoom?2.25:.85,head=3.5;dims(w,sill,.3,sill/2,stone);dims(w,3.96-head,.3,(3.96+head)/2,stone);dims(w,head-sill,.075,(head+sill)/2,glass);
  for(let j=0;j<=Math.ceil(w/3);j++){const offset=-w/2+j*w/Math.ceil(w/3);box(side?.13:.07,head-sill,side?.07:.13,x+(side?0:offset),y+(head+sill)/2,z+(side?offset:0),bronze,false,exterior);}
  dims(w,.08,.37,sill+.01,oak,false);dims(w,.08,.37,head+.01,oak,false);
  // Recessed reveals; treatments use these exact glazing dimensions.
  for(const off of [-w/2,w/2])box(side?.38:.12,head-sill+.12,side?.12:.38,x+(side?0:off),y+(head+sill)/2,z+(side?off:0),oak,false,exterior);
  dressWall(x,z,w,y,side,privateRoom);
 }
 function roundedSlab(w:number,d:number,x:number,z:number,y:number,m:T.Material,h=.22,hole=false){
  const s=new T.Shape(),r=2,x0=-w/2,x1=w/2,z0=-d/2,z1=d/2;
  s.moveTo(x0+r,z0);s.lineTo(x1-r,z0);s.quadraticCurveTo(x1,z0,x1,z0+r);s.lineTo(x1,z1-r);s.quadraticCurveTo(x1,z1,x1-r,z1);s.lineTo(x0+r,z1);s.quadraticCurveTo(x0,z1,x0,z1-r);s.lineTo(x0,z0+r);s.quadraticCurveTo(x0,z0,x0+r,z0);
  if(hole){const opening=new T.Path();opening.moveTo(-1.4,-3);opening.lineTo(-1.4,3);opening.lineTo(1.4,3);opening.lineTo(1.4,-3);opening.closePath();s.holes.push(opening);}
  const g=ownGeometry(new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:10}));g.rotateX(Math.PI/2);const mesh=object(g,m,x,y,z,1,1,1,exterior);return mesh;
 }
 // Preserve the existing courtyard wings and sculptural stair; remove overlapping floor skins.
 function slab(shape:T.Shape,y:number,depth:number,name:string,regions:readonly Rect[]=[]){
  const g=ownGeometry(new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:12}));g.rotateX(Math.PI/2);
  // Only the upward floor cap is oak; the underside and edges are calm pale plaster.
  const uv=g.getAttribute('uv'),positions=g.getAttribute('position');for(let i=0;i<uv.count;i++)uv.setXY(i,(positions.getX(i)+18)/36,(positions.getZ(i)+14)/28);
  const normals=g.getAttribute('normal');g.clearGroups();let start=0,last=-1;
  for(let n=0;n<normals.count;n+=3){const index=name!=='roof'&&normals.getY(n)>.9?0:1;if(index!==last){if(n>0)g.addGroup(start,n-start,last);start=n;last=index;}}g.addGroup(start,normals.count-start,last);
  const mesh=new T.Mesh(g,[floorOak,plaster]);mesh.position.y=y;mesh.name=`Harmony · ${name}`;mesh.userData={home:true,noCollision:false,room:'harmony',structuralLayer:name};exterior.add(mesh);
  for(const [x0,x1,z0,z1] of regions)slabBounds.push(new T.Box3(new T.Vector3(x0,y-depth,z0),new T.Vector3(x1,y,z1)));
  if(name!=='roof')supportMeshes.push(mesh);return mesh;
 }
 function rectangle([x1,x2,z1,z2]:Rect){return [new T.Vector2(x1,z1),new T.Vector2(x1,z2),new T.Vector2(x2,z2),new T.Vector2(x2,z1)];}
 const groundShape=new T.Shape(rectangle(groundBounds));groundShape.holes.push(new T.Path(rectangle(basementOpening)));
 slab(groundShape,0,.24,'ground-floor',groundSlabRegions);
 slab(new T.Shape(rectangle(basementBounds)),basementHeight,.24,'basement-floor');

 const upperShape=new T.Shape();upperOutline.forEach(([x,z],j)=>j?upperShape.lineTo(x,z):upperShape.moveTo(x,z));upperShape.closePath();slab(upperShape,upperHeight,.24,'upper-floor',upperSurfaces);
 // Exterior paving abuts the floor and terrace; none passes underneath the residence.
 for(const [x,z,w,d] of [[-19.25,0,2.5,35],[0,15.75,36,3.5],[0,-15.75,36,3.5],[19.25,-9.75,2.5,15.5],[19.25,13.75,2.5,7.5]])box(w!,.12,d!,x!,-.06,z!,stone,false,exterior);
 for(const y of [0,upperHeight]){
  windowWall(-18,0,28,y,true);if(y>0)windowWall(18,0,28,y,true);
  wall(14,.3,-11,-14,y);
  // Bathrooms receive solid privacy walls and high clerestories, never full-height glass.
  windowWall(6.5,-14,5,y,false,true);wall(9,.3,13.5,-14,y);
  windowWall(-16,14,4,y);wall(5,.3,-11.5,14,y);windowWall(-6.5,14,5,y);wall(6,.3,7,14,y);windowWall(14,14,8,y);
  windowWall(-4,-9,10,y,true,true);windowWall(4,-9,10,y,true,true);
 }
 doorWall(-4,4,14,0,0,3.2);windowWall(0,14,8,upperHeight);
 doorWall(-4,4,-5,0,0,2.4);
 const rearDoor=hingedDoor('rear-door',-1.12,-5,2.24,2.78,0,-1,true);
 windowWall(0,-5,8,upperHeight);
 // Door geometry and protected approaches are generated from the same room graph.
 for(const d of homeDoorways){if(d.level<0||d.level>1||d.id==='guest-wc-door'||d.id==='entrance'||d.id==='courtyard'||d.id==='terrace')continue;const [x,z]=d.center,y=d.level*upperHeight;
  const ends=d.id.startsWith('north-west')||d.id.startsWith('south-west')?[-18,-4]:d.id.startsWith('north-east')?[9,18]:d.id.startsWith('south-east')?[4,18]:[4,9];
  doorWall(ends[0]!,ends[1]!,z,y,x,d.width);
 }
 for(const y of [0,upperHeight]){
  wall(.24,11,9,-8.5,y); // bedrooms / independent bathroom corridor
  wall(.24,11,-4,8.5,y);wall(.24,11,4,8.5,y);
 }
 // One continuous roof replaces four intersecting caps. Holes preserve the courtyard and skylight.
 const roofShape=new T.Shape(),hw=19.6,hd=15.8,r=2;
 roofShape.moveTo(-hw+r,-hd);roofShape.lineTo(hw-r,-hd);roofShape.quadraticCurveTo(hw,-hd,hw,-hd+r);roofShape.lineTo(hw,hd-r);roofShape.quadraticCurveTo(hw,hd,hw-r,hd);roofShape.lineTo(-hw+r,hd);roofShape.quadraticCurveTo(-hw,hd,-hw,hd-r);roofShape.lineTo(-hw,-hd+r);roofShape.quadraticCurveTo(-hw,-hd,-hw+r,-hd);
 roofShape.holes.push(new T.Path(rectangle([-4,4,-14.5,-5])));
 // One contour for the pavilion and its adjoining skylight. Intersecting holes
 // produce invalid cap triangles across the stairwell.
 const [atticLeft,atticRight,atticFront,atticBack]=atticBounds;
 const skylightRight=1.4,skylightFront=5,skylightBack=11;
 const roofOpening=[[atticLeft,atticFront],[atticLeft,atticBack],[atticRight,atticBack],
  [atticRight,skylightBack],[skylightRight,skylightBack],[skylightRight,skylightFront],
  [atticRight,skylightFront],[atticRight,atticFront]];
 roofShape.holes.push(new T.Path(roofOpening.map(([x,z])=>new T.Vector2(x,z))));
 const roof=slab(roofShape,8.42,.26,'roof');
 const edgeMaterial=new T.LineBasicMaterial({color:'#9e825d'});materials.add(edgeMaterial);const roofEdges=new T.LineSegments(ownGeometry(new T.EdgesGeometry(roof.geometry,25)),edgeMaterial);roofEdges.position.y=8.42;exterior.add(roofEdges);
 box(skylightRight-atticRight,.05,skylightBack-skylightFront,(atticRight+skylightRight)/2,8.44,(skylightFront+skylightBack)/2,glass,true,exterior);
 const [loftLeft,loftRight,loftStart,loftEnd]=atticOpening;
 const atticFloor=new T.Shape([[atticLeft,atticFront],[loftLeft,loftStart],[loftLeft,loftEnd],[loftRight,loftEnd],[loftRight,loftStart],[atticRight,atticFront],[atticRight,atticBack],[atticLeft,atticBack]].map(([x,z])=>new T.Vector2(x,z)));
 slab(atticFloor,atticHeight,.26,'attic-floor',atticSlabRegions);
 // Both additions use the same stair definitions as support and NPC path sampling.
 for(const flight of houseFlights.filter(f=>f.id!=='main')){
  const [x0,x1,z0,z1]=flight.bounds,width=x1-x0,tread=(z1-z0)/flight.steps;
  const rise=(flight.high-flight.low)/flight.steps;
  for(let j=0;j<flight.steps;j++){
   const z=z0+(j+.5)*tread,y=treadHeight(flight,z);
   box(width,rise+.04,tread,(x0+x1)/2,y-(rise+.04)/2,z,oak,false,exterior);
   for(const x of [x0-.06,x1+.06])box(.1,1.05,tread,x,y+.525,z,glass,true,exterior);
  }
  const upperZ=flight.ascendingZ?z1:z0;
  const lowerZ=flight.ascendingZ?z0:z1;
  for(const x of [x0-.06,x1+.06]){
   const handrail=box(.1,.065,Math.hypot(z1-z0,flight.high-flight.low),x,(flight.low+flight.high+rise)/2+1.05,(z0+z1)/2,bronze,false,exterior);
   handrail.rotation.x=(flight.ascendingZ?-1:1)*Math.atan2(flight.high-flight.low,z1-z0);
   rail(x,(upperZ+lowerZ)/2,.1,z1-z0,flight.high);
  }
  rail((x0+x1)/2,lowerZ,width,.1,flight.high);
 }
 for(const x of [-8,3])wall(.22,10.8,x,8.4,basementHeight,3.2);
 for(const z of [3,13.8])wall(11,.22,-2.5,z,basementHeight,3.2);
 // A raised timber pavilion forms a usable attic below a pitched standing-seam roof.
 for(const x of [-8,0])wall(.24,11,x,8.5,atticHeight,2.4,oak);
 for(const z of [3,14]){
  wall(8,.22,-4,z,atticHeight,1.05,oak);
  box(7.7,1.15,.095,-4,atticHeight+1.65,z,glass,true,exterior);
  for(const x of [-6.5,-4,-1.5])box(.13,1.3,.16,x,atticHeight+1.65,z,oak,false,exterior);
  for(const x of [-6.5,-4,-1.5])dressWindow('loft',x,z,2.3,atticHeight,false,1.075,2.225);
  const gable=new T.Shape([new T.Vector2(-8,0),new T.Vector2(-4,1.65),new T.Vector2(0,0)]);
  object(ownGeometry(new T.ExtrudeGeometry(gable,{depth:.2,bevelEnabled:false})),oak,0,atticHeight+2.25,z,1,1,1,exterior);
 }
 for(const side of [-1,1]){
  const panel=box(4.65,.18,12,-4+side*2.12,atticHeight+3.1,8.5,ink,false,exterior);panel.rotation.z=-side*Math.atan2(1.65,4);
  for(const z of [3.4,6,9,12.9]){const rafter=box(4.44,.15,.15,-4+side*2,atticHeight+2.97,z,endgrain,false,exterior);rafter.rotation.z=panel.rotation.z;}
 }
 box(.18,.24,11,-4,atticHeight+3.7,8.5,endgrain,false,exterior);
 // Sparse oak soffit battens give warmth without a dark timber ceiling sheet.
 for(const x of [-11,11])for(const z of [-13.3,13.3])box(11,.06,.18,x,8.10,z,oak,false,exterior);
 // Entry canopy and timber screen make the address legible from the island plaza.
 roundedSlab(11,5,0,15.5,3.35,oak,.16);
 for(const x of [-4.6,4.6])box(.16,3.3,.16,x,1.65,17.2,bronze,true,exterior);
 for(let j=0;j<9;j++)box(.12,3.1,.16,5+j*.3,1.55,15.8,oak,true,exterior);
 // An open oak entrance leaf folds against the inside return: the full route stays clear.
 const entryLeaf=box(.12,2.78,1.42,-1.47,1.39,13.23,endgrain,true,exterior);entryLeaf.name='Front door · open oak leaf';
 for(let j=0;j<7;j++)box(.025,2.5,.025,-1.395,1.4,12.64+j*.19,oak,false,exterior);
 box(.06,.32,.045,-1.36,1.17,12.65,bronze,false,exterior);
 box(3.12,.035,.6,0,.018,14,stone,false,exterior).name='Stone entrance threshold';
 // Entering from +Z toward -Z, the player's right is +X. Bottom at 2/3 of the 2.9m opening.
 // Keep the case on the outer jamb reveal, beyond the open oak leaf.
 const mezuzah=box(.075,.29,.065,1.56,2.08,14.10,bronze,false,exterior);mezuzah.rotation.z=.20;mezuzah.name='Entrance mezuzah';
 const hand=new T.Shape();hand.moveTo(-.11,-.13);hand.quadraticCurveTo(-.2,-.01,-.14,.08);hand.lineTo(-.11,.02);hand.lineTo(-.11,.21);hand.quadraticCurveTo(-.075,.25,-.055,.20);hand.lineTo(-.055,.08);hand.lineTo(-.035,.27);hand.quadraticCurveTo(0,.3,.025,.26);hand.lineTo(.035,.08);hand.lineTo(.055,.21);hand.quadraticCurveTo(.09,.24,.11,.20);hand.lineTo(.11,.02);hand.lineTo(.14,.08);hand.quadraticCurveTo(.2,-.01,.11,-.13);hand.closePath();
 const hamsa=object(ownGeometry(new T.ExtrudeGeometry(hand,{depth:.025,bevelEnabled:false})),bronze,-2.5,1.95,14.18,1,1,1,exterior);hamsa.name='Entrance hamsa';
 object(sphere,blue,-2.5,1.99,14.22,.037,.037,.018,exterior);
 // Layered fascia and wall-foot courses articulate the residential shell.
 for(const y of [.13,4.32,8.24])for(const z of [-14.18,14.18])box(36,.16,.12,0,y,z,cream,false,exterior);
 for(const y of [.13,4.32,8.24])for(const x of [-18.18,18.18])box(.12,.16,28,x,y,0,cream,false,exterior);
 // Thirty centimetre visual nosings, comfortable 175 mm rises and 380 mm goings.
 for(let j=0;j<stair.steps;j++){
  const top=(j+1)*stair.rise,z=stair.startZ-(j+.5)*stair.tread;
  box(stair.width,.12,stair.tread,stair.x+stair.width/2,top-.06,z,oak,false,exterior);
  box(stair.width,.055,.045,stair.x+stair.width/2,top-.025,z+stair.tread/2,bronze,false,exterior);
  // Visible solid balustrades are also the stair's side collision; no invisible ramp walls.
  for(const x of [stair.x-.12,stair.x+stair.width+.12]){
   box(.09,1.02,stair.tread+.01,x,top+.51,z,glass,true,exterior);
   box(.09,.065,stair.tread+.01,x,top+1.05,z,oak,false,exterior);
  }
 }
 const stringer=box(.15,Math.hypot(upperHeight,stair.startZ-stair.endZ),.18,stair.x+stair.width/2,upperHeight/2,(stair.startZ+stair.endZ)/2,bronze,false,exterior);stringer.rotation.x=-Math.atan2(stair.startZ-stair.endZ,upperHeight);
 rail(-4,8.5,.09,10.8,upperHeight);rail(4,8.5,.09,10.8,upperHeight);
 rail(-.425,3,2.05,.09,upperHeight);rail(3.6,3,.8,.09,upperHeight);
 // A sheltered east terrace opens directly from the family room through a real side opening.
 windowWall(18,-5.1,17.8,0,true);windowWall(18,10.1,7.8,0,true);
 box(.3,1.06,2.4,18,3.43,5,stone,true,exterior);
 for(const z of [3.8,6.2])box(.34,2.9,.10,18,1.45,z,oak,true,exterior);
 // Skylight: a fixed folded shade gathered at the north end, leaving the
 // stairwell daylight opening clear. Its side tracks sit beneath existing glass.
 treatmentWindows.push({room:'skylight',x:(atticRight+skylightRight)/2,z:8,y:8.44,width:skylightRight-atticRight,sill:0,head:0,side:false,style:'roof-roller'});
 const roofFrame=new T.Matrix4();
 for(const x of [atticRight+.09,skylightRight-.09]){const g=new T.BoxGeometry(.045,.045,5.8);g.translate(x,8.35,8);treatmentPart(g,bronze,roofFrame);}
 const roofCloth=fabric('#d2c7af');
 for(let j=0;j<5;j++){const g=new T.BoxGeometry(skylightRight-atticRight-.24,.055,.12);g.translate((atticRight+skylightRight)/2,8.34,5.15+j*.12);treatmentPart(g,roofCloth,roofFrame);}
 finishTreatments();
 // Planted courtyard, walkable perimeter and a single sculptural olive-like tree.
 function plant(x:number,z:number,scale=1,p:T.Object3D=exterior,y=0){object(disc,cream,x,y+.28*scale,z,.5*scale,.56*scale,.5*scale,p);object(disc,endgrain,x,y+1.25*scale,z,.09*scale,1.7*scale,.09*scale,p);for(let j=0;j<3;j++)object(sphere,leaf,x+Math.sin(j*2)*.38*scale,y+(1.9+j*.2)*scale,z+Math.cos(j*2)*.3*scale,.75*scale,.75*scale,.6*scale,p);}
 round(4,.48,4,0,.24,-10,stone,true,exterior);box(3.6,.035,3.6,0,.5,-10,soil,false,exterior);plant(0,-10,1.7);
 // Layered, static garden: shared low-poly forms, composed silhouettes and restrained planting.
 const garden=new T.Group();garden.name='Harmony · landscaped garden';exterior.add(garden);
 const willow=material('#75866b'),deepLeaf=material('#3f6255'),petal=material('#cfac9b'),chalk=material('#b5b2a1');
 const rock=ownGeometry(new T.IcosahedronGeometry(1,1)),gardenCrown=ownGeometry(new T.SphereGeometry(1,8,5));
 function gardenPart(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,sx:number,sy:number,sz:number){return object(g,m,x,y,z,sx,sy,sz,garden);}
 function branch(a:T.Vector3,b:T.Vector3,r:number){const mesh=gardenPart(disc,endgrain,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,r,a.distanceTo(b),r*.85);mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());}
 for(const [index,[x,z,scale]] of [[-22,-12,1.15],[-22,8,.88],[22,-12,1.02],[23,13,1.2],[-11,19,.78],[11,19,.92]].entries()){
  const base=new T.Vector3(x!,-.1,z!),fork=base.clone().add(new T.Vector3(.13*scale!,1.65*scale!,0));branch(base,fork,.13*scale!);
  for(let j=0;j<5;j++){
   const angle=j*2.399+index*.8,spread=(j===0?.12:.65)*scale!,crown=fork.clone().add(new T.Vector3(Math.cos(angle)*spread,(.5+(j%3)*.33)*scale!,Math.sin(angle)*spread));
   branch(fork,crown,.045*scale!);
   const crownMesh=gardenPart(gardenCrown,j%2?willow:leaf,crown.x,crown.y,crown.z,(.72+(j%2)*.24)*scale!,(.55+(index%3)*.16)*scale!, .7*scale!);crownMesh.rotation.set(.1*j,angle,.12*Math.sin(angle));
  }
  gardenPart(gardenCrown,soil,x!,-.04,z!,1.2*scale!,.08,1.05*scale!);
 }
 // Planting pockets stay outside the paved perimeter and the front-door approach.
 for(const [index,[x,z]] of [[-22,-8],[-22,-4],[-22,1],[-22,13],[22,-8],[22,-4],[23,11],[-8,19],[8,19]].entries()){
  gardenPart(gardenCrown,soil,x!,0,z!,1.15,.12,.8);
  for(let j=0;j<4;j++){const a=j*2.4+index,px=x!+Math.cos(a)*.64,pz=z!+Math.sin(a)*.45;gardenPart(gardenCrown,j%2?deepLeaf:willow,px,.24+(j%2)*.08,pz,.47,.3+(j%2)*.13,.4);}
  for(let j=0;j<7;j++){const a=j*2.4,px=x!+Math.cos(a)*.8,pz=z!+Math.sin(a)*.62;gardenPart(gardenCrown,j%3?petal:cream,px,.31,pz,.095,.07,.095);}
  const stoneMesh=gardenPart(rock,chalk,x!+.95,.11,z!+.45,.28,.19,.23);stoneMesh.rotation.set(.2,index*.8,.18);
 }
 // Batch by shared geometry/material; the garden has no continuous update work.
 for(const g of [gardenCrown,disc,rock])for(const m of [endgrain,leaf,willow,deepLeaf,petal,cream,soil,chalk]){
  const list=garden.children.filter(o=>o instanceof T.Mesh&&o.geometry===g&&o.material===m) as T.Mesh[];if(!list.length)continue;
  const batch=new T.InstancedMesh(g,m,list.length);batch.name='Garden · static planting';batch.userData={home:true,noCollision:true};list.forEach((o,j)=>{o.updateMatrix();batch.setMatrixAt(j,o.matrix);garden.remove(o);});batch.computeBoundingSphere();garden.add(batch);decorationBatches.push(batch);
 }
 // Garden seating and pergola sit outside the transport station fan.
 round(5,.45,1.3,22,.225,4,oak,true,exterior);round(5,.65,.18,22,.75,3.4,sage,true,exterior);
 for(const z of [-1,9])box(.16,3,.16,24,1.5,z,bronze,true,exterior);
 for(let j=0;j<9;j++)box(6,.12,.16,21.5,3.05,-1+j*1.25,oak,false,exterior);
 roundedSlab(8,12,22,4,0,stone,.12);
 // A low, flush entrance walk joins the existing radial approach without relocating stations.
 box(4,.04,19.5,0,-.02,27.25,stone,false,exterior);
 for(const x of [-3.4,1.4])for(const z of [19,24,29])box(.08,.035,1.2,x,.045,z,bronze,false,exterior);

 // Playground owns its resources; house retains collision and support authority.
 const playground=createPlayground(exterior,obstacles,supportMeshes);

 // Domestic furniture vocabulary. Every substantial piece has body-height collision.
 function rug(x:number,z:number,w:number,d:number,y=0,m:T.Material=sage){round(w,.025,d,x,y+.018,z,linen);round(w-.16,.028,d-.16,x,y+.02,z,m);for(const dz of [-d/2+.14,d/2-.14])box(w-.28,.008,.035,x,y+.039,z+dz,cream);}
 function bed(x:number,z:number,w:number,y=0,m:T.Material=sage,reverse=false){const start=interior.children.length;round(w,.38,2.25,x,y+.19,z,oak,true);round(w-.1,.23,2.18,x,y+.49,z,cream,true);round(w-.12,.12,1.3,x,y+.65,z+.3,m);round(w-.3,.16,.55,x,y+.68,z-.7,cream);round(w,1.05,.15,x,y+.52,z-1.18,m,true);for(const dx of [-w*.23,w*.23])round(w*.38,.15,.44,x+dx,y+.76,z-.72,linen);for(let j=0;j<5;j++)box(w-.18,.018,.018,x,y+.72,z+.05+j*.19,linen);for(const dx of [-w/2+.12,w/2-.12])box(.08,.14,.08,x+dx,y+.07,z+.88,endgrain);if(reverse)rotateFurniture(start,x,z,Math.PI);}
 function table(x:number,z:number,w:number,d:number,y=0,h=.78){box(w-.15,.12,d-.15,x,y+h-.12,z,endgrain);round(w,.12,d,x,y+h,z,oak,true);for(const dx of [-w/2+.18,w/2-.18])for(const dz of [-d/2+.18,d/2-.18])box(.07,h,.07,x+dx,y+h/2,z+dz,bronze);}
 function rotateFurniture(start:number,x:number,z:number,angle:number){for(const piece of interior.children.slice(start)){const dx=piece.position.x-x,dz=piece.position.z-z;piece.position.set(x+dx*Math.cos(angle)+dz*Math.sin(angle),piece.position.y,z-dx*Math.sin(angle)+dz*Math.cos(angle));piece.rotation.y+=angle;const obstacle=obstacles.find(o=>o.mesh===piece);if(obstacle){piece.updateMatrix();obstacle.bounds.copy(obstacle.mesh.geometry.boundingBox!).applyMatrix4(piece.matrix);}}}
 function chair(x:number,z:number,y=0,m:T.Material=sage,angle=0){const start=interior.children.length;round(1,.25,.95,x,y+.48,z,m,true);round(1,.75,.16,x,y+.9,z+.44,m,true);for(const dx of [-.4,.4])box(.065,.4,.65,x+dx,y+.2,z,oak);if(angle)rotateFurniture(start,x,z,angle);}
 function sofa(x:number,z:number,w:number,y=0,m:T.Material=sage){round(w,.4,1.45,x,y+.3,z,m,true);round(w,.8,.23,x,y+.85,z+.61,m,true);for(const dx of [-w/2+.15,w/2-.15])round(.28,.65,1.45,x+dx,y+.65,z,m,true);for(let j=0;j<3;j++)round((w-.65)/3-.04,.15,1.05,x+(j-1)*(w-.65)/3,y+.55,z-.04,m);for(const dx of [-w/2+.24,w/2-.24])box(.09,.14,.9,x+dx,y+.07,z,endgrain);for(const dx of [-w*.22,w*.22])round(.65,.55,.2,x+dx,y+.8,z+.38,cream);}
 function shelf(x:number,z:number,w:number,y=0,m:T.Material=oak){box(w,2.5,.08,x,y+1.25,z-.18,m,true);for(const dx of [-w/2+.04,w/2-.04])box(.08,2.5,.5,x+dx,y+1.25,z,m,true);for(const yy of [.3,.95,1.6,2.25]){box(w-.12,.065,.6,x,y+yy,z+.1,cream);for(let j=0;j<Math.floor(w*3);j++)box(.14,.38+(j%3)*.08,.23,x-w/2+.22+j*.27,y+yy+.25,z+.31,[sage,clay,blue,cream][j%4]!);}}
 function lamp(x:number,z:number,y=0){object(disc,bronze,x,y+.04,z,.3,.08,.3);box(.045,1.65,.045,x,y+.87,z,bronze);object(disc,cream,x,y+1.78,z,.4,.38,.4);object(disc,glow,x,y+1.58,z,.35,.025,.35);}
 function wardrobe(x:number,z:number,w:number,y=0){round(w,2.65,.7,x,y+1.325,z,oak,true);for(let j=0;j<3;j++){box(.025,2.5,.025,x-w/2+(j+1)*w/4,y+1.32,z+.36,bronze);box(.03,.35,.05,x-w/2+(j+1)*w/4+.1,y+1.25,z+.39,bronze);}}
 function pendant(x:number,z:number,y=0){box(.025,.6,.025,x,y+3.65,z,bronze);object(disc,cream,x,y+3.3,z,.5,.16,.5);object(disc,glow,x,y+3.2,z,.42,.025,.42);}
 function bath(x:number,z:number,y=0){round(2.5,.64,1.3,x,y+.32,z,cream,true);round(2.1,.055,.95,x,y+.65,z,blue);box(.05,.8,.05,x+1.4,y+.4,z,bronze);box(.4,.05,.05,x+1.22,y+.8,z,bronze);}
 function basin(x:number,z:number,y=0,front=1){round(2,.7,.65,x,y+.45,z,oak,true);round(2.1,.12,.8,x,y+.87,z,cream);round(.85,.055,.5,x,y+.95,z,stone);box(.05,.35,.05,x,y+1.05,z-.22*front,bronze);box(1.65,1.15,.05,x,y+1.9,z-.4*front,bronze);box(1.5,1,.03,x,y+1.9,z-.36*front,glass);}
 function toilet(x:number,z:number,y:number,front:'west'|'north'){
  const west=front==='west';
  round(west?.95:.65,.48,west?.65:.95,x,y+.24,z,cream,true);
  round(west?.8:.7,.12,west?.7:.8,x,y+.53,z,stone);
  round(west?.22:.65,.8,west?.65:.22,x+(west?.4:0),y+.4,z+(west?0:.4),cream,true);
 }
 function target(kind:HomeTarget['kind'],id:string,x:number,y:number,z:number,mesh:T.Object3D,person?:PersonId){const t:HomeTarget={kind,id,position:new T.Vector3(x,y,z),mesh,person};targets.push(t);return t;}
 function portraitPanel(roomId:string,x:number,z:number,w:number,y:number,rotation=0){
  const panel=box(w,2.8,.18,x,y+1.55,z,plaster,true);panel.rotation.y=rotation;
  // Recompute the collider after the visible panel rotation; furniture and collision agree.
  const old=obstacles.find(o=>o.mesh===panel);panel.updateMatrix();if(old){panel.geometry.computeBoundingBox();old.bounds.copy(panel.geometry.boundingBox!).applyMatrix4(panel.matrix);}
  panel.name=`${roomId} · solid portrait wall`;panel.userData.portraitWall=roomId;return panel;
 }
 function photo(person:PersonId,roomId:string,panel:T.Mesh,offset=0,scale=.72){
  const frame=new T.Group();frame.name=`${personNames[person]} · ${roomId} portrait`;frame.userData={roomId,person,asset:photoAssets[person]};frame.rotation.y=panel.rotation.y;frame.scale.setScalar(scale);
  const normal=new T.Vector3(0,0,1).applyAxisAngle(T.Object3D.DEFAULT_UP,panel.rotation.y),side=new T.Vector3(1,0,0).applyAxisAngle(T.Object3D.DEFAULT_UP,panel.rotation.y);
  frame.position.copy(panel.position).addScaledVector(normal,.094+.06*scale).addScaledVector(side,offset);frame.position.y=panel.position.y+.2;interior.add(frame);
  box(1.55,1.95,.12,0,0,0,endgrain,false,frame);box(1.4,1.8,.035,0,0,.08,cream,false,frame);
  const frames=photoFrames.get(person)||[];frames.push(frame);photoFrames.set(person,frames);mounts.push({person,roomId,frame,wall:panel});
  const t=target('photo',`photo-${person}-${roomId}`,frame.position.x,frame.position.y,frame.position.z,frame,person);t.status='loading';
 }
 // Family room: a compact shared seating group, dining group and open kitchen.
 rug(8,10,6,6,0,sage);sofa(8.3,12,3.8);table(8.3,9.8,1.6,.9,0,.42);chair(6.6,10.3,0,clay);lamp(10.5,12.7);
 const media=box(2.8,2.4,.22,8.6,1.2,6.1,plaster,true);media.name='Family media wall · clear of the entrance';
 box(2.1,1.1,.08,8.6,1.65,6.25,ink,true);round(2.8,.5,.5,8.6,.25,6.5,oak,true);
 // Cabinets stay to the right of the protected hall approach, not in front of any doorway.
 for(const x of [10,12,14]){if(x!==10)box(1.85,.88,.7,x,.44,3.7,oak,true);else{
  for(const dx of [-.88,.88])box(.09,.88,.7,x+dx,.44,3.7,oak,true);box(1.75,.88,.06,x,.44,3.38,oak,true);for(const y of [.12,.85])box(1.75,.06,.64,x,y,3.73,oak,true);
 }box(1.9,.08,.76,x,.92,3.7,stone,true);box(1.8,.65,.35,x,2.25,3.6,linen,true);}
 // Shaker cabinet fronts, bronze pulls and a tiled kitchen backsplash.
 for(const x of [10,12,14]){
  for(const dx of x===10?[]:[-.45,.45]){box(.82,.7,.045,x+dx,.46,4.075,linen);box(.28,.025,.05,x+dx,.72,4.11,bronze);}
  for(let j=0;j<4;j++)for(let k=0;k<3;k++)box(.44,.19,.025,x-.68+j*.46,1.12+k*.21,3.31,k%2?cream:stone);
  box(1.7,.025,.06,x,1.9,3.77,glow);
 }
 const cupboard=hingedDoor('kitchen-cupboard',9.18,4.075,1.64,.72,.10,-1,false,interior);
 // Existing refrigerator footprint, now with a visible interior and hinged front.
 box(.08,2.5,.8,15,1.25,3.7,linen,true);box(.08,2.5,.8,16.1,1.25,3.7,linen,true);box(1.2,2.5,.08,15.55,1.25,3.32,linen,true);for(const y of [.12,1.02,1.75,2.46])box(1.1,.06,.75,15.55,y,3.7,linen,true);box(1.1,.045,.5,12.5,.99,3.7,ink);box(.65,.035,.45,10.5,.99,3.7,blue);box(.045,.35,.045,10.5,1.12,3.5,bronze);
 round(3,.9,1.1,13.3,.45,6.8,oak,true);round(3.15,.08,1.2,13.3,.94,6.8,stone,true);
 table(14,10.7,3.2,1.6);for(const x of [13,15]){chair(x,9.3,0,linen,Math.PI);chair(x,12.1,0,linen);}// Fifth family place at the west end; its back faces away from the table.
 const endChairStart=interior.children.length;chair(11.9,10.7,0,linen);
 for(const piece of interior.children.slice(endChairStart)){const dx=piece.position.x-11.9,dz=piece.position.z-10.7;piece.position.set(11.9-dz,piece.position.y,10.7+dx);piece.rotation.y=-Math.PI/2;const obstacle=obstacles.find(o=>o.mesh===piece);if(obstacle){piece.updateMatrix();obstacle.bounds.copy(obstacle.mesh.geometry.boundingBox!).applyMatrix4(piece.matrix);}}
 pendant(14,10.7);pendant(13.3,6.8);
 plant(16.5,13,.8,interior);shelf(11.5,13.4,2.4);round(.8,.5,.8,6,.25,12.8,clay,true);
 // A wall-integrated panel fronts the opaque west partition, never the glazing.
 const gallery=portraitPanel('family',4.21,9,8.2,0,Math.PI/2);
 (['igal','anastasia','amelia','nataniel','adriel'] as const).forEach((person,j)=>photo(person,'family',gallery,(j-2)*1.45,.65));

 // Anastasia's personal reflection studio remains on the ground floor, with grouped seating.
 rug(-11,-8.5,8.5,6.5,0,clay);chair(-13,-7,0,clay);chair(-10,-7,0,sage);table(-11.5,-9,1.8,1.6,0,.6);shelf(-15.5,-13.3,3.5);wardrobe(-6,-12.7,2.6);sofa(-7,-7.2,2.3,0,linen);lamp(-15.5,-8.8);plant(-16,-5,.7,interior);
 const board=box(1.2,.03,1.2,-11.5,.69,-9,cream);for(let j=0;j<5;j++)for(let k=0;k<5;k++)box(.18,.015,.18,-11.94+j*.22,.72,-9.44+k*.22,(j+k)%2?clay:oak);
 object(disc,bronze,-11.6,.77,-9,.07,.08,.07);target('game','reflection-board',-11.5,.8,-9,board);
 photo('anastasia','reflection',portraitPanel('reflection',-10, -13.76,2.4,0));

 // Shared bedroom: Anastasia and both sons have separate comfortable rest places.
 rug(13.3,-9,7,7,0,linen);bed(11.2,-10,1.8,0,clay);bed(15.7,-11,1.25,0,sage);bed(15.7,-6.3,1.15,0,ochre);wardrobe(10.7,-5.4,2.6);lamp(10,-10);round(1.4,.5,.7,10.7,.25,-7,linen,true);
 const shared=portraitPanel('shared-bedroom',13,-13.76,3.8,0);photo('anastasia','shared-bedroom',shared,-1,.55);photo('nataniel','shared-bedroom',shared,0,.55);photo('adriel','shared-bedroom',shared,1,.55);

 // Dedicated shared playroom: no beds; low activity table and an open floor-play area.
 rug(-11,9,9,7,0,sage);table(-12,9,2.6,1.6,0,.48);shelf(-15.5,13.4,3.5);round(2.3,.32,1.2,-7.5,.2,11.8,clay,true);wardrobe(-16,5,2.4);plant(-16.5,11,.65,interior);lamp(-6,12.5);
 const blocks:T.Mesh[]=[];for(let j=0;j<6;j++)blocks.push(round(.3,.3,.3,-12.6+(j%3)*.5,.72+Math.floor(j/3)*.3,9,[oak,clay,sage][j%3]!));target('blocks','play-blocks',-12,1,9,blocks[0]!);
 for(let j=0;j<4;j++)round(.5,.4,.5,-14+j*.65,.2,6.5,[sage,ochre,blue,clay][j]!);
 const playPanel=portraitPanel('play',-11.5,13.76,3.8,0,Math.PI);photo('nataniel','play',playPanel,-.8);photo('adriel','play',playPanel,.8);

 const u=upperHeight;
 // Igal: an engineering work zone, reading seat and a distinct sleeping nook.
 rug(-11.5,-8.8,9,6,u,blue);table(-13,-11.8,3.6,1.05,u);chair(-13,-10.4,u,blue);
 for(const x of [-13.85,-12.2]){round(1.4,.82,.10,x,u+1.4,-12,ink);box(1.26,.68,.015,x,u+1.4,-11.935,blue);box(.07,.3,.08,x,u+.96,-12,bronze);for(let j=0;j<4;j++)box(.45+(j%2)*.2,.022,.02,x-.1,u+1.16+j*.12,-11.92,cream);}
 box(1.1,.035,.35,-13,u+.87,-11.4,ink);shelf(-16.5,-5.5,2.3,u);bed(-7,-10.4,1.7,u,blue);wardrobe(-7,-13.3,3,u);chair(-15.5,-8,u,linen);table(-15.5,-6.9,.9,.7,u,.55);lamp(-16.5,-8,u);plant(-6,-5.5,.65,interior,u);
 photo('igal','igal',portraitPanel('igal',-10,-13.76,2.3,u));target('workspace','developer-desk',-13,u+1.35,-11.6,interior);

 // Nataniel: books, a school-height desk, construction shelf and an individual rest area.
 rug(13,-8.5,6.5,6,u,sage);bed(11.2,-10,1.4,u,sage);table(16,-10.2,2.1,1,u,.68);chair(16,-8.9,u,sage);wardrobe(11,-13.3,2,u);shelf(15.7,-13.3,2.6,u);round(1.5,.3,1,15.7,u+.2,-5.8,sage,true);lamp(10,-7,u);
 for(let j=0;j<4;j++)round(.25,.25,.25,15.4+j*.3,u+.87,-10.2,[oak,blue,ochre,sage][j]!);
 photo('nataniel','nataniel',portraitPanel('nataniel',13,-13.76,1.8,u));

 // The original cabinet stays in Nataniel’s corner. Its long side and the
 // terrarium door face into the room, leaving the nearby desk and bed accessible.
 round(.76,.82,1.3,17.2,u+.41,-7,endgrain,true);
 const dune=createTerrarium();
 const terrarium=dune.root;
 terrarium.position.set(17.2,u+.82,-7);
 terrarium.rotation.y=-Math.PI/2;
 terrarium.scale.setScalar(1.13);
 interior.add(terrarium);
 // Amelia: a calm bedroom with desk, wardrobe, shelving and a reading corner.
 rug(-11,8.5,9,7,u,blue);bed(-15,9.5,1.6,u,blue);table(-7,11.5,2.8,1.05,u);chair(-7,10.1,u,blue);wardrobe(-16,4.2,3,u);shelf(-7,4.2,2.7,u);chair(-11,7,u,linen);table(-11,8.2,1,.7,u,.5);lamp(-16.5,12,u);plant(-6,6,.7,interior,u);
 photo('amelia','amelia',portraitPanel('amelia',-11.5,13.76,2.4,u,Math.PI));

 // Adriel: low storage, a low bed, soft textures and a small wooden play table.
 rug(11,9,9,7,u,ochre);bed(15.5,10.3,1.2,u,clay,true);table(11.5,9,1.7,1.1,u,.42);round(1.8,.25,1.1,8.2,u+.16,11,sage,true);wardrobe(15.5,4.2,3,u);shelf(12,13.4,2.5,u);lamp(17,11.5,u);plant(16.8,7.5,.6,interior,u);
 for(let j=0;j<4;j++)round(.3,.3,.3,11+j*.32,u+.64,9,[oak,sage,clay,ochre][j]!);
 photo('adriel','adriel',portraitPanel('adriel',8,13.76,2.4,u,Math.PI));

 // Personal belongings use the existing furniture footprints, keeping circulation open.
 function book(x:number,y:number,z:number,w:number,m:T.Material){box(w,.045,.27,x,y,z,m);box(w-.035,.025,.25,x,y+.035,z,cream);}
 book(-15.5,u+.62,-6.9,.38,blue);book(-15.48,u+.69,-6.9,.32,clay);
 // Anastasia: a ceramic tea service and notebook beside the reflection board.
 object(disc,clay,-12.1,.77,-9.5,.12,.17,.12);object(disc,cream,-12.1,.86,-9.5,.09,.012,.09);book(-10.9,.73,-9.5,.36,sage);
 // Amelia: an open journal, brass pencil cup and a little dressing mirror.
 book(-7,u+.87,11.5,.44,clay);object(disc,bronze,-7.85,u+.9,11.5,.085,.22,.085);
 const mirror=object(disc,bronze,-6.15,u+1.24,11.65,.27,.045,.35);mirror.rotation.x=Math.PI/2;
 const mirrorFace=object(disc,glass,-6.15,u+1.24,11.62,.24,.046,.32);mirrorFace.rotation.x=Math.PI/2;
 box(.045,.35,.045,-6.15,u+.99,11.65,bronze);
 // Nataniel: book stack, pencil holder and a small wooden construction model.
 book(16.65,u+.78,-10.2,.35,ochre);object(disc,blue,15.2,u+.83,-10.2,.08,.2,.08);
 for(let j=0;j<3;j++)box(.18,.12+j*.09,.18,16.3+j*.2,u+.79+j*.045,-10.35,oak);
 // Adriel: soft low storage baskets beside the already interactive blocks.
 for(const x of [11.4,12.1,12.8]){round(.54,.28,.36,x,u+.47,13.63,linen);box(.17,.04,.025,x,u+.5,13.83,endgrain);}
 // Static bedroom decorations share the house's primitive meshes and resource owner.
 const fir=material('#315742'),berry=material('#9e4342'),brass=material('#d7af5c',.48,.28);
 const bough=ownGeometry(new T.CylinderGeometry(.11,1,1,12));
 const wreathRing=ownGeometry(new T.TorusGeometry(.29,.075,8,24));
 const starOutline=new T.Shape();
 for(let i=0;i<10;i++){
  const angle=Math.PI/2+i*Math.PI/5,r=i%2?.45:1;
  if(i===0)starOutline.moveTo(r*Math.cos(angle),r*Math.sin(angle));
  else starOutline.lineTo(r*Math.cos(angle),r*Math.sin(angle));
 }
 starOutline.closePath();
 const starShape=ownGeometry(new T.ExtrudeGeometry(starOutline,{depth:.2,bevelEnabled:false}));
 const natanielChristmas=new T.Group(),adrielChristmas=new T.Group();
 natanielChristmas.name='Nataniel · Christmas decorations';
 adrielChristmas.name='Adriel · Christmas decorations';
 interior.add(natanielChristmas,adrielChristmas);
 function gift(parent:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,paper:T.Material,ribbon:T.Material){
  box(w,h,d,x,y+h/2,z,paper,false,parent);
  box(w+.006,h+.008,.055,x,y+h/2+.005,z,ribbon,false,parent);
  box(.055,h+.008,d+.006,x,y+h/2+.005,z,ribbon,false,parent);
  for(const dx of [-.04,.04]){
   const loop=object(sphere,ribbon,x+dx,y+h+.022,z,.055,.021,.022,parent);
   loop.rotation.z=dx*7;
  }
 }

 // The narrow tree sits between the bookcase and desk, clear of the chair and terrarium door.
 const treeX=17.32,treeZ=-12.03;
 const pot=object(disc,clay,treeX,u+.14,treeZ,.25,.28,.25,natanielChristmas);
 // Bedroom groups have identity transforms, so this footprint is already house-local.
 collider(pot);
 object(disc,soil,treeX,u+.283,treeZ,.225,.012,.225,natanielChristmas);
 object(disc,endgrain,treeX,u+.48,treeZ,.065,.4,.065,natanielChristmas);
 for(const [height,radius] of [[.78,.44],[1.04,.36],[1.29,.29],[1.53,.21]] as const){
  const branch=object(bough,fir,treeX,u+height,treeZ,radius,.58,radius,natanielChristmas);
  branch.rotation.y=height*3;
  for(let i=0;i<3;i++){
   const angle=height*5+i*Math.PI*2/3;
   object(sphere,i===0?brass:berry,treeX+Math.cos(angle)*radius*.86,u+height-.20,treeZ+Math.sin(angle)*radius*.86,.039,.043,.039,natanielChristmas);
  }
 }
 object(starShape,brass,treeX,u+1.86,treeZ,.13,.13,.13,natanielChristmas).rotation.y=-Math.PI/2;

 // A ribbon suspends the wreath from the window trim above Dune's cabinet.
 const wreathY=u+2.42,wreathZ=-7;
 box(.035,.76,.045,17.81,wreathY+.69,wreathZ,berry,false,natanielChristmas);
 object(wreathRing,fir,17.75,wreathY,wreathZ,1,1,1,natanielChristmas).rotation.y=-Math.PI/2;
 for(let i=0;i<12;i++){
  const angle=i*Math.PI/6,yy=wreathY+Math.sin(angle)*.29,zz=wreathZ+Math.cos(angle)*.29;
  const sprig=object(sphere,i%2?fir:leaf,17.71,yy,zz,.056,.075,.115,natanielChristmas);
  sprig.rotation.x=angle+.65;
  if(i%3===0)object(sphere,berry,17.65,yy+.018,zz,.028,.028,.028,natanielChristmas);
 }
 for(const dz of [-.075,.075]){
  const bow=object(sphere,berry,17.65,wreathY+.30,wreathZ+dz,.032,.053,.10,natanielChristmas);
  bow.rotation.x=-dz*5;
 }

 // Adriel's gifts sit on the low bench and the wooden snowman shares the play table.
 gift(natanielChristmas,16.3,u,-4.25,.48,.42,.45,berry,brass);
 gift(natanielChristmas,17,u,-4.35,.42,.32,.38,blue,cream);
 gift(natanielChristmas,16.65,u+.33,-4.35,.29,.26,.28,sage,berry);
 // Low toy storage against the east wall, clear of the reversed bed and doorway.
 round(.65,.65,1.6,17.1,u+.325,8.5,oak,true);
 for(let j=0;j<3;j++){box(.5,.2,.4,17.1,u+.77,8+j*.5,[blue,clay,sage][j]!);object(disc,ink,16.82,u+.69,8+j*.5,.08,.08,.08).rotation.z=Math.PI/2;}
 gift(adrielChristmas,7.77,u+.285,11,.38,.27,.39,berry,cream);
 gift(adrielChristmas,8.27,u+.285,11.06,.40,.23,.36,blue,brass);
 gift(adrielChristmas,8.68,u+.285,10.88,.27,.34,.28,sage,berry);
 const snowX=12.02,snowZ=9.34,snowY=u+.48;
 object(disc,oak,snowX,snowY+.022,snowZ,.15,.044,.15,adrielChristmas);
 object(sphere,cream,snowX,snowY+.16,snowZ,.135,.137,.135,adrielChristmas);
 object(sphere,cream,snowX,snowY+.343,snowZ,.094,.093,.094,adrielChristmas);
 object(disc,berry,snowX,snowY+.265,snowZ,.096,.043,.096,adrielChristmas);
 object(disc,ink,snowX,snowY+.427,snowZ,.10,.018,.10,adrielChristmas);
 object(disc,ink,snowX,snowY+.469,snowZ,.064,.08,.064,adrielChristmas);
 for(const z of [snowZ-.033,snowZ+.033])object(sphere,ink,snowX-.085,snowY+.361,z,.013,.013,.013,adrielChristmas);
 object(bough,ochre,snowX-.116,snowY+.335,snowZ,.023,.069,.023,adrielChristmas).rotation.z=Math.PI/2;
 for(const [x,y,size,color,tilt] of [[11.3,1.67,.27,brass,.16],[12.04,1.91,.37,berry,-.15],[12.73,1.38,.22,brass,.23]] as const){
  const star=object(starShape,color,x,u+y,13.18,size,size,.15,adrielChristmas);
  star.rotation.set(0,Math.PI,tilt);
 }

 // Batch repeated static shapes within each bedroom so their culling stays local.
 for(const room of [natanielChristmas,adrielChristmas]){
  const byGeometry=new Map<T.BufferGeometry,Map<T.Material,T.Mesh[]>>();
  for(const child of room.children as T.Mesh<T.BufferGeometry,T.Material>[]){
   if(!child.userData.noCollision)continue;
   let byMaterial=byGeometry.get(child.geometry);
   if(!byMaterial){byMaterial=new Map();byGeometry.set(child.geometry,byMaterial);}
   let meshes=byMaterial.get(child.material);
   if(!meshes){meshes=[];byMaterial.set(child.material,meshes);}
   meshes.push(child);
  }
  for(const [shape,byMaterial] of byGeometry)for(const [finish,meshes] of byMaterial){
   if(meshes.length<2)continue;
   const batch=new T.InstancedMesh(shape,finish,meshes.length);
   
   batch.userData={home:true,noCollision:true};
   for(const [i,mesh] of meshes.entries()){
    mesh.updateMatrix();
    batch.setMatrixAt(i,mesh.matrix);
    room.remove(mesh);
   }
   batch.computeBoundingSphere();
   room.add(batch);
   decorationBatches.push(batch);
  }
 }

 // A woven skirt anchors the existing Christmas tree without changing its bounds.
 object(disc,linen,16.6,.022,8.6,1.02,.025,1.02).name='Christmas tree woven skirt';
 // Mango's washable mat fits around the original bowl; toy and approach remain clear.
 round(.95,.018,.8,11,.028,7.7,linen).name='Mango feeding mat';
 // Independent bathrooms are reached through their own short hall on each floor.
 for(const y of [0,u]){bath(6.5,-11.9,y);basin(6.5,-13.3,y);toilet(8.2,-10.3,y,'west');box(.5,1.1,.05,4.2,y+1.5,-11,linen);}
 doorWall(-8,-4,-1,0,-6,1.75);wall(.24,4,-8,1,0);wall(.24,4,-4,1,0);wall(4,.24,-6,3,0);
 toilet(-7.2,2.2,0,'north');basin(-5.3,2.43,0,-1);box(.6,.95,.055,-7.7,1.55,1.1,linen);
 shelf(-6.3,3.55,2.4,basementHeight);table(-6.2,9,2.3,1.1,basementHeight);chair(-6.2,8,basementHeight);
 shelf(-6.2,3.55,2.4,atticHeight);
 for(const [x,z,y] of [[-6,11,basementHeight],[-6,11,atticHeight]])for(let j=0;j<3;j++)round(.65,.48,.53,x!+j*.71,y!+.24,z!,linen,true);
 target('garden','courtyard',0,1.8,-10,exterior);
 // Local warm pools; world exposure and daylight remain unchanged on entry.
 const warmLamp=new T.SpotLight('#ffe3b6',65,15,Math.PI/2.6,.65,2);warmLamp.position.set(9.5,3.65,10.5);warmLamp.target.position.set(8.5,0,10);interior.add(warmLamp,warmLamp.target);
 for(const [x,z,y] of [[-11,-9,0],[13,-9,0],[-11,9,0],[-13,-10,u],[13,-10,u],[-11,9,u]]){
  pendant(x!,z!,y!);
 }
 // Fixed room fills remain visible from windows and doors.
 for(const room of rooms){const light=new T.PointLight('#ffd6a2',7,9,2);light.position.set((room.bounds[0]+room.bounds[1])/2,houseLevels.find(l=>l.id===room.level)!.y+(room.level===2?2.25:2.9),(room.bounds[2]+room.bounds[3])/2);interior.add(light);const state=curtains.get(room.id);if(state)state.fill=light;}
 // Reading and circulation fill, no additional shadow maps.
 for(const [x,y,z] of [[9,3,10],[1,6.7,1]]){const light=new T.PointLight('#ffe5bf',12,16,2);light.position.set(x!,y!,z!);interior.add(light);}
 for(const y of [3.75,7.95])for(const x of [-11,11])box(8,.025,.08,x,y,-2.7,glow);

 const domestic=createDomestic(interior);
 // Conservative foliage footprint; registered before the shared navigation graph is built.
 const treeBounds=new T.Box3(new T.Vector3(15.7,0,7.7),new T.Vector3(17.5,.28,9.5));domestic.stand.userData.noCollision=false;obstacles.push({bounds:treeBounds,mesh:domestic.stand});
 // Switches use the same E/touch dispatch and line-of-sight checks as other house targets.
 for(const [id,x,z] of [['nataniel',15,-3.18],['adriel',8.2,3.18]] as const){
  const plate=box(.22,.32,.055,x,upperHeight+1.25,z,cream);plate.name=id+' · curtain switch';
  box(.08,.15,.07,x,upperHeight+1.25,z+(id==='adriel'?.04:-.04),bronze);
  targets.push({id:'curtains-'+id,kind:'curtains',position:new T.Vector3(x,upperHeight+1.25,z),mesh:plate});
 }
 const loader:PhotoLoader|undefined=options.photoLoader||(typeof document!=='undefined'?{load(url,onLoad,onError){new T.TextureLoader().load(url,onLoad,undefined,onError);}}:undefined);
 function loadPhotos(){if(loaded||!loader||disposed)return;loaded=true;
  for(const [person,frames] of photoFrames){loader.load(photoAssets[person],texture=>{
   if(disposed){texture.dispose();return;}textures.add(texture);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
   const image=texture.image as {width:number;height:number},ratio=image.width/image.height;
   if(!Number.isFinite(ratio)||ratio<=0){texture.dispose();textures.delete(texture);for(const t of targets)if(t.person===person)t.status='unavailable';return;}
   const h=Math.min(1.58,1.2/ratio),w=h*ratio,g=ownGeometry(new T.PlaneGeometry(w,h)),m=new T.MeshBasicMaterial({map:texture,toneMapped:false});materials.add(m);
   for(const f of frames){const mesh=new T.Mesh(g,m);mesh.position.z=.11;f.add(mesh);}for(const t of targets)if(t.person===person)t.status='ready';
  },()=>{if(disposed)return;for(const t of targets)if(t.person===person){t.status='unavailable';const frame=t.mesh;const slash=object(unit,clay,0,0,.11,.04,.8,.025,frame);slash.rotation.z=.65;}console.warn(`Harmony portrait unavailable: ${person}`);});}
 }
 const local=new T.Vector3(),inverse=new T.Matrix4(),worldPoint=new T.Vector3();
 function toLocal(p:T.Vector3){root.updateWorldMatrix(true,false);inverse.copy(root.matrixWorld).invert();return local.copy(p).applyMatrix4(inverse);}
 function nearby(p:T.Vector3,margin=0){const q=toLocal(p);return insideRect(q.x,q.z,[-24,27,-19,37],margin);}
 function support(x:number,z:number,feet:number){return playground.support(x,z,feet)??localSupport(x,z,feet);}
 function floorEye(p:T.Vector3,offset=0){const q=toLocal(p);return support(q.x,q.z,q.y-1.65-offset)+1.65;}
 function canCarryDune(p:T.Vector3,probe:T.Vector3){
  probe.copy(toLocal(p));
  return Math.abs(probe.y-(upperHeight+1.65))<.45&&insideRect(probe.x,probe.z,[9,18,-14,-3],-playerRadius);
 }
 function blocked(x:number,y:number,z:number){
  const intersects=(b:T.Box3)=>x>b.min.x-playerRadius&&x<b.max.x+playerRadius&&z>b.min.z-playerRadius&&z<b.max.z+playerRadius&&y+1.92>b.min.y&&y+.18<b.max.y;
  return mechanismBlocks(x,y,z)||slabBounds.some(intersects)||dune.blocks((z+7)/1.13,(17.2-x)/1.13,(y-upperHeight-.82)/1.13,playerRadius/1.13)||domestic.blocks(x,y,z,playerRadius)||obstacles.some(({bounds})=>intersects(bounds));
 }
 function canWalk(p:T.Vector3){const q=toLocal(p);return !blocked(q.x,q.y-1.65,q.z);}
 function move(p:T.Vector3,delta:T.Vector3,offset=0){
  toLocal(p);const q=local.clone(),d=delta.clone().transformDirection(inverse).multiplyScalar(delta.length());d.y=0;
  let feet=q.y-1.65-offset;const n=Math.max(1,Math.ceil(d.length()/.1));d.divideScalar(n);
  for(let step=0;step<n;step++)for(const axis of ['x','z'] as const){
   const x=q.x+(axis==='x'?d.x:0),z=q.z+(axis==='z'?d.z:0),h=support(x,z,feet);
   // Prevent stepping off the gallery or dropping through the stair void, including while jumping.
   if(h<feet-.3)continue;
   if(h>feet+.3)continue;
   if(!blocked(x,h+offset,z)){q.x=x;q.z=z;feet=h;}
  }
  worldPoint.copy(q).applyMatrix4(root.matrixWorld);p.x=worldPoint.x;p.z=worldPoint.z;
  return feet+1.65;
 }
 function update(p:T.Vector3,enabled=true){if(disposed)return false;const q=toLocal(p),enter=insideRect(q.x,q.z,[-22,24,-18,20],active?7:2);active=enabled&&enter;interior.visible=enabled;if(active){loadPhotos();}return active;}
 function nearest(p:T.Vector3,lang:Locale,aim?:T.Raycaster){if(!active||disposed)return undefined;toLocal(p);let best:HomeTarget|undefined,bestDistance=3.5;
  for(const t of targets){if(aim&&!aim.intersectObject(t.mesh,true).length)continue;const distance=t.position.distanceTo(local);if(distance>=bestDistance)continue;const direction=t.position.clone().sub(local).normalize(),ray=new T.Ray(local.clone(),direction),hit=new T.Vector3();const occluded=obstacles.some(({bounds})=>ray.intersectBox(bounds,hit)&&hit.distanceTo(local)<distance-.25);if(!occluded){best=t;bestDistance=distance;}}
  const prop=domestic.nearest(p,lang,aim);if(prop&&(!best||prop.position.distanceTo(p)<bestDistance)){const start=toLocal(p).clone(),end=root.worldToLocal(prop.position.clone()),ray=new T.Ray(start,end.clone().sub(start).normalize()),hit=new T.Vector3();if(!obstacles.some(({bounds,mesh})=>!prop.mesh.getObjectById(mesh.id)&&ray.intersectBox(bounds,hit)&&hit.distanceTo(start)<start.distanceTo(end)-.4))return prop;}
  if(!best)return undefined;const c=homeCopy[lang];if(best.kind==='mechanism'){const d=hinged.find(d=>d.id===best!.id)!;const c=mechanismCopy[lang];return {...best,title:d.id==='rear-door'?(d.open?c.rearClose:c.rearOpen):(d.open?c.close:c.open),body:''};}if(best.kind==='curtains'){const closed=curtains.get(best.id.slice(9))!.closed;return {...best,title:closed?c.curtainsOpen:c.curtainsClose,body:''};}return {...best,title:best.person?personNames[best.person]:c[best.kind as 'workspace'|'garden'|'game'|'blocks'],body:best.person?(best.status==='unavailable'?c.portraitMissing:c.photo):c[`${best.kind}Body` as 'workspaceBody'|'gardenBody'|'gameBody'|'blocksBody']};
 }
 function activate(id:string,camera?:T.Camera){if(id.startsWith('curtains-')){const state=curtains.get(id.slice(9));if(!state)return false;state.closed=!state.closed;state.motor.target=state.closed?1:0;state.motor.moving=true;return true;}const door=hinged.find(d=>d.id===id);if(door){door.open=!door.open;door.motor.target=door.open?door.sign*Math.PI/2:0;door.motor.moving=true;return true;}if(domestic.activate(id,camera))return true;if(id!=='play-blocks')return false;blockState++;blocks.forEach((b,j)=>{b.position.set(-12.6+((j+blockState)%3)*.5,.72+(blockState%2?0:Math.floor(j/3)*.3),9+(blockState%2?Math.floor(j/3)*.4:0));});}
 function roomAt(p:T.Vector3){const q=toLocal(p),level=houseLevels.reduce((a,b)=>Math.abs(b.y+1.65-q.y)<Math.abs(a.y+1.65-q.y)?b:a).id;return [...rooms].sort((a,b)=>Number(a.principal)-Number(b.principal)).find(r=>r.level===level&&insideRect(q.x,q.z,r.bounds));}
 function entrance(){return root.localToWorld(new T.Vector3(-1,1.65,18.5));}
 function dispose(){if(disposed)return;disposed=true;active=false;interior.visible=false;playground.dispose();domestic.dispose();dune.dispose();root.removeFromParent();decorationBatches.forEach(batch=>batch.dispose());geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());geometry.clear();materials.clear();textures.clear();targets.length=0;obstacles.length=0;}
 return {get dynamicMeshes(){return hinged.map(d=>d.leaf);},updateMechanisms,rearDoor,cupboard,playground,terrarium,dragon:dune.dragon,dune,curtains,domestic,root,exterior,interior,rooms,targets,supportMeshes,obstacles,furniture,mounts,doorways:homeDoorways,clearance:doorwayClearance,nearby,floorEye,canWalk,canCarryDune,move,update,nearest,activate,roomAt,entrance,dispose,get active(){return active;},get disposed(){return disposed;}};
}

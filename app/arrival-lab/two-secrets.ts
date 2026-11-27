import * as T from 'three';
import { createAbyssal, abyssalStation } from './abyssal';
import { skyEase } from './skytube';
import { createSubterranean, depthConnections } from './subterranean';
import { createVoyageRoute, createVoyageScenery, voyageDock, voyageExit, voyageProgress, voyageDuration, moveOnVoyageIsland } from './whale-voyage';
import { discoveryCopy } from './discovery-copy';

/** Discoveries share Arrival's input/render loop and transition veil. The archive and
 * optical chamber use isolated layers; the two-way whale voyage stays in world coordinates. */
export const secretPlaces = {
 entrance: new T.Vector3(-39, 16.05, 53),
 call: new T.Vector3(26, 1.65, 123),
 chamber: new T.Vector3(0, -500, 0),
 dock: new T.Vector3(27, 4, 148),
};
export type SecretWorld = 'observatory' | 'moon' | 'crystal' | 'jungle' | 'undercroft' | 'abyssal';
/** Three indexed orbital planes resolve into a persistent observation state. */
export function createCelestialAlignment(){
 const planes=[0,0,0];let phase:'tuning'|'revealing'|'observing'='tuning',progress=0;
 return {planes,get phase(){return phase;},get progress(){return progress;},
 turn(index:number){if(phase!=='tuning'||!Number.isInteger(index)||index<0||index>2)return false;planes[index]=(planes[index]!+1)%4;if(planes.every((v,i)=>v===i+1))phase='revealing';return true;},
 update(dt:number){if(phase==='revealing'){progress=Math.min(1,progress+Math.max(0,Math.min(.1,dt))/3);if(progress>=1)phase='observing';}},
 reset(){planes.fill(0);phase='tuning';progress=0;}};
}
export function createTwoSecrets(scene:T.Scene,allSolids:T.Mesh[]=[]) {
 const exterior=new T.Group();exterior.name='The two secrets · Origin discoveries';scene.add(exterior);
 const chamber=new T.Group();chamber.name="Nataniel's Universe · optical chamber";chamber.position.copy(secretPlaces.chamber);chamber.visible=false;scene.add(chamber);
 const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();
 const depth=createSubterranean(scene,allSolids);
 const abyss=createAbyssal(scene,allSolids);
 const targets:T.Mesh[]=[...depth.targets,...abyss.targets],ownedSolids:T.Mesh[]=[];
 function solid(o:T.Mesh){o.userData.noCollision=false;o.userData.room='two-secrets';ownedSolids.push(o);allSolids.push(o);return o;}
 function mat(color:string,glow=0,opacity=1){const m=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:glow,roughness:.42,metalness:.25,transparent:opacity<1,opacity,depthWrite:opacity===1});materials.add(m);return m;}
 const ink=mat('#080d28'),metal=mat('#34486b'),gold=mat('#ffd697',1),cyan=mat('#7de9ff',1.6),violet=mat('#bb8eff',1.4),pink=mat('#ffb6df',1.1),white=mat('#d9f1ff',.25),green=mat('#73ffbb',1.1);
 function mesh(g:T.BufferGeometry,m:T.Material,parent:T.Object3D,x=0,y=0,z=0,action?:string){geometries.add(g);const o=new T.Mesh(g,m);o.position.set(x,y,z);o.userData.noCollision=true;parent.add(o);if(action){o.userData.secret=action;targets.push(o);}return o;}
 const sphereGeometry=new T.SphereGeometry(1,24,16);geometries.add(sphereGeometry);
 function orb(parent:T.Object3D,x:number,y:number,z:number,sx:number,sy:number,sz:number,m:T.Material,action?:string){const o=mesh(sphereGeometry,m,parent,x,y,z,action);o.scale.set(sx,sy,sz);return o;}
 function box(parent:T.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,m:T.Material){return mesh(new T.BoxGeometry(w,h,d),m,parent,x,y,z);}
 function ring(parent:T.Object3D,r:number,m:T.Material,x=0,y=0,z=0,t=.045,action?:string){return mesh(new T.TorusGeometry(r,t,8,72),m,parent,x,y,z,action);}
 function label(parent:T.Object3D,text:string,x:number,y:number,z:number,w=5){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;const ctx=canvas.getContext('2d');if(!ctx)return;
  ctx.clearRect(0,0,1024,128);ctx.fillStyle='#d9eeff';ctx.textAlign='center';ctx.font='500 40px sans-serif';ctx.fillText(text,512,76);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;textures.add(texture);const m=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:T.DoubleSide});materials.add(m);mesh(new T.PlaneGeometry(w,w/8),m,parent,x,y,z);
 }
 // An optical instrument on the existing 14.4m rooftop lookout. No occupied wall is cut.
 const entrance=new T.Group();exterior.add(entrance);entrance.position.set(-39,14.4,54);
 box(entrance,4.3,.12,2,0,.06,0,metal);
 ring(entrance,1.55,metal,0,1.8,0,.16,'enter');ring(entrance,1.35,cyan,0,1.8,.02,.035,'enter');
 const apertureMat=mat('#101a45',.6,.8);apertureMat.side=T.DoubleSide;
 mesh(new T.CircleGeometry(1.3,64),apertureMat,entrance,0,1.8,0,'enter');
 for(let i=0;i<7;i++){const a=i*2.399;orb(entrance,Math.cos(a)*(.25+i*.13),1.8+Math.sin(a)*(.25+i*.13),-.04,.055,.055,.055,gold,'enter');}
 label(entrance,'THE SECRET UNIVERSE',0,3.8,0,4);
 // A rooftop instrument separate from the Ring Portal: indexed planes focus a star lens.
 const alignment=createCelestialAlignment(),lens=new T.Group();entrance.add(lens);lens.position.set(0,3.4,-1.6);
 const lensCore=mesh(new T.IcosahedronGeometry(.48,1),gold,lens,0,0,0,'align:reset');
 const unfolded=Array.from({length:6},(_,i)=>{const o=mesh(new T.OctahedronGeometry(.3),i%2?cyan:gold,lens);o.visible=false;return o;});
 const lensPlanes=[0,1,2].map(i=>{const o=ring(lens,1+i*.28,[cyan,violet,green][i]!,0,0,0,.045);orb(o,1+i*.28,0,0,.1,.1,.1,gold);return o;});
 for(let i=0;i<3;i++){
  const x=(i-1)*2.1;
  mesh(new T.CylinderGeometry(.44,.55,.7,16),metal,entrance,x,.35,-2.8);
  const control=orb(entrance,x,1,-2.8,.32,.18,.32,[cyan,violet,green][i]!,'align:'+i);
  control.name='Celestial Observatory · indexed orbital control';
 }
 // Low reset lens stays reachable even while the suspended core unfolds.
 orb(entrance,0,1.05,-1.5,.25,.25,.25,gold,'align:reset');
 const starLensGeo=new T.BufferGeometry(),starLensPositions:number[]=[];
 for(let i=0;i<96;i++){const a=i*2.399,r=2+(i%13)*.26;starLensPositions.push(Math.cos(a)*r,3+(i%9)*.45,Math.sin(a)*r-1.6);}
 starLensGeo.setAttribute('position',new T.Float32BufferAttribute(starLensPositions,3));geometries.add(starLensGeo);
 const starLensMat=new T.PointsMaterial({color:'#d5f8ff',size:.065,transparent:true,opacity:0,depthWrite:false,fog:false});materials.add(starLensMat);
 const starLens=new T.Points(starLensGeo,starLensMat);entrance.add(starLens);
 const beacon=ring(entrance,.18,gold,0,1.8,-.06,.025,'enter');
 // Quiet cloud-shell instrument in an existing safe plateau corner, before its parapet.
 const callRoot=new T.Group();callRoot.position.set(26,0,124);exterior.add(callRoot);
 solid(mesh(new T.CylinderGeometry(1.2,1.5,.3,40),metal,callRoot,0,.15,0));
 solid(box(callRoot,.45,1.1,.45,0,.8,0,metal));
 for(let i=0;i<3;i++){const o=ring(callRoot,.45+i*.16,i===1?gold:metal,0,1.5,0,.04,'call');o.rotation.y=i*.55;}
 const callHalo=ring(callRoot,.8,gold,0,1.45,0,.045,'call');callHalo.rotation.x=Math.PI/2;
 // Contextual localized prompts name the voyage; the dock itself stays wordless.
 for(let i=0;i<5;i++){const o=orb(exterior,25+Math.sin(i)*2,.06,117+i, .1,.035,.1,gold);o.name='Small lights lead to the cloud shell';}

 // The observatory is a bounded optical volume below the world, rendered alone.
 const skyMaterial=new T.MeshBasicMaterial({color:'#020515',side:T.BackSide});materials.add(skyMaterial);
 mesh(new T.SphereGeometry(44,32,24),skyMaterial,chamber,0,5,0);
 const floor=mesh(new T.CylinderGeometry(11.5,11.5,.3,96),ink,chamber,0,-.15,0);
 for(const r of [3,7,10.8]){const o=ring(chamber,r,metal,0,.015,0,.025);o.rotation.x=-Math.PI/2;}
 const starsG=new T.BufferGeometry(),starPositions:number[]=[];
 for(let i=0;i<650;i++){const a=i*2.39996,v=1-2*(i+.5)/650,r=Math.sqrt(1-v*v);starPositions.push(Math.cos(a)*r*40,5+v*40,Math.sin(a)*r*40);}
 starsG.setAttribute('position',new T.Float32BufferAttribute(starPositions,3));geometries.add(starsG);
 const starsM=new T.PointsMaterial({color:'#bfdaff',size:.1,sizeAttenuation:true});materials.add(starsM);const stars=new T.Points(starsG,starsM);chamber.add(stars);
 chamber.add(new T.HemisphereLight('#b2cfff','#22213f',2));const roomLight=new T.PointLight('#8dbbff',45,30,1.4);roomLight.position.set(0,6,0);chamber.add(roomLight);
 const installation=new T.Group();chamber.add(installation);
 mesh(new T.CylinderGeometry(1.65,2,.8,64),metal,installation,0,.4,0);
 const engine=orb(installation,0,2,0,.7,.7,.7,cyan,'wake');
 const orbitRings:T.Mesh[]=[],holograms:T.Mesh[]=[];
 const destinations:SecretWorld[]=['moon','crystal','jungle'];
 for(let i=0;i<3;i++){
  const r=2.3+i*.7,o=ring(installation,r,[cyan,violet,green][i]!,0,2.2,0,.025);o.rotation.set(.4+i*.7,.2*i,.2+i*.4);orbitRings.push(o);
  const a=i*Math.PI*2/3+.4,p=orb(installation,Math.cos(a)*3.8,1.6,Math.sin(a)*3.8,.55,.55,.55,[white,violet,green][i]!,destinations[i]);holograms.push(p);
  const h=ring(installation,.8,[cyan,violet,green][i]!,p.position.x,.12,p.position.z,.035,destinations[i]);h.rotation.x=-Math.PI/2;
  label(installation,['THE MOON','CRYSTAL PLANET','JUNGLE PLANET'][i]!,p.position.x,2.65,p.position.z,2.6);
 }
 label(chamber,"NATANIEL'S UNIVERSE",0,5.8,-7,8);
 label(chamber,'COME CLOSER · WAKE THE UNIVERSE',0,4.9,-7,6);
 // A return instrument always occupies the same place in every transformation.
 const home=new T.Group();home.position.set(0,0,8.8);chamber.add(home);
 ring(home,1.15,gold,0,1.3,0,.08,'home');
 const returnMat=mat('#ffdfaa',.5,.2);returnMat.side=T.DoubleSide;
 mesh(new T.CircleGeometry(1.08,48),returnMat,home,0,1.3,0,'home');
 label(home,'RETURN HOME',0,2.9,0,3.6);
 const worlds={} as Record<'moon'|'crystal'|'jungle',T.Group>;
 for(const name of destinations as ('moon'|'crystal'|'jungle')[]){const g=new T.Group();g.name=name+' · contained transformation';g.visible=false;chamber.add(g);worlds[name]=g;}
 const moon=worlds.moon,moonStone=mat('#a9b5c8',.08);
 mesh(new T.CylinderGeometry(10.7,11,.12,96),moonStone,moon,0,.02,0);
 for(let i=0;i<12;i++){const a=i*2.399,r=4.5+(i%3)*2;const crater=ring(moon,.5+(i%3)*.25,metal,Math.cos(a)*r,.12,Math.sin(a)*r,.11);crater.rotation.x=-Math.PI/2;}
 const pads:T.Mesh[]=[],constellation:T.Mesh[]=[];
 for(let i=0;i<3;i++){const a=i*Math.PI*2/3;const p=mesh(new T.CylinderGeometry(.85,.85,.1,48),cyan,moon,Math.cos(a)*4,.15,Math.sin(a)*4);pads.push(p);const s=orb(moon,-3+i*3,6+(i===1?2:0),-6,.17,.17,.17,gold);s.visible=false;constellation.push(s);}
 const constellationLines=new T.Group();moon.add(constellationLines);constellationLines.visible=false;
 for(const [a,b] of [[constellation[0]!,constellation[1]!],[constellation[1]!,constellation[2]!],[constellation[2]!,constellation[0]!]] as const)mesh(new T.TubeGeometry(new T.LineCurve3(a.position,b.position),1,.035,6,false),gold,constellationLines);
 label(moon,'JUMP ON THE THREE LIGHTS',0,3.8,-8,6);
 const dust=new T.Points(starsG,starsM);dust.scale.setScalar(.22);dust.position.y=5;moon.add(dust);
 const crystal=worlds.crystal,crystalObjects:T.Mesh[]=[],crystalMat=mat('#6964bf',.45),crystalCore=new T.Group();crystal.add(crystalCore);
 mesh(new T.CylinderGeometry(10.7,11,.14,72),mat('#24284f',.18),crystal,0,-.05,0);
 const crystalObstacles:{x:number;z:number;r:number}[]=[];
 for(let i=0;i<18;i++){const a=i*2.399,r=5.8+i%3,h=1.5+(i%5)*.8;const o=mesh(new T.ConeGeometry(.5,h,5),crystalMat,crystal,Math.cos(a)*r,h/2,Math.sin(a)*r);o.rotation.z=Math.sin(i)*.25;crystalObstacles.push({x:o.position.x,z:o.position.z,r:.8});}
 for(let i=0;i<3;i++){const a=i*Math.PI*2/3;const o=mesh(new T.OctahedronGeometry(.8),violet,crystal,Math.cos(a)*4,1.3,Math.sin(a)*4,'crystal:'+i);crystalObjects.push(o);ring(crystal,.95,violet,o.position.x,.1,o.position.z).rotation.x=-Math.PI/2;}
 const poly=mesh(new T.IcosahedronGeometry(2.3,0),new T.MeshBasicMaterial({color:'#b4faff',wireframe:true,transparent:true,opacity:0}),crystalCore,0,4,0);materials.add(poly.material);
 const core=orb(crystalCore,0,4,0,.35,.35,.35,gold);core.scale.setScalar(.01);
 label(crystal,'TOUCH THE THREE RESONATING CRYSTALS',0,3.8,-8,7);
 const jungle=worlds.jungle,leafMat=mat('#155e50',.18),stemMat=mat('#24554d'),petalMat=mat('#ffb3d6',1.1);
 mesh(new T.CylinderGeometry(10.7,11,.14,72),mat('#103d32',.12),jungle,0,-.05,0);
 const jungleObstacles:{x:number;z:number;r:number}[]=[{x:0,z:-2,r:1}];
 for(let i=0;i<20;i++){const a=i*2.399,r=6.5+(i%3)*.9,h=2+i%4;const g=new T.Group();g.position.set(Math.cos(a)*r,0,Math.sin(a)*r);jungle.add(g);jungleObstacles.push({x:g.position.x,z:g.position.z,r:.5});mesh(new T.CylinderGeometry(.06,.15,h,8),stemMat,g,0,h/2,0);for(let j=0;j<3;j++){const leaf=orb(g,Math.cos(j*2.1)*.6,h-j*.6,Math.sin(j*2.1)*.6,1.2,.16,.55,leafMat);leaf.rotation.z=.3+j*.5;leaf.rotation.y=j*2.1;orb(g,leaf.position.x,h-j*.6+.15,leaf.position.z,.07,.07,.07,green);}}
 const bloom=new T.Group();jungle.add(bloom);bloom.position.set(0,0,-2);
 mesh(new T.CylinderGeometry(.13,.24,2,12),stemMat,bloom,0,1,0);
 const petals:T.Group[]=[];
 for(let i=0;i<9;i++){const p=new T.Group();p.position.y=2;p.rotation.y=i*Math.PI*2/9;bloom.add(p);const petal=orb(p,0,1.3,.2,.7,1.6,.24,petalMat);petal.rotation.x=.15;petals.push(p);}
 orb(bloom,0,2,0,.5,.5,.5,gold);
 label(jungle,'THE GARDEN WAKES WHEN YOU COME CLOSE',0,4.4,-8,7);

 // A small, temporary cloud bank makes the call legible before the creature emerges.
 const callingMist=new T.Group();callingMist.name='Cloud Whale · shimmering emergence';exterior.add(callingMist);callingMist.visible=false;
 const mistMaterial=mat('#d9f4f7',.5,.3);
 for(let i=0;i<7;i++){const a=i*2.399;orb(callingMist,27+Math.cos(a)*12,-11+i%2,164+Math.sin(a)*14,8,2.3,9,mistMaterial);}
 const callingWave=ring(callingMist,11,mat('#b3f5ef',1.2,.5),27,-7,166,.09);callingWave.rotation.x=-Math.PI/2;
 // A rounded creature, with independent fin/tail joints, eyes and a cloud-white belly.
 const whale=new T.Group();whale.name="Adriel's Cloud Whale";exterior.add(whale);whale.visible=false;
 const skin=mat('#486e7c',.08),belly=mat('#aabebb',.08),eyeMat=mat('#132644');
 orb(whale,0,0,0,5,2.8,8,skin);orb(whale,0,-.9,-1,4.4,1.9,6.8,belly);orb(whale,0,.1,-5,4.4,2.3,3.5,skin);
 for(const side of [-1,1]){
  orb(whale,side*3.5,.5,-6.25,.22,.24,.16,eyeMat);

 }
 const fins:T.Group[]=[];
 for(const side of [-1,1]){const fin=new T.Group();fin.position.set(side*3.8,-.4,0);whale.add(fin);const o=orb(fin,side*2,-.2,1,3,.45,1.7,skin);o.rotation.y=side*.3;fins.push(fin);}
 const tail=new T.Group();tail.position.set(0,.1,6);whale.add(tail);orb(tail,0,0,1.7,2,1.4,3,skin);
 for(const side of [-1,1]){const o=orb(tail,side*2.2,.4,4,3,.4,1.7,skin);o.rotation.y=side*-.4;}
 // A streamlined observation cabin replaces the exposed cloud nest and decorative loop.
 const voyage=createVoyageScenery(exterior,whale);targets.push(...voyage.targets);
 const route=createVoyageRoute();
 const heading=new T.Vector3(),seatPoint=new T.Vector3(),fromPoint=new T.Vector3(),dockPoint=new T.Vector3();
 const desiredLook=new T.Quaternion(),up=new T.Vector3(0,1,0);
 // Transition veil is camera-relative; it covers only the midpoint of an optical jump.
 const veilMat=new T.MeshBasicMaterial({color:'#b6dfff',transparent:true,opacity:0,side:T.BackSide,depthTest:false,depthWrite:false});materials.add(veilMat);
 const veil=mesh(new T.SphereGeometry(.7,16,12),veilMat,scene);veil.renderOrder=1000;veil.visible=false;
 let active=false,world:SecretWorld='observatory',awakening=0,time=0,bloomProgress=0;
 const moonDone=new Set<number>(),crystalDone=new Set<number>();
 let whalePhase:'sleeping'|'calling'|'ready'|'boarding'|'riding'|'landed'|'exiting'='sleeping',whaleTime=0,passenger=false,lastYaw=0,remote=false,returning=false,flightFov=65;
 const boardingLook=new T.Quaternion();
 const savedPosition=new T.Vector3(),savedLook=new T.Quaternion(),rideStart=new T.Vector3(),dockExit=new T.Vector3(26,1.65,122);
 const visibility=new Map<T.Object3D,boolean>();let savedFog=scene.fog,savedBackground=scene.background;
 let transition:{time:number;switched:boolean;apply:()=>void}|null=null;
 function isolate(){const room=world==='abyssal'?abyss.root:world==='undercroft'?depth.root:chamber;for(const o of scene.children)if(o!==room&&o!==veil)o.visible=false;room.visible=true;scene.fog=world==='abyssal'?abyss.fog:world==='undercroft'?depth.fog:null;scene.background=world==='abyssal'?abyss.fog.color:world==='undercroft'?depth.fog.color:undergroundBackground;}
 const undergroundBackground=new T.Color('#020515');
 function restoreWorld(){visibility.forEach((v,o)=>o.visible=v);visibility.clear();chamber.visible=false;depth.root.visible=false;abyss.root.visible=false;abyss.reset();scene.fog=savedFog;scene.background=savedBackground;}
 function transform(next:SecretWorld,camera:T.PerspectiveCamera){world=next;installation.visible=next==='observatory';floor.visible=next==='observatory';for(const [name,g] of Object.entries(worlds))g.visible=name===next;camera.position.copy(secretPlaces.chamber).add(new T.Vector3(0,1.65,6));roomLight.color.set(next==='jungle'?'#75ffbd':next==='crystal'?'#c49cff':'#99c8ff');skyMaterial.color.set(next==='jungle'?'#061f20':next==='crystal'?'#110b2c':'#020515');}
 function begin(apply:()=>void){if(transition)return false;transition={time:0,switched:false,apply};return true;}
 function leave(camera:T.PerspectiveCamera){return begin(()=>{active=false;restoreWorld();camera.position.copy(savedPosition);camera.quaternion.copy(savedLook);});}
 function visible(o:T.Object3D){let node:T.Object3D|null=o;while(node){if(!node.visible)return false;node=node.parent;}return true;}
 return {
  exterior,chamber,targets,whale,route,alignment,depth,abyss,
  get inAbyss(){return active&&world==='abyssal';},
  swim(dt:number,camera:T.PerspectiveCamera,intent:{x:number;z:number;vertical:number;boost:boolean}){abyss.swim(dt,camera,intent);},
  get active(){return active||remote;},get world(){return world;},get ownsPassenger(){return passenger;},get ownsMotion(){return passenger||!!transition;},get whalePhase(){return whalePhase;},get transitioning(){return !!transition;},
  setLocale(locale:string){depth.setLocale(locale);},
  get voyageProgress(){return whalePhase==='riding'?voyageProgress(whaleTime/voyageDuration):whalePhase==='landed'?1:0;},
  get returning(){return returning;},
  get floorEye(){return secretPlaces.chamber.y+1.65;},
  get busy(){return active||remote||passenger||!!transition;},get onRemoteIsland(){return remote;},get inDepth(){return active&&world==='undercroft';},
  get discoveries(){return {moon:moonDone.size,crystal:crystalDone.size,jungle:bloomProgress};},
  setExteriorVisible(value:boolean){exterior.visible=value&&!active;},
  hint(action:string,locale='en'){
   if(action.startsWith('abyss:'))return action==='abyss:enter'?'Enter The Abyssal Labyrinth · flooded exploration':'Return to the island';
   const d=discoveryCopy[locale==='de'||locale==='ru'?locale:'en'];
   if(action.startsWith('depth:')){const i=Number(action.split(':')[2]);return (action.includes(':exit:')?d.ascend:d.descend)+' · '+(depthConnections[i]?.name[locale==='de'?1:locale==='ru'?2:0]||d.archive);}
   if(action==='call'||action==='ride')return passenger?d.disembark:whalePhase==='calling'?d.approaching:remote?d.return:d.depart;
   const c=({en:{turn:'Celestial Observatory · turn orbital plane',reset:'Reset the star lens',tuning:'Focus each plane: 1 · 2 · 3',revealing:'Alignment achieved · the star lens unfolds',observing:'Observation mode · explore the constellation'},de:{turn:'Himmelsobservatorium · Bahnebene drehen',reset:'Sternlinse zurücksetzen',tuning:'Ebenen fokussieren: 1 · 2 · 3',revealing:'Ausrichtung erreicht · die Sternlinse öffnet sich',observing:'Beobachtungsmodus · Sternbild erkunden'},ru:{turn:'Небесная обсерватория · повернуть плоскость',reset:'Сбросить звёздную линзу',tuning:'Настройте плоскости: 1 · 2 · 3',revealing:'Совмещение достигнуто · линза раскрывается',observing:'Режим наблюдения · изучите созвездие'}} as const)[locale==='de'||locale==='ru'?locale:'en'];
   if(action.startsWith('align:'))return action==='align:reset'?c.reset+' · '+c[alignment.phase]:c.turn+' '+(Number(action.slice(6))+1)+' · '+alignment.planes.join(' / ')+' · '+c[alignment.phase];
   return ({enter:'Enter the secret universe',wake:'Wake the universe',moon:'Enter the Moon',crystal:'Enter the Crystal Planet',jungle:'Enter the Jungle Planet',home:world==='observatory'?'Return to the rooftop':'Return to the observatory',call:whalePhase==='sleeping'?'Call the Cloud Whale':whalePhase==='calling'?'Watch the clouds…':'Ride with the Cloud Whale',ride:passenger?'Return to the garden':'Ride with the Cloud Whale'} as Record<string,string>)[action]||'Touch the resonating crystal';},
  pick(ray:T.Raycaster){return ray.intersectObjects(targets,false).find(h=>visible(h.object));},
  canActivate(action:string,p:T.Vector3){if(transition)return false;if(action==='abyss:enter')return !active&&!remote&&!passenger&&p.distanceTo(abyssalStation)<6;if(action==='abyss:exit')return active&&world==='abyssal'&&p.distanceTo(abyss.spawn.clone().add(new T.Vector3(0,0,2.85)))<6;if(action.startsWith('depth:')){const c=depthConnections[Number(action.split(':')[2])];if(!c)return false;return action.includes(':exit:')?active&&world==='undercroft'&&p.distanceTo(new T.Vector3(...c.below))<5:!active&&!remote&&!passenger&&p.distanceTo(new T.Vector3(...c.surface))<5;}if(action.startsWith('align:'))return !active&&!passenger&&p.distanceTo(secretPlaces.entrance)<6;if(action==='enter')return !active&&!passenger&&p.distanceTo(secretPlaces.entrance)<4.5;if(action==='home')return active&&world!=='undercroft';if(action==='call'||action==='ride')return !active&&(passenger?whalePhase==='landed':p.distanceTo(remote?voyageExit:secretPlaces.call)<7&&(whalePhase==='sleeping'||whalePhase==='ready'));return active&&(action==='wake'||awakening>.75);},
  activate(action:string,camera:T.PerspectiveCamera){
   if(!this.canActivate(action,camera.position))return false;
   if(action==='abyss:exit')return leave(camera);
   if(action==='abyss:enter')return begin(()=>{savedPosition.copy(camera.position);savedLook.copy(camera.quaternion);savedFog=scene.fog;savedBackground=scene.background;scene.children.forEach(o=>visibility.set(o,o.visible));active=true;world='abyssal';abyss.reset();camera.position.copy(abyss.spawn);camera.lookAt(abyss.spawn.clone().add(new T.Vector3(0,0,-10)));isolate();});
   if(action.startsWith('depth:')){const c=depthConnections[Number(action.split(':')[2])]!;if(action.includes(':exit:'))return begin(()=>{active=false;restoreWorld();camera.position.fromArray(c.surface);camera.lookAt(c.surface[0],c.surface[1],c.surface[2]+8);});return begin(()=>{savedPosition.copy(camera.position);savedLook.copy(camera.quaternion);savedFog=scene.fog;savedBackground=scene.background;scene.children.forEach(o=>visibility.set(o,o.visible));active=true;world='undercroft';camera.position.fromArray(c.below);camera.lookAt(2,-57,2);isolate();});}
   if(action.startsWith('align:')){if(action==='align:reset'){alignment.reset();return true;}return alignment.turn(Number(action.slice(6)));}
   if(action==='enter')return begin(()=>{savedPosition.copy(camera.position);savedLook.copy(camera.quaternion);savedFog=scene.fog;savedBackground=scene.background;scene.children.forEach(o=>visibility.set(o,o.visible));active=true;transform('observatory',camera);camera.lookAt(secretPlaces.chamber.clone().add(new T.Vector3(0,2,0)));isolate();});
   if(action==='home')return world==='observatory'?leave(camera):begin(()=>transform('observatory',camera));
   if(action==='wake'){awakening=Math.max(.01,awakening);return true;}
   if(destinations.includes(action as SecretWorld))return begin(()=>transform(action as SecretWorld,camera));
   if(action.startsWith('crystal:')){crystalDone.add(Number(action.slice(8)));return true;}
   if(action==='call'||action==='ride'){
    if(whalePhase==='sleeping'){whalePhase='calling';whaleTime=0;whale.visible=true;}
    else if(whalePhase==='ready'){whalePhase='boarding';whaleTime=0;passenger=true;rideStart.copy(camera.position);boardingLook.copy(camera.quaternion);lastYaw=whale.rotation.y;returning=remote;flightFov=camera.fov;}
    else if(whalePhase==='landed'){whalePhase='exiting';whaleTime=0;rideStart.copy(camera.position);}
    return true;
   }return false;
  },
  returnHome(camera:T.PerspectiveCamera){if(remote&&!passenger&&!transition){if(camera.position.distanceTo(voyageExit)>7)return false;return this.activate('call',camera);}if(active&&!transition)return world==='observatory'||world==='undercroft'||world==='abyssal'?leave(camera):begin(()=>transform('observatory',camera));return false;},
  move(p:T.Vector3,delta:T.Vector3){if(remote){moveOnVoyageIsland(p,delta);return;}if(world==='abyssal')return;if(world==='undercroft'){depth.move(p,delta);return;}p.add(delta);const local=p.clone().sub(secretPlaces.chamber),r=Math.hypot(local.x,local.z),limit=10.1;if(r>limit){p.x=local.x*limit/r;p.z=local.z*limit/r;}
   const obstacles: {x:number;z:number;r:number}[]=world==='observatory'?[{x:0,z:0,r:2.1}]:world==='crystal'?[...crystalObstacles,...crystalObjects.map(o=>({x:o.position.x,z:o.position.z,r:1.15}))]:world==='jungle'?jungleObstacles:[];
   for(const o of obstacles){const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz);if(d<o.r){p.x=o.x+(d?dx/d:1)*o.r;p.z=o.z+(d?dz/d:0)*o.r;}}
   p.y=secretPlaces.chamber.y+1.65;},
  update(dt:number,reduced:boolean,camera:T.PerspectiveCamera,paused=false){
   let turn=0,restored=false;if(active)isolate();if(paused)return {changed:false,turn,restored};dt=Math.min(Math.max(0,dt),.1);time+=dt;
   alignment.update(dt);
   lensPlanes.forEach((o,i)=>{const target=alignment.planes[i]!*Math.PI/2-(i+1)*Math.PI/2;o.rotation.set(i===0?target:0,i===1?target:0,i===2?target:0);o.scale.setScalar(1+alignment.progress*(.3+i*.12));});
   unfolded.forEach((o,i)=>{const a=i*Math.PI/3;o.visible=alignment.progress>0;o.position.set(Math.cos(a)*alignment.progress*1.7,Math.sin(a)*alignment.progress*1.7,0);o.scale.setScalar(alignment.progress);});
   lensCore.scale.setScalar(1+alignment.progress*1.4);lensCore.rotation.y=reduced?0:time*.12;
   starLens.visible=alignment.progress>0;starLensMat.opacity=alignment.progress*.9;
   beacon.rotation.z=time*.2;callHalo.scale.setScalar(1+Math.sin(time*1.7)*.08);
   if(transition){transition.time+=dt;const t=Math.min(1,transition.time/(reduced?.65:1.6));veil.visible=true;veil.position.copy(camera.position);veilMat.opacity=Math.sin(Math.PI*t);if(t>=.5&&!transition.switched){transition.switched=true;transition.apply();restored=true;veil.position.copy(camera.position);}if(t>=1){transition=null;veil.visible=false;}}
   if(active&&world==='undercroft')depth.update(dt,reduced,camera.position);
   if(active&&world==='abyssal')abyss.update(dt,reduced);
   if(active&&world!=='undercroft'&&world!=='abyssal'){isolate();const local=camera.position.clone().sub(secretPlaces.chamber);
    if(world==='observatory'){
     if(Math.hypot(local.x,local.z)<5.8||awakening>0)awakening=Math.min(1,awakening+dt*.3);
     engine.scale.setScalar(.35+awakening*.65);engine.rotation.y=time*.3;
     orbitRings.forEach((o,i)=>{o.visible=awakening>i*.2;o.scale.setScalar(.15+.85*skyEase(awakening));if(!reduced)o.rotation.z+=dt*(.08+i*.04);});holograms.forEach((p,i)=>{p.scale.setScalar(.15+awakening*.4);p.position.y=1.6+Math.sin(time*.7+i)*.18;});roomLight.intensity=8+awakening*37;
    }else if(world==='moon'){
     pads.forEach((p,i)=>{if(Math.hypot(local.x-p.position.x,local.z-p.position.z)<1&&local.y>2.05)moonDone.add(i);p.material=moonDone.has(i)?gold:cyan;constellation[i]!.visible=moonDone.has(i);});constellationLines.visible=moonDone.size===3;if(!reduced)dust.rotation.y+=dt*.025;
    }else if(world==='crystal'){
     crystalObjects.forEach((o,i)=>{o.rotation.y+=reduced?0:dt*.35;o.material=crystalDone.has(i)?gold:violet;});const opacity=(poly.material as T.MeshBasicMaterial);opacity.opacity=T.MathUtils.damp(opacity.opacity,crystalDone.size===3?1:crystalDone.size*.2,2,dt);core.scale.setScalar(.01+opacity.opacity);if(!reduced)crystalCore.rotation.y+=dt*.15;
    }else{
     if(Math.hypot(local.x,local.z+2)<3.5)bloomProgress=Math.min(1,bloomProgress+dt*.4);petals.forEach(p=>p.rotation.x=skyEase(bloomProgress)*1.25);bloom.scale.setScalar(1+bloomProgress*.65);
    }
   }
   if(whalePhase!=='sleeping'){
    whaleTime+=dt;callingMist.visible=whalePhase==='calling';callingWave.scale.setScalar(.6+(whaleTime%3)/3*.7);mistMaterial.opacity=.18+.1*Math.sin(whaleTime*1.5);
    dockPoint.copy(remote?voyageDock:secretPlaces.dock);
    if(whalePhase==='calling'){
     const t=skyEase(whaleTime/7);fromPoint.set(45,-75,196);whale.position.lerpVectors(fromPoint,secretPlaces.dock,t);whale.rotation.y=Math.PI*(1-t);if(whaleTime>=7){whalePhase='ready';whaleTime=0;}
    }else if(whalePhase==='boarding'){
     whale.position.copy(dockPoint);route.getTangentAt(returning?1:0,heading);if(returning)heading.negate();
     lastYaw=Math.atan2(-heading.x,-heading.z);whale.rotation.set(0,lastYaw,0);whale.updateMatrixWorld(true);
     whale.localToWorld(seatPoint.set(0,4.3,-5.8));desiredLook.setFromAxisAngle(up,lastYaw);
     const u=skyEase(whaleTime/2.4);camera.position.lerpVectors(rideStart,seatPoint,u);camera.quaternion.slerpQuaternions(boardingLook,desiredLook,u);restored=true;
     if(whaleTime>=2.4){whalePhase='riding';whaleTime=0;}
    }else if(whalePhase==='riding'){
     const progress=voyageProgress(whaleTime/voyageDuration),u=returning?1-progress:progress;
     route.getPointAt(u,whale.position);route.getTangentAt(u,heading);if(returning)heading.negate();
     const yaw=Math.atan2(-heading.x,-heading.z);lastYaw+=Math.atan2(Math.sin(yaw-lastYaw),Math.cos(yaw-lastYaw))*(1-Math.exp(-dt*3));
     // Creature remains level; camera follows a long look-ahead with bounded pitch and no roll.
     whale.rotation.set(0,lastYaw,0);whale.updateMatrixWorld(true);whale.localToWorld(camera.position.set(0,4.3,-5.8));
     const pitch=reduced?0:T.MathUtils.clamp(Math.asin(heading.y)*.38,-.17,.17);camera.rotation.set(pitch,lastYaw,0,'YXZ');restored=true;
     const speed=route.getLength()/voyageDuration*Math.min(1,whaleTime/(voyageDuration*.16),(voyageDuration-whaleTime)/(voyageDuration*.16))/(1-.16);
     const fov=flightFov+(reduced?0:Math.min(7,Math.max(0,speed)*.23));if(Math.abs(camera.fov-fov)>.03){camera.fov=fov;camera.updateProjectionMatrix();}
     voyage.update(dt,reduced,true,time,speed);
     if(progress>=1){remote=!returning;whalePhase='landed';whaleTime=0;camera.fov=flightFov;camera.updateProjectionMatrix();}
    }else if(whalePhase==='exiting'){
     camera.position.lerpVectors(rideStart,remote?voyageExit:dockExit,skyEase(whaleTime/2));
     if(whaleTime>=2){camera.position.copy(remote?voyageExit:dockExit);camera.lookAt(remote?-880:26,remote?113:2,remote?930:105);passenger=false;whalePhase='ready';whaleTime=0;restored=true;}
    }else{
     whale.position.copy(dockPoint);whale.rotation.y=lastYaw;whale.updateMatrixWorld(true);
     if(passenger)whale.localToWorld(camera.position.set(0,4.3,-5.8));
    }
    if(!reduced){tail.rotation.x=Math.sin(time*.8)*.09;fins.forEach((f,i)=>f.rotation.z=Math.sin(time*.6+i*.5)*.06*(i?1:-1));}
   }
   if(whalePhase!=='riding')voyage.update(dt,reduced,false,time,0);
   return {changed:active||remote||whalePhase!=='sleeping'||!!transition||camera.position.distanceTo(secretPlaces.entrance)<20||camera.position.distanceTo(secretPlaces.call)<20,turn,restored};
  },
  dispose(){if(active)restoreWorld();depth.dispose();abyss.dispose();voyage.dispose();exterior.removeFromParent();chamber.removeFromParent();veil.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());targets.length=0;for(const o of ownedSolids){const i=allSolids.indexOf(o);if(i>=0)allSolids.splice(i,1);}},
 };
}

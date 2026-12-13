import { familyKnowledge } from '../../shared/family-knowledge.js';
import * as T from 'three';
import { createChildCharacter } from './child-character';
import { familyNodes as legacyNodes, familyRoute as legacyRoute, familySpots as legacySpots, familyGroundHeight as legacyHeight, type ActivitySpot } from './family-navigation';
import { createFamilyLife, separatedStep } from './family-life';
import { createCollision } from './collision';
import type { PhysicalObjectRegistry } from './tree/physical-objects';
import type { CharacterVisual } from './character-assets';

/** Stable identity and navigation; visuals are loaded independently from licensed assets. */
export const familyMembers=[
 {id:'igal',name:'Igal',x:70,z:6,hair:'#302a26',shirt:'#232a30',pants:'#455461',style:'short',skin:'#dfaf91'},
 {id:'anastasia',name:'Anastasia',x:82,z:6,hair:'#80603e',shirt:'#e7dfce',pants:'#30343b',style:'bun',skin:'#e6b79a'},
 {id:'amelia',name:'Amelia',x:96,z:6,hair:'#493326',shirt:'#b4a0b8',pants:'#344754',style:'long',skin:'#e7b6a1'},
 {id:'nataniel',name:'Nataniel',x:73,z:32,hair:'#ad9065',shirt:'#8c4154',pants:'#536578',style:'tousled',skin:'#f0c7ac'},
 {id:'adriel',name:'Adriel',x:94,z:32,hair:'#b99962',shirt:'#985359',pants:'#737e9a',style:'tousled',skin:'#f0c6ab'},
] .map(spec=>({...spec,age:familyKnowledge[spec.id]!.age,height:familyKnowledge[spec.id]!.height}));
export interface FamilyNavigation {
 nodes:readonly (readonly [number,number,number?])[]; route:(from:number,to:number)=>number[]; spots:ActivitySpot[];
 height:(x:number,z:number)=>number; move:(position:T.Vector3,delta:T.Vector3)=>void;
 gather:readonly [number,number]; play:number[]; childItinerary:number[]; adultItinerary:number[];
}
export function createFamily(scene:T.Scene,solids:T.Mesh[]=[],rides:Partial<Record<number,{boardNpc:(person:T.Object3D)=>boolean;npcPassenger:boolean}>>={},navigation?:FamilyNavigation,carryRegistry?:PhysicalObjectRegistry){
 const familyNodes=navigation?.nodes||legacyNodes,familyRoute=navigation?.route||legacyRoute,familySpots=navigation?.spots||legacySpots,familyGroundHeight=navigation?.height||legacyHeight;
 const gather=navigation?.gather||[48,6],playNodes=navigation?.play||[48,49,51,49,48,50];
 const root=new T.Group();root.name='Family · inhabitants';scene.add(root);
 const geometries:T.BufferGeometry[]=[],materials:T.Material[]=[];
 const childVisuals:ReturnType<typeof createChildCharacter>[]=[];
 const people=familyMembers.map((spec,index)=>{
  const person=new T.Group();person.name=spec.name;person.userData={npc:spec.id,age:spec.age};person.position.set(navigation?familyNodes[index]![0]!:spec.x,navigation?familyNodes[index]![2]||0:0,navigation?familyNodes[index]![1]!:spec.z);root.add(person);
  const body=new T.Group();person.add(body);
  const geometry=new T.BoxGeometry(.62,spec.height,.42);geometries.push(geometry);
  const material=new T.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false});materials.push(material);
  const target=new T.Mesh(geometry,material);target.position.y=spec.height/2;target.userData={npc:spec.id,noCollision:true};target.visible=typeof window==='undefined';person.add(target);solids.push(target);
  const childVisual=spec.age<10?createChildCharacter(spec):undefined;if(childVisual){body.add(childVisual.root);childVisuals.push(childVisual);target.visible=true;}
  return {spec:{...spec,homeRoom:spec.id,model:spec.age<10?'purpose-built-child':'quaternius-humanoid',animationSet:spec.age<10?'articulated-child':'skeletal',ageCategory:spec.age<5?'toddler':spec.age<10?'child':spec.age<18?'teen':'adult',reaction:'wave',navigation:'arrival-ground-floor'},person,body,target,visual:childVisual as CharacterVisual|undefined,phase:index*1.7,near:false,node:index,route:[] as number[],wait:5+index*4,reaction:0,blocked:0,cycle:0,state:'idle',destination:index,activity:'observing',facing:0,seatHeight:0,seatAnchor:undefined as readonly [number,number,number]|undefined,pace:1,seatBlend:0,proximityCooldown:0,greetTarget:null as T.Vector3|null,speed:0,visualPace:0,playStep:0,lookTime:0,socialTime:0,riding:false,rideCooldown:0};
 });
 let disposed=false,assets:Awaited<ReturnType<typeof import('./character-assets')['loadCharacterAssets']>>|undefined;
 const assetStatus={state:'loading' as 'loading'|'ready'|'error',error:''};
 const ready=typeof window==='undefined'?Promise.resolve():import('./character-assets').then(async module=>{
  assets=await module.loadCharacterAssets();
  if(disposed){assets.dispose();return;}
  for(const p of people){if(p.visual)continue;p.visual=assets.create(p.spec);p.body.add(p.visual.root);p.target.visible=true;}
  assetStatus.state='ready';
 }).catch(error=>{assetStatus.state='error';assetStatus.error=String(error);console.error('Family character loading failed',error);});
 const collision=navigation?.move||createCollision(solids.filter(m=>!m.userData.npc),'family');
 let carried:typeof people[number]|undefined;const carryOrigin=new T.Vector3(),carryFeet=new T.Vector3(),carryDirection=new T.Vector3();
 function putDown(force=false){if(!carried)return false;const p=carried;let best=-1,distance=2.2;familyNodes.forEach(([x,z,y=0],i)=>{if(Math.abs(y-carryFeet.y)>.3&&!force)return;const d=Math.hypot(x-carryFeet.x,z-carryFeet.z);if(d>=distance)return;
   if(!force){const probe=carryFeet.clone();probe.y+=1.65;const step=new T.Vector3(x-probe.x,0,z-probe.z).multiplyScalar(.1);for(let n=0;n<10;n++)navigation!.move(probe,step);if(Math.hypot(probe.x-x,probe.z-z)>.05||Math.abs(probe.y-1.65-y)>.3)return;}if(d<distance&&!people.some(q=>q!==p&&Math.abs(q.person.position.y-y)<1&&Math.hypot(q.person.position.x-x,q.person.position.z-z)<.7)){best=i;distance=d;}});
  if(best<0&&!force)return false;if(best<0){p.person.position.copy(carryOrigin);best=p.node;}else{const [x,z,y=0]=familyNodes[best]!;p.person.position.set(x,y,z);}
  p.node=best;p.route=[];p.destination=best;p.wait=3;p.state='observing';p.activity='observing';p.seatBlend=0;p.seatAnchor=undefined;p.body.position.set(0,0,0);p.body.rotation.set(0,0,0);p.visual?.update(.2,false,false,true,0,.45,0,'carry-release');if(carryRegistry){carryRegistry.update('harmony.family.'+p.spec.id,{position:p.person.position.toArray()});carryRegistry.release('harmony.family.'+p.spec.id);}carried=undefined;return true;
 }
 let conversationId:string|null=null,conversationPhase='listening';
 const probe=new T.Vector3(),delta=new T.Vector3(),absentPlayer=new T.Vector3(1e6,1e6,1e6);
 const life=createFamilyLife();let decision=0;
 let nextSocial=65,socialPair=0;
 const animationAge=new Map<string,number>();
 let clock=0,nextPlay=32,playPhase:'rest'|'gathering'|'playing'|'regrouping'='rest',playUntil=0;
 const siblings=people.filter(p=>p.spec.age<10);
 function sendTo(p:typeof people[number],node:number){p.destination=node;p.wait=0;p.activity='observing';p.route=[p.node,...familyRoute(p.node,node)];}

 return {root,people,ready,assetStatus,life,get carried(){return carried?.spec.id;},putDown,recoverCarry(){return putDown(true);},pickup(id:string,player:T.Vector3){const p=people.find(p=>p.spec.id===id);if(!navigation||carryRegistry?.held||carried||!p?.visual||p.riding||p.person.position.distanceTo(player)>3.5)return false;if(carryRegistry){const id='harmony.family.'+p.spec.id;if(!carryRegistry.get(id))carryRegistry.register({version:1,id,type:'family-passenger',reconstruction:{person:p.spec.id},appearance:{},origin:'tiferet:harmony',island:'tiferet',environment:'harmony',position:p.person.position.toArray(),rotation:[0,p.person.rotation.y,0],scale:[1,1,1],capabilities:{pickup:true,rotate:false,throw:false},state:'placed',persistent:false});carryRegistry.pickup(id);}
 if(p.spec.age<10){playPhase='rest';nextPlay=clock+260;life.cancel('nataniel');}carried=p;carryOrigin.copy(p.person.position);carryFeet.copy(player);carryFeet.y-=1.65;life.cancel(id);p.route=[];p.reaction=0;p.speed=0;p.seatAnchor=undefined;p.body.position.set(0,0,0);p.body.rotation.set(0,0,0);return true;},carry(camera:T.Camera,dt:number,reduced:boolean){if(!carried)return;const p=carried;carryFeet.copy(camera.position);carryFeet.y-=1.65;camera.getWorldDirection(carryDirection);carryDirection.y=0;carryDirection.normalize();const narrow=camera instanceof T.PerspectiveCamera&&camera.aspect<.8,side=narrow?.08:.4;p.person.position.copy(camera.position).addScaledVector(carryDirection,narrow?1:.85);p.person.position.x+=carryDirection.z*side;p.person.position.z-=carryDirection.x*side;p.person.position.y=camera.position.y-1.10;p.person.rotation.y=Math.atan2(-carryDirection.x,-carryDirection.z);p.body.position.set(0,0,0);p.state='carried';p.visual?.update(dt,false,false,reduced,1,.45,0,'carried');},converse(id:string|null,phase='listening'){conversationId=id;conversationPhase=phase;if(id)life.cancel(id);},activate(id:string){const p=people.find(p=>p.spec.id===id);if(p&&root.visible&&p.reaction<=0){p.greetTarget=null;p.reaction=2.4;p.state='reacting';}},update(now:number,dt:number,reduced:boolean,player:T.Vector3,enabled=true){if(disposed)return false;root.visible=enabled;if(!enabled&&navigation)return false;if(!enabled)player=absentPlayer;dt=Math.min(Math.max(dt,0),.2);clock+=dt;
  decision-=dt;
  life.update(dt,m=>{const a=people.find(p=>p.spec.id===m.a)!,b=people.find(p=>p.spec.id===m.b)!;return !a.route.length&&!b.route.length&&(m.kind==='play'?gather.includes(a.node)&&gather.includes(b.node):a.person.position.distanceTo(b.person.position)<4.5);});
  if(decision<=0){decision=.75;
   const available=people.filter(p=>p!==carried&&!p.riding&&p.spec.id!==conversationId&&!life.owns(p.spec.id)&&p.seatBlend<.02&&p.wait>3&&p.activity!=='sitting');
   for(const a of available){const b=available.find(b=>b!==a&&a.person.position.distanceTo(b.person.position)<5);if(b){life.reserve(a.spec.id,b.spec.id,'conversation');break;}}
  }
  if(clock>=nextSocial){nextSocial=clock+100;const adults=people.slice(0,3),a=adults[socialPair++%3]!,b=adults[socialPair%3]!;
   if([a,b].every(p=>!p.route.length&&p.wait>3&&p!==carried&&!p.riding&&p.spec.id!==conversationId&&p.seatBlend<.02)&&life.reserve(a.spec.id,b.spec.id,'conversation')){sendTo(a,gather[0]!);sendTo(b,gather[1]!);}
  }
  // A small deterministic family routine, sharing the same audited navigation graph.
  if(playPhase==='rest'&&clock>=nextPlay&&!siblings.some(p=>p===carried||conversationId===p.spec.id)&&life.reserve('nataniel','adriel','play')){
   playPhase='gathering';playUntil=clock+240;siblings.forEach((p,i)=>{p.playStep=0;sendTo(p,i?gather[1]!:gather[0]!);});
  }
  if(playPhase==='gathering'&&siblings.every(p=>!p.route.length&&gather.includes(p.node))){playPhase='playing';playUntil=clock+30.4;siblings.forEach(p=>{p.wait=2.4;p.reaction=2.4;p.greetTarget=siblings.find(q=>q!==p)!.person.position;});}
  if(playPhase==='playing'&&clock>playUntil&&!siblings.some(p=>p===carried||conversationId===p.spec.id)){playPhase='regrouping';playUntil=clock+120;siblings.forEach((p,i)=>{p.pace=1;sendTo(p,i?gather[1]!:gather[0]!);});}
  if(playPhase!=='rest'&&((playPhase==='regrouping'&&siblings.every(p=>!p.route.length&&gather.includes(p.node)))||clock>playUntil||siblings.some(p=>conversationId===p.spec.id))){playPhase='rest';nextPlay=clock+260;life.cancel('nataniel');siblings.forEach((p,i)=>{p.pace=1;sendTo(p,i?gather[1]!:gather[0]!);p.wait=3;if(!conversationId){p.reaction=2.4;p.greetTarget=siblings.find(q=>q!==p)!.person.position;}});}

  for(const p of people){
   if(p===carried)continue;
   p.rideCooldown=Math.max(0,p.rideCooldown-dt);
   if(p.riding){const ride=rides[p.node];if(ride?.npcPassenger){p.state='riding';p.seatBlend=T.MathUtils.damp(p.seatBlend,p.node===52?1:0,5,dt);if(enabled)p.visual?.update(dt,false,false,reduced,p.seatBlend,.85,0,'observing');continue;}p.riding=false;p.wait=5;p.rideCooldown=300;}
   if(rides[p.node]&&!p.route.length&&p.seatBlend<.02&&conversationId!==p.spec.id&&p.person.position.distanceTo(player)>6&&p.rideCooldown<=0&&rides[p.node]!.boardNpc(p.person)){life.cancel(p.spec.id);p.seatAnchor=undefined;p.riding=true;continue;}
   const meeting=life.owns(p.spec.id);const partner=meeting?people.find(q=>q.spec.id===(meeting.a===p.spec.id?meeting.b:meeting.a)):undefined;
   if(p.spec.age<10&&playPhase==='regrouping'&&!p.route.length)p.wait=Math.max(p.wait,1);
   if(meeting?.kind==='conversation'&&meeting.stage==='approach'&&!p.route.length)p.wait=Math.max(p.wait,1);
   const distance=p.person.position.distanceTo(player);p.near=distance<3.5&&(navigation?Math.abs(player.y-1.65-p.person.position.y)<1:player.y<4);
   let walking=false;
   if(conversationId===p.spec.id){p.state=conversationPhase;p.reaction=0;}
   else if(meeting&&partner&&meeting.kind==='conversation'&&meeting.stage!=='approach'){
    p.facing=Math.atan2(partner.person.position.x-p.person.position.x,partner.person.position.z-p.person.position.z);
    p.person.rotation.y+=Math.atan2(Math.sin(p.facing-p.person.rotation.y),Math.cos(p.facing-p.person.rotation.y))*(1-Math.exp(-dt*3));
    p.state=meeting.stage==='greet'?'greeting':meeting.stage==='exchange'&&((meeting.turn===0)===(meeting.a===p.spec.id))?'chatting':'listening';
    p.wait=Math.max(p.wait,3);
   }
   else if(p.reaction>0){p.reaction=Math.max(0,p.reaction-dt);p.state='reacting';}
   else if(p.near&&p.proximityCooldown<=0){p.greetTarget=null;p.reaction=2.4;p.proximityCooldown=40+people.indexOf(p)*3;p.state='greeting';}
   else if(p.wait>0){
    const angle=Math.atan2(Math.sin(p.facing-p.person.rotation.y),Math.cos(p.facing-p.person.rotation.y));
    p.state=p.activity==='sitting'&&Math.abs(angle)>.08?'aligning':p.activity;
    if(p.state!=='aligning')p.wait-=dt;
    if(p.seatBlend<.02)p.person.rotation.y+=angle*(1-Math.exp(-dt*2));
   }
   else if(p.seatBlend>.02){p.state='standing-up';}

   else {
    if(!p.route.length){
     const index=people.indexOf(p);p.cycle++;
     const available=familySpots.filter(s=>(!s.owner||s.owner===p.spec.id)&&(!s.seatHeight||s.seatHeight<p.spec.height*.36)&&people.filter(other=>other!==p&&other.destination===s.node).length<s.capacity);
     // Stagger a nearby seated pause every third choice; retain home returns and
     // the existing varied destinations between pauses. Never reserve an occupied seat.
     const nearbySeats=available.filter(s=>s.activity==='sitting'&&s.node!==p.node).sort((a,b)=>{
      const distance=(node:number)=>familyRoute(p.node,node).reduce((total,next,i,path)=>{const previous=familyNodes[i?path[i-1]!:p.node]!,point=familyNodes[next]!;return total+Math.hypot(point[0]-previous[0],point[1]-previous[1]);},0);
      return distance(a.node)-distance(b.node);
     });
     const seat=p.cycle===1||(p.cycle+index)%3===1?nearbySeats[0]:undefined;
     const child=p.spec.age<10,playing=child&&playPhase==='playing';
     const itinerary=child?(navigation?.childItinerary||[50,28,51,42,6,39]):(navigation?.adultItinerary||[48,49,52,42,45,44,28]);
     const preferred=itinerary[(Math.floor(p.cycle/2)+index)%itinerary.length]!;
     const leader=siblings[0]!;const following=playing&&p===siblings[1];
     const node=playNodes[(following?Math.max(0,leader.playStep-1):p.playStep++)%playNodes.length]!;
     const spot=(playing?familySpots.find(s=>s.node===node):undefined)||
      (child&&playPhase==='gathering'?familySpots.find(s=>s.node===(index===3?gather[0]:gather[1])):undefined)||
      (p.cycle%6===0?available.find(s=>s.node===index):undefined)||seat||available.find(s=>s.node===preferred)||available[(p.cycle*7+index*3)%available.length];
     if(spot){p.destination=spot.node;p.activity=spot.activity;p.facing=spot.facing;p.seatHeight=spot.seatHeight||0;p.seatAnchor=spot.seatAnchor;p.pace=playing?(p.spec.age<5?1.65:1.9):p.cycle%5===0?1.12:1;p.route=familyRoute(p.node,spot.node);if(!p.route.length)p.wait=playing?.5:spot.stay;}

    }
    const next=p.route[0];if(next!==undefined){const [x,z]=familyNodes[next]!;delta.set(x-p.person.position.x,0,z-p.person.position.z);const distance=delta.length();
     if(distance<.005&&separatedStep(p.person.position.x,p.person.position.z,delta.x,delta.z,p.spec.age<10?.22:.32,people.filter(q=>q!==p&&q!==carried&&!q.riding&&(!navigation||Math.abs(q.person.position.y-p.person.position.y)<1.9)).map(q=>({x:q.person.position.x,z:q.person.position.z,radius:q.spec.age<10?.22:.32})))===1){p.person.position.set(x,navigation?familyNodes[next]![2]||0:familyGroundHeight(x,z),z);p.node=next;p.route.shift();p.blocked=0;if(!p.route.length)p.wait=p.spec.age<10&&playPhase==='playing'?.6:(familySpots.find(s=>s.node===p.destination)?.stay||12)*(.8+(p.cycle%5)*.1);}
     else {
      const base=p.spec.age<5?.72:p.spec.age<10?.88:p.spec.id==='anastasia'?.86:p.spec.id==='amelia'?.96:.9;
      const targetSpeed=Math.min(base*p.pace,p.route.length===1?Math.sqrt(3.6*distance):Infinity);
      // Exact integral of exponential acceleration keeps displacement frame-rate independent.
      const travelled=targetSpeed*dt+(p.speed-targetSpeed)*(1-Math.exp(-5*dt))/5;
      p.speed=T.MathUtils.damp(p.speed,targetSpeed,5,dt);
      const heading=Math.atan2(delta.x,delta.z),turn=Math.atan2(Math.sin(heading-p.person.rotation.y),Math.cos(heading-p.person.rotation.y));
      const turnPace=Math.max(0,Math.cos(turn));
      delta.multiplyScalar(Math.min(distance,travelled*turnPace)/distance);
      // Shared swept collision prevents wall/furniture penetration; wait and retry a blocked edge.
      probe.copy(p.person.position);probe.y=navigation?p.person.position.y+1.65:1.65;
      const bodies=people.filter(q=>q!==p&&q!==carried&&!q.riding&&(!navigation||Math.abs(q.person.position.y-p.person.position.y)<1.9)).map(q=>({x:q.person.position.x,z:q.person.position.z,radius:q.spec.age<10?.22:.32}));
      let fraction=separatedStep(probe.x,probe.z,delta.x,delta.z,p.spec.age<10?.22:.32,bodies);
      // A stable right-hand sidestep frees head-on paths without accumulated forces.
      if(fraction<.1){const side=delta.clone().set(-delta.z,0,delta.x).normalize().multiplyScalar(Math.min(.035,dt*.35));fraction=separatedStep(probe.x,probe.z,side.x,side.z,p.spec.age<10?.22:.32,bodies);delta.copy(side);}
      delta.multiplyScalar(fraction);collision(probe,delta);
      if(Math.hypot(probe.x-p.person.position.x,probe.z-p.person.position.z)<.001){p.blocked+=dt;if(p.blocked>2){p.route=[p.node,...familyRoute(p.node,p.destination)];p.wait=1+people.indexOf(p)*.3;p.blocked=0;}}
      else {p.visualPace=Math.hypot(probe.x-p.person.position.x,probe.z-p.person.position.z)/Math.max(.001,dt)/(p.spec.age<10?.75:.9);p.person.position.set(probe.x,navigation?probe.y-1.65:familyGroundHeight(probe.x,probe.z),probe.z);walking=true;p.blocked=0;}
      const target=heading;p.person.rotation.y+=Math.atan2(Math.sin(target-p.person.rotation.y),Math.cos(target-p.person.rotation.y))*(1-Math.exp(-dt*5));
     }
    }p.state=walking?(p.destination===people.indexOf(p)?'returning-home':'walking'):'idle';
   }
   if((p.reaction>0||conversationId===p.spec.id)&&p.seatBlend<.02){const look=conversationId===p.spec.id?player:p.greetTarget||player;const target=Math.atan2(look.x-p.person.position.x,look.z-p.person.position.z);p.person.rotation.y+=Math.atan2(Math.sin(target-p.person.rotation.y),Math.cos(target-p.person.rotation.y))*(1-Math.exp(-dt*4));}
   if(conversationId===p.spec.id&&!reduced){p.body.rotation.z=Math.sin(now/450+p.phase)*(conversationPhase==='thinking'?.012:conversationPhase==='responding'?.025:.005);}else p.body.rotation.z=T.MathUtils.damp(p.body.rotation.z,0,5,dt);
   if(!walking){p.speed=T.MathUtils.damp(p.speed,0,8,dt);p.visualPace=0;}
   // Quiet observation: turn the gaze occasionally rather than rotate continuously.
   p.lookTime+=dt;p.socialTime=Math.max(0,p.socialTime-dt);
   if(!walking&&p.activity!=='sitting'&&p.wait>0&&p.reaction<=0&&p.seatBlend<.02&&conversationId!==p.spec.id&&p.lookTime>4){
    if(!meeting)p.facing+=Math.sin(p.cycle+p.phase)*.22;
    p.lookTime=0;
   }
   p.proximityCooldown=Math.max(0,p.proximityCooldown-dt);
   const aligned=Math.abs(Math.atan2(Math.sin(p.facing-p.person.rotation.y),Math.cos(p.facing-p.person.rotation.y)))<.08;
   const seated=p.state==='sitting'&&aligned&&conversationId!==p.spec.id&&p.reaction<=0;
   p.seatBlend=T.MathUtils.damp(p.seatBlend,seated?1:0,5,dt);
   if(p.seatBlend<.001)p.seatBlend=0;
   p.body.position.set(0,0,0);
   if(p.seatAnchor&&p.seatBlend>0){
    // Convert the fixed world seat anchor into the person's local frame; navigation
    // stays at the approach node while only the pose moves onto/off the cushion.
    delta.set(p.seatAnchor[0]-p.person.position.x,0,p.seatAnchor[2]-p.person.position.z).applyAxisAngle(T.Object3D.DEFAULT_UP,-p.person.rotation.y);
    p.body.position.copy(delta).multiplyScalar(p.seatBlend);
   }
   const animationDt=(animationAge.get(p.spec.id)||0)+dt;
   const animationInterval=conversationId===p.spec.id||p.person.position.distanceToSquared(player)<35**2?0:p.person.position.distanceToSquared(player)<100**2?.08:.15;
   animationAge.set(p.spec.id,animationDt);
   if(enabled&&animationDt>=animationInterval){animationAge.set(p.spec.id,0);p.visual?.update(animationDt,walking,p.reaction>0||p.state==='greeting',reduced,p.seatBlend,p.seatHeight,walking?Math.max(.15,p.visualPace):0,conversationId===p.spec.id?conversationPhase:p.state==='chatting'?'responding':p.state);}
  }return enabled;
 },dispose(){if(disposed)return;putDown(true);disposed=true;life.clear();assets?.dispose();childVisuals.forEach(v=>v.dispose());for(const p of people){p.visual?.mixer.stopAllAction();if(p.visual)p.visual.mixer.uncacheRoot(p.visual.mixer.getRoot());}for(const p of people){const i=solids.indexOf(p.target);if(i>=0)solids.splice(i,1);}root.removeFromParent();geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}};
}

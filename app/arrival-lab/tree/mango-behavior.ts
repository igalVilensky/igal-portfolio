import * as T from 'three';
import type {createInhabitantNavigation} from './inhabitant-navigation';
import type {createDomestic} from './harmony/domestic';
export type MangoState='walking'|'sitting'|'resting'|'observing'|'sleeping'|'attention'|'foodRequest'|'eating'|'grooming'|'carrying'|'playRequest'|'playing'|'petting'|'rubbing'|'toileting'|'toiletExit';
export const mangoTiming={hungerRate:1/240,energyRate:1/500,playRate:1/180,attentionRate:1/210,hungry:.6,tired:.22,playful:.65,attention:.68,meal:9,pet:5,stuck:3,speed:.85};
/** Scene-lifetime simulation. Randomness is injectable and all time comes from the owner's tick. */
export function createMangoBehavior(root:T.Group,nav:ReturnType<typeof createInhabitantNavigation>,options:{domestic?:ReturnType<typeof createDomestic>;allowed?:(p:T.Vector3)=>boolean;random?:()=>number}={}){
 const random=options.random??Math.random,props=options.domestic;
 const needs={hunger:.28,energy:.8,playfulness:.42,attention:.3,trust:.45,toilet:.1};
 const lastPlayer=new T.Vector3(Infinity,Infinity,Infinity);
 const allowed=nav.points.map((p,i)=>options.allowed?.(p)===false?-1:i).filter(i=>i>=0);
 const blockedEdges=new Map<string,number>();let clock=0;const edgeKey=(a:number,b:number)=>a<b?`${a}:${b}`:`${b}:${a}`;
 const safe=new Set(allowed),adj=nav.points.map(()=>[] as number[]);for(const [a,b] of nav.edges??[]){if(safe.has(a!)&&safe.has(b!)){adj[a!]!.push(b!);adj[b!]!.push(a!);}}
 let node=allowed.includes(nav.gather[0])?nav.gather[0]:allowed[0]??0,state:MangoState='observing',route:number[]=[],destination:MangoState='observing',remaining=5,decision=0,stuck=0,disposed=false,petCooldown=0,carrying=false,returning=false,seenToyRevision=props?.toyRevision??0;
 const catWorld=new T.Vector3();let toiletStage=0;const toiletOrigin=new T.Vector3();
 const offset=new T.Vector3(0,1.65,0),delta=new T.Vector3(),eye=new T.Vector3(),before=new T.Vector3(),playerFeet=new T.Vector3();
 root.position.copy(nav.points[node]!);
 const range=(a:number,b:number)=>a+(b-a)*random();
 function enter(next:MangoState,time=range(5,14)){state=next;remaining=time;}
 function nearest(p:T.Vector3,min=0,max=Infinity){let best=-1,cost=Infinity;for(const i of allowed){const q=nav.points[i]!,distance=q.distanceTo(p);if(Math.abs(q.y-p.y)>1||distance<min||distance>max)continue;const c=distance+q.distanceTo(root.position)*.04;if(c<cost){best=i;cost=c;}}return best;}
 function go(target:number,next:MangoState){if(target<0)return false;let path:number[]=[];
  if(nav.edges){const previous=new Map<number,number>([[node,-1]]),queue=[node];for(let n=0;n<queue.length&&!previous.has(target);n++)for(const next of adj[queue[n]!]!){if(previous.has(next))continue;const key=edgeKey(queue[n]!,next),until=blockedEdges.get(key);if(until!==undefined){if(clock<until)continue;blockedEdges.delete(key);}const q=nav.points[next]!;if(Math.abs(q.y+1.65-lastPlayer.y)<1&&Math.hypot(q.x-lastPlayer.x,q.z-lastPlayer.z)<.75)continue;previous.set(next,queue[n]!);queue.push(next);}if(!previous.has(target))return false;for(let n=target;n!==node;n=previous.get(n)!)path.unshift(n);
  }else path=nav.route(node,target);
  if(path.some(i=>!safe.has(i))||target!==node&&!path.length)return false;if(root.position.distanceTo(nav.points[node]!)>.03)path.unshift(node);route=path;destination=next;stuck=0;enter(route.length?'walking':next,next==='eating'?mangoTiming.meal:range(6,13));return true;}
 function drop(){if(!props||!carrying)return;props.root.attach(props.toy);const p=props.root.worldToLocal(root.getWorldPosition(new T.Vector3()));props.toy.position.copy(p);props.toy.position.y+=.08;carrying=false;returning=false;}
 function choose(player:T.Vector3){
  if(props&&needs.toilet>=.7&&props.litterBox.ready()){drop();if(go(nearest(props.litterBox.approach),'toileting'))return;}

  if(props?.full&&needs.hunger>=.45){drop();if(go(nearest(props.bowlApproach),'eating'))return;}
  if(needs.hunger>=mangoTiming.hungry&&props){if(random()<.5&&root.position.distanceTo(player)<9&&go(nearest(playerFeet.copy(player).sub(offset),1,2.4),'foodRequest'))return;if(go(nearest(props.bowlApproach),'foodRequest'))return;}
  if(needs.energy<mangoTiming.tired){enter(random()<.7?'sleeping':'resting',range(22,40));return;}
  if(props&&!props.toyFlying&&needs.playfulness>mangoTiming.playful&&props.toy.parent===props.root){const p=props.toy.getWorldPosition(new T.Vector3());if(go(nearest(p),'playing'))return;}
  if(needs.attention>mangoTiming.attention+(1-needs.trust)*.1&&root.position.distanceTo(player)<10&&go(nearest(playerFeet.copy(player).sub(offset),1,2),'attention'))return;
  const r=random();if(r<.44){for(let n=0;n<6;n++)if(go(allowed[Math.floor(random()*allowed.length)]??node,'observing'))return;}
  enter(r<.6?'sitting':r<.74?'grooming':r<.88?'resting':r>.96?'sleeping':'observing',r>.96?range(22,35):range(6,18));
 }
 function pet(){if(disposed||petCooldown>0||state==='eating'||state==='toileting'||state==='toiletExit')return false;drop();petCooldown=6;route=[];needs.attention=Math.max(0,needs.attention-.32);needs.trust=Math.min(1,needs.trust+.07);enter(needs.hunger>mangoTiming.hungry?'foodRequest':random()<.45?'rubbing':'petting',mangoTiming.pet);return true;}
 function update(dt:number,player:T.Vector3,enabled=true){if(disposed||!enabled)return;dt=T.MathUtils.clamp(dt,0,.1);lastPlayer.copy(player);clock+=dt;decision-=dt;remaining-=dt;petCooldown=Math.max(0,petCooldown-dt);
  props?.litterBox.update(dt,root.getWorldPosition(catWorld));needs.toilet=Math.min(1,needs.toilet+dt/300);
  needs.hunger=Math.min(1,needs.hunger+dt*mangoTiming.hungerRate);needs.energy=T.MathUtils.clamp(needs.energy+dt*(state==='sleeping'||state==='resting'?.018:-mangoTiming.energyRate),0,1);needs.playfulness=Math.min(1,needs.playfulness+dt*mangoTiming.playRate);needs.attention=Math.min(1,needs.attention+dt*mangoTiming.attentionRate);
  if(props&&seenToyRevision!==props.toyRevision){seenToyRevision=props.toyRevision;if(root.position.distanceTo(props.toy.getWorldPosition(eye))<12&&random()<.85){needs.playfulness=.9;if(state!=='toileting'&&state!=='toiletExit'&&state!=='eating'&&state!=='sleeping'&&state!=='petting'&&state!=='rubbing'){route=[];enter('observing',.8);}}}
  if(route.length){const next=nav.points[route[0]!]!;delta.copy(next).sub(root.position);delta.y=0;const distance=delta.length();if(distance<.025){node=route.shift()!;root.position.copy(next);if(!route.length)enter(destination,destination==='eating'?mangoTiming.meal:range(6,13));}else{
    delta.multiplyScalar(Math.min(distance,mangoTiming.speed*dt)/distance);before.copy(root.position);eye.copy(root.position).add(offset);
    // Keep a physical gap around the visitor; never push the cat through their legs.
    playerFeet.copy(player).y=root.position.y;
    if(root.position.distanceTo(playerFeet)>.7||next.distanceTo(playerFeet)>root.position.distanceTo(playerFeet)){nav.move(eye,delta);root.position.copy(eye).sub(offset);}
    stuck=root.position.distanceToSquared(before)<.000001?stuck+dt:0;
    const heading=Math.atan2(delta.x,delta.z);root.rotation.y+=Math.atan2(Math.sin(heading-root.rotation.y),Math.cos(heading-root.rotation.y))*(1-Math.exp(-7*dt));
    if(stuck>mangoTiming.stuck){blockedEdges.set(edgeKey(node,route[0]!),clock+20);route=[];drop();enter('sitting',range(5,9));}
   }return;}
  if(state==='toileting'&&props){
   if(!toiletStage){if(!props.litterBox.occupy()){enter('observing',2);return;}toiletOrigin.copy(root.position);toiletStage=1;remaining=10;}
   const target=props.litterBox.entrance;root.parent?.worldToLocal(target);
   root.position.lerp(target,1-Math.exp(-dt*2));root.rotation.y=Math.PI;
   if(remaining<=0){needs.toilet=0;enter('toiletExit',3);}return;
  }
  if(state==='toiletExit'&&props){root.position.lerp(toiletOrigin,1-Math.exp(-dt*3));if(remaining<=0){root.position.copy(toiletOrigin);props.litterBox.leave();toiletStage=0;enter('grooming',6);}return;}
  if(state==='foodRequest'||state==='attention'||state==='rubbing'||state==='petting'){
   const heading=Math.atan2(player.x-root.position.x,player.z-root.position.z);root.rotation.y+=Math.atan2(Math.sin(heading-root.rotation.y),Math.cos(heading-root.rotation.y))*(1-Math.exp(-3*dt));
   if(state==='rubbing'&&Math.abs(player.y-root.position.y-1.65)<.5){delta.copy(player).sub(root.position).setY(0);const distance=delta.length();if(distance>.82&&distance<2){delta.multiplyScalar(Math.min(distance-.82,.3*dt)/distance);eye.copy(root.position).add(offset);nav.move(eye,delta);root.position.copy(eye).sub(offset);}}
  }
  if(state==='eating'){
   if(!props?.full){enter('observing');return;}
   const bowl=props.bowl.getWorldPosition(eye);const heading=Math.atan2(bowl.x-root.position.x,bowl.z-root.position.z);root.rotation.y+=Math.atan2(Math.sin(heading-root.rotation.y),Math.cos(heading-root.rotation.y))*(1-Math.exp(-5*dt));
   if(remaining<=0){if(props.consume())needs.hunger=.04;enter(random()<.75?'grooming':'resting',range(8,16));}return;
  }
  if(state==='playing'&&props&&!props.toyFlying){const toy=props.toy.getWorldPosition(eye);if(toy.distanceTo(root.position)>.95){if(decision<=0){decision=3;const target=nearest(toy);if(target<0||nav.points[target]!.distanceTo(toy)>1||!go(target,'playing')){needs.playfulness=.25;enter('observing');}}return;}
   if(remaining<3&&!carrying){if(random()<.65){carrying=true;enter('carrying',1.2);}else{needs.playfulness=.18;enter('resting');}}return;
  }
  if(state==='carrying'){if(remaining>0)return;if(props?.acceptsPlay(player)&&root.position.distanceTo(player)<12&&!returning){returning=true;if(go(nearest(playerFeet.copy(player).sub(offset),1.2,2.2),'playRequest'))return;}drop();needs.playfulness=.25;enter('observing');return;}
  if(state==='playRequest'){drop();needs.playfulness=.25;if(remaining<=0)enter('sitting');return;}
  if(state==='attention'&&remaining<3){needs.attention=.12;enter(random()<.6?'rubbing':'sitting',5);return;}
  // Food can interrupt waiting, but meals and affection complete without proximity interruptions.
  if(decision<=0){decision=1;if(props?.full&&needs.hunger>=.45&&state!=='petting'&&state!=='rubbing'){if(go(nearest(props.bowlApproach),'eating'))return;}}
  if(remaining<=0)choose(player);
 }
 return {update,pet,needs,get state(){return state;},get node(){return node;},get carrying(){return carrying;},get moving(){return route.length>0;},dispose(){if(disposed)return;drop();disposed=true;route=[];}};
}

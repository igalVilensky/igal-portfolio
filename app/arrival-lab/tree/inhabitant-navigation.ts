import * as T from 'three';
import {circulationRoute,type ActivitySpot} from '../family-navigation';
import type {FamilyNavigation} from '../family';
import type {createHarmonyHome} from './harmony/home';
import {homeRooms,localSupport,houseFlights,houseLevels,treadHeight,insideRect} from './harmony/plan';
/** Built once from the actual house collision and support model, in house-local metres.
 * Every edge is swept in both directions through the visitor collision owner.
 * No NPC can cross a disconnected region, even if its activity anchor is nearby. */
export function createInhabitantNavigation(home:ReturnType<typeof createHarmonyHome>):FamilyNavigation & {edges:number[][];nearest:(p:T.Vector3)=>number;points:T.Vector3[]}{
 home.root.updateWorldMatrix(true,true);
 const points:T.Vector3[]=[],edges:number[][]=[],lookup=new Map<string,number>();
 const world=(x:number,y:number,z:number)=>home.root.localToWorld(new T.Vector3(x,y,z));
 const key=(x:number,y:number,z:number)=>`${x},${y},${z}`;
 function add(x:number,y:number,z:number){const p=world(x,y,z),eye=p.clone().add(new T.Vector3(0,1.65,0));if(!home.canWalk(eye))return -1;const id=points.length;points.push(p);lookup.set(key(x,y,z),id);return id;}
 function clear(a:number,b:number){
  for(const [from,to] of [[a,b],[b,a]]){const start=points[from!]!,end=points[to!]!,p=start.clone().add(new T.Vector3(0,1.65,0));const d=end.clone().sub(start);const n=Math.ceil(d.length()/.08);d.divideScalar(n);
   for(let i=0;i<n;i++){const expected=p.clone().add(d);const eye=home.move(p,d);p.y=eye; if(p.distanceTo(expected)>.31||!home.canWalk(p))return false;}
   if(p.distanceTo(end.clone().add(new T.Vector3(0,1.65,0)))>.12)return false;
  }return true;
 }
 // Outdoor circulation stays inside a conservative rectangle well within Tiferet.
 for(const level of houseLevels)for(let x=-21;x<=23;x++)for(let z=-16;z<=22;z++){
  if(level.id!==0&&!level.surfaces.some(r=>insideRect(x,z,r)))continue;
  if(level.opening&&insideRect(x,z,level.opening))continue;
  if(houseFlights.some(f=>(f.low===level.y||f.high===level.y)&&insideRect(x,z,f.bounds,.2)))continue;
  if(localSupport(x,z,level.y)===level.y)add(x,level.y,z);
 }
 for(const [k,a] of lookup){const [x,y,z]=k.split(',').map(Number) as [number,number,number];for(const [dx,dz] of [[1,0],[0,1]]){const b=lookup.get(key(x+dx!,y,z+dz!));if(b!==undefined&&clear(a,b))edges.push([a,b]);}}
 for(const flight of houseFlights){
  const [a,b,z0,z1]=flight.bounds,x=(a+b)/2,d=(z1-z0)/flight.steps;
  const path=[{z:z0-.12,y:flight.ascendingZ?flight.low:flight.high},
   ...Array.from({length:flight.steps},(_,j)=>{const z=z0+(j+.5)*d;return {z,y:treadHeight(flight,z)};}),
   {z:z1+.12,y:flight.ascendingZ?flight.high:flight.low}];
  let previous=-1;
  for(const [j,{z,y}] of path.entries()){
   const id=add(x,y,z);if(id<0){previous=-1;continue;}
   if(previous>=0&&clear(previous,id))edges.push([previous,id]);
   if(j===0||j===path.length-1)for(let i=0;i<id;i++)if(points[i]!.distanceTo(points[id]!)<1.85&&clear(i,id))edges.push([i,id]);
   previous=id;
  }
 }
 const aisle=add(11,0,10.8);if(aisle>=0)for(let i=0;i<aisle;i++)if(points[i]!.distanceTo(points[aisle]!)<1.6&&clear(i,aisle))edges.push([i,aisle]);
 const sofa=add(8.3,0,10.8);if(sofa>=0)for(let i=0;i<sofa;i++)if(points[i]!.distanceTo(points[sofa]!)<3&&clear(i,sofa))edges.push([i,sofa]);
 const nearest=(p:T.Vector3)=>points.reduce((best,q,i)=>q.distanceToSquared(p)<points[best]!.distanceToSquared(p)?i:best,0);
 const entrance=nearest(home.entrance().add(new T.Vector3(0,-1.65,0)));
 const reachable=new Set([entrance]),adj=points.map(()=>[] as number[]);for(const [a,b] of edges){adj[a!]!.push(b!);adj[b!]!.push(a!);}const queue=[entrance];for(let i=0;i<queue.length;i++)for(const n of adj[queue[i]!]!)if(!reachable.has(n)){reachable.add(n);queue.push(n);}
 const safeNearest=(p:T.Vector3)=>queue.reduce((best,i)=>points[i]!.distanceToSquared(p)<points[best]!.distanceToSquared(p)?i:best,entrance);
 const anchors=homeRooms().filter(r=>r.principal).map(r=>({room:r.id,owner:r.personal?r.owners[0]:undefined,node:safeNearest(world(r.entry[0],houseLevels.find(l=>l.id===r.level)!.y,r.entry[1]+(r.entry[1]<0?-1.5:1.5)))}));
 // First five nodes are the stable family home indices expected by the existing scheduler.
 const ids=['igal','anastasia','amelia','nataniel','adriel'];const starts=ids.map(id=>anchors.find(a=>a.owner===id)?.node??entrance);
 const order=[...starts,...queue.filter(id=>!starts.includes(id))];const nodes=order.map(i=>[points[i]!.x,points[i]!.z,points[i]!.y] as const);
 const remap=(id:number)=>order.indexOf(id);const mappedEdges=edges.filter(([a,b])=>reachable.has(a!)&&reachable.has(b!)).map(([a,b])=>[remap(a!),remap(b!)]);
 // Duplicate home indices are attached explicitly; never leave an unreachable alias.
 starts.forEach((id,i)=>{const canonical=order.indexOf(id);if(canonical!==i)mappedEdges.push([i,canonical]);});
 const spots:ActivitySpot[]=anchors.map(a=>({node:remap(a.node),room:a.room,owner:a.owner,activity:'observing',facing:0,stay:18,capacity:1}));
 for(const [x,z] of [[-3,19],[3,20],[-19,17],[21,6],[0,0],[6,6],[9,6]])spots.push({node:remap(safeNearest(world(x!,0,z!))),room:z!>14?'outdoors':'family',activity:'observing',facing:0,stay:16,capacity:1});
 // Audited front edge of the existing family sofa; visual hips blend onto its cushion.
 const worldYaw=new T.Euler().setFromQuaternion(home.root.getWorldQuaternion(new T.Quaternion()),'YXZ').y;
 const seatPoint=world(8.3,0,10.8),seat=safeNearest(seatPoint),cushion=world(8.3,.5,11.48);
 if(points[seat]!.distanceTo(seatPoint)<.7)spots.push({node:remap(seat),room:'family',activity:'sitting',facing:Math.PI+worldYaw,stay:30,capacity:1,seatHeight:.5,seatAnchor:cushion.toArray() as [number,number,number]});
 const common=spots.filter(s=>!s.owner&&s.activity!=='sitting').map(s=>s.node),gather=[common.at(-2)!,common.at(-1)!] as const;
 return {nodes,edges:mappedEdges,spots,points:nodes.map(n=>new T.Vector3(n[0],n[2],n[1])),nearest:p=>remap(safeNearest(p)),route:(a,b)=>circulationRoute(a,b,mappedEdges),height:()=>0,move(p,d){p.y=home.move(p,d);},gather,play:[...gather,...common.slice(0,2)],childItinerary:common,adultItinerary:common};
}

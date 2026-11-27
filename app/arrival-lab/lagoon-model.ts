/** All aquatic and approach dimensions are world metres. No camera or DOM ownership. */
export const lagoon = { x:-182, z:65, rx:47, rz:38, water:-.8, floor:-11, eye:1.65 } as const;

/** The original dry observation tube is independent of the isolated labyrinth. */
export function inDryMaze(_x:number,_y:number,_z:number){return false;}
export function inMazeAccess(_x:number,_z:number){return false;}
export function inMazeFootprint(_x:number,_z:number){return false;}
export function mazeBlocked(_x:number,_y:number,_z:number){return false;}
export function dryFloor(_x:number,z:number){return tunnelFloor(z);}

export const yard = { x:-166,z:132,minX:-190,maxX:-142,minZ:112,maxZ:152 } as const;
export type MotionOwner='walking'|'swimming'|'guided'|'passenger'|'ui'|'other-world';
export function motionOwner(s:{otherWorld:boolean;passenger:boolean;guided:boolean;ui:boolean;water:boolean}):MotionOwner {
 return s.otherWorld?'other-world':s.passenger?'passenger':s.guided?'guided':s.ui?'ui':s.water?'swimming':'walking';
}
export function inBasin(x:number,z:number,margin=0){return ((x-lagoon.x)/(lagoon.rx-margin))**2+((z-lagoon.z)/(lagoon.rz-margin))**2<1;}
export function inExpansion(x:number,z:number){return ((x+182)/53)**2+((z-65)/43)**2<=1||(x>=yard.minX&&x<=yard.maxX&&z>=112&&z<=yard.maxZ)||(x>=-180&&x<=-152&&z>=99&&z<=114)||(x>=-132&&x<=-108&&Math.abs(z-62)<=3);}
export function onExpansionApproach(x:number,z:number){return x>=-108&&x<=-103&&Math.abs(z-62)<2.7;}
export function tunnelFloor(z:number){return z<45?-7*Math.max(0,(z-30)/15):z>85?-7*Math.max(0,(100-z)/15):-7;}
export function tunnelRoof(x:number,z:number){return tunnelFloor(z)+4.8*Math.sqrt(Math.max(0,1-((x+180)/2.6)**2));}
export function inTunnel(x:number,y:number,z:number){return Math.abs(x+180)<2.3&&z>=30&&z<=100&&y>=tunnelFloor(z)+.2&&y<tunnelRoof(x,z)-.1;}
export function lagoonFloor(x:number,z:number){
 // Broad east beach: a continuous slope to the deep floor, never a step out of water.
 if(Math.abs(z-62)<6&&x>-155)return Math.max(lagoon.floor,-( -138-x)*11/17);
 return lagoon.floor;
}
export function expansionGround(x:number,z:number){return inBasin(x,z)?lagoonFloor(x,z):0;}
export function waterState(p:{x:number;y:number;z:number}):'land'|'entering'|'surface'|'underwater'{
 if(!inBasin(p.x,p.z)||inTunnel(p.x,p.y,p.z)||inDryMaze(p.x,p.y,p.z))return 'land';
 const ground=lagoonFloor(p.x,p.z);
 if(ground>lagoon.water-1.1)return 'entering';
 return p.y<lagoon.water-.15?'underwater':'surface';
}
export function createSwimming(){
 let obstacles:readonly {min:{x:number;y:number;z:number};max:{x:number;y:number;z:number}}[]=[];
 let vy=0,state:ReturnType<typeof waterState>='land';
 return {setObstacles(bounds:typeof obstacles){obstacles=bounds;},get state(){return state;},get active(){return state==='surface'||state==='underwater';},reset(){vy=0;state='land';},
 update(dt:number,p:{x:number;y:number;z:number},delta:{x:number;z:number},vertical:number){
  dt=Math.min(.05,Math.max(0,dt));const old={...p};
  // Resolve axes separately so glancing turns slide along reef walls.
  const nextX=p.x+delta.x*.64;
  if(!mazeBlocked(nextX,p.y,p.z))p.x=nextX;
  const nextZ=p.z+delta.z*.64;
  if(!mazeBlocked(p.x,p.y,nextZ))p.z=nextZ;
  if(!inExpansion(p.x,p.z)){p.x=old.x;p.z=old.z;}
  // The dry observation tube is a real excluded volume, including its roof.
  const tubeX=(p.x+180)/3;
  const touchesTube=Math.abs(tubeX)<1&&p.z>30&&p.z<100&&p.y-lagoon.eye<tunnelFloor(p.z)+5.1*Math.sqrt(1-tubeX*tubeX);
  if(touchesTube||inDryMaze(p.x,p.y,p.z)){p.x=old.x;p.z=old.z;}
  if(!inBasin(p.x,p.z)&&!(p.x>-155&&Math.abs(p.z-62)<6)){p.x=old.x;p.z=old.z;}
  for(const b of obstacles){if(p.x>b.min.x-.4&&p.x<b.max.x+.4&&p.z>b.min.z-.4&&p.z<b.max.z+.4&&p.y+.3>b.min.y&&p.y-1.65<b.max.y){p.x=old.x;p.z=old.z;}}
  const floor=expansionGround(p.x,p.z)+lagoon.eye;
  if(!inBasin(p.x,p.z)||floor>lagoon.water+.55){p.y=Math.max(floor,p.y);vy=0;state=waterState(p);return;}
  const ceiling=lagoon.water+.45;
  const target=p.y>ceiling?(ceiling-p.y)*2-.4:vertical?vertical*3.5:p.y>lagoon.water-.25?(ceiling-p.y)*2:0;
  vy+=(target-vy)*(1-Math.exp(-5*dt));const next=p.y+vy*dt;const previousY=p.y;p.y=Math.max(floor,p.y>ceiling?Math.max(ceiling,next):Math.min(ceiling,next));

  if(Math.abs(p.x+180)<2.8&&p.z>34&&p.z<96){const roof=tunnelRoof(p.x,p.z)+.3;if(p.y<roof){p.y=roof;vy=Math.max(0,vy);}}
  // Only the large landmark masses block swimmers; tiny reef branches stay decorative.
  const pearlDistance=Math.hypot(p.x+205,p.y+5,p.z-65);
  if(pearlDistance<1.9){p.x=old.x;p.y=old.y;p.z=old.z;vy=0;}
  if(p.y===floor||p.y===ceiling)vy=0;
  state=waterState(p);
 }
 };
}

/** Clear upper-water lanes east of the tube, above reef and arch crowns.
 * A bounded depth response lets animals yield to swimmers without leaving water. */
export function marineRoute(index:number,time:number,near=0){
 const speed=index<3?.095:-.12,a=time*speed+index*2.1;
 const rx=index<3?4:3,rz=index<3?12:9;
 return {x:-167+Math.cos(a)*rx,y:-3.3-(index%3)*.65-Math.max(0,Math.min(1,near))*.35,z:65+Math.sin(a)*rz,
 yaw:Math.atan2(-Math.cos(a)*rz*speed,-Math.sin(a)*rx*speed)};
}
export function marinePositionValid(p:{x:number;y:number;z:number},radius=1.8){
 return inBasin(p.x,p.z,radius)&&p.y+radius<lagoon.water&&p.y-radius>lagoonFloor(p.x,p.z)&&Math.abs(p.x+180)>2.8+radius;
}

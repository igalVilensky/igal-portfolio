import * as T from 'three';
import {canStartTraversal, traversalOwner} from '../traversal';
import {progress,travelProgress,flightProfile,defaultFlightConfig,routes,type FlightConfig,islandById, type IslandId, type Route} from './topology';

const verticalHeadingThreshold=.025;
/** A world-upright flight frame. Near the pole retain the previous heading:
 * tiny horizontal tangent noise must not turn a vertical ascent into a yaw flip.
 * Euler angles construct a quaternion only; no Euler interpolation/extraction. */
export function flightFrame(direction:T.Vector3,previousHeading:number){
 const forward=direction.clone();
 if(!Number.isFinite(forward.lengthSq())||forward.lengthSq()<1e-12)forward.set(-Math.sin(previousHeading),0,-Math.cos(previousHeading));
 forward.normalize();
 const horizontal=Math.hypot(forward.x,forward.z);
 const heading=horizontal>verticalHeadingThreshold?previousHeading+T.MathUtils.euclideanModulo(Math.atan2(-forward.x,-forward.z)-previousHeading+Math.PI,Math.PI*2)-Math.PI:previousHeading;
 const pitch=Math.atan2(forward.y,horizontal);
 return {heading,rotation:new T.Quaternion().setFromEuler(new T.Euler(pitch,heading,0,'YXZ'))};
}
export function createPassenger(){
 let yaw=0,pitch=0,targetYaw=0,targetPitch=0,fraction=0;
 let trip:{route:Route;reverse:boolean;elapsed:number;origin:T.Vector3;rotation:T.Quaternion;base:T.Quaternion;heading:number;arrivalHeading:number}|null=null;
 const forward=new T.Vector3(),offset=new T.Quaternion(),standing=new T.Quaternion();
 let config={...defaultFlightConfig};
 const maneuver={x:0,y:0,boost:false},displacement=new T.Vector2(),velocity=new T.Vector2();let bank=0,speed=1;
 const right=new T.Vector3(),up=new T.Vector3(),bankRotation=new T.Quaternion(),flightAxis=new T.Vector3(0,0,1);
 function resetManeuver(){maneuver.x=maneuver.y=0;maneuver.boost=false;}

 return {
 steer(x:number,y:number,boost=false){maneuver.x=Number.isFinite(x)?T.MathUtils.clamp(x,-1,1):0;maneuver.y=Number.isFinite(y)?T.MathUtils.clamp(y,-1,1):0;maneuver.boost=!!boost;},
 upright(){resetManeuver();targetYaw=targetPitch=0;},
 get displacement(){return displacement.clone();},get speed(){return speed;},
 get config(){return {...config};},
 configure(value:Partial<FlightConfig>){
  if(trip)throw Error('Flight tuning requires walking ownership');
  const next={...config,...value};
  for(const [key,min,max] of [['minSpeed',10,80],['maxSpeed',20,100],['distanceSpeed',0,3],['minAcceleration',.3,3],['maxAcceleration',.5,5]] as const)if(!Number.isFinite(next[key])||next[key]<min||next[key]>max)throw Error('Invalid flight '+key);
  if(next.minSpeed>next.maxSpeed||next.minAcceleration>next.maxAcceleration)throw Error('Invalid flight bounds');
  config=next;for(const route of routes){route.flight=flightProfile(route.length,config);route.duration=route.flight.duration;}
 },
 look(dx:number,dy:number){
  if(!trip||!Number.isFinite(dx)||!Number.isFinite(dy))return;
  // Full yaw, relative to flight rather than walking's world-horizontal frame.
  targetYaw-=dx*.002;targetPitch=T.MathUtils.clamp(targetPitch-dy*.002,-1.45,1.45);
 },
 get progress(){return trip?fraction:0;},get active(){return !!trip;},get route(){return trip?.route;},get destination(){return trip?(trip.reverse?trip.route.from:trip.route.to):undefined;},get owner(){return traversalOwner({skytube:!!trip});},
 start(route:Route,from:IslandId,camera:T.PerspectiveCamera){
  if(!canStartTraversal({skytube:!!trip})||(from!==route.from&&from!==route.to)||camera.position.distanceTo(from===route.from?route.start:route.end)>3)return false;
  yaw=pitch=targetYaw=targetPitch=fraction=bank=0;speed=1;displacement.set(0,0);velocity.set(0,0);resetManeuver();
  const reverse=from===route.to,sign=reverse?-1:1;
  camera.getWorldDirection(forward);const walkingHeading=Math.atan2(-forward.x,-forward.z);
  const initial=flightFrame(route.curve.getTangentAt(reverse?1:0).multiplyScalar(sign),walkingHeading);
  // The standing handoff faces into the destination while retaining relative yaw.
  const destination=islandById(reverse?route.from:route.to),endpoint=reverse?route.start:route.end;
  const arrival=flightFrame(new T.Vector3(...destination.position).sub(endpoint).setY(0),initial.heading);
  trip={route,reverse,elapsed:0,origin:camera.position.clone(),rotation:camera.quaternion.clone(),base:initial.rotation,heading:initial.heading,arrivalHeading:arrival.heading};return true;
 },
 update(dt:number,camera:T.PerspectiveCamera,reduced:boolean):IslandId|undefined{
  if(!trip)return;const t=trip,step=Number.isFinite(dt)?Math.max(0,Math.min(dt,.1)):0,previous=t.elapsed;t.elapsed+=step;
  const travelDt=Math.max(0,t.elapsed-.9)-Math.max(0,previous-.9);const boostEnvelope=progress((fraction-.08)/.12)*(1-progress((fraction-.65)/.15));
  speed=T.MathUtils.damp(speed,!reduced&&maneuver.boost?1+.35*boostEnvelope:1,3,step);
  fraction=Math.min(1,fraction+travelDt*speed/(t.route.duration*(reduced?1.6:1)));
  const u=fraction,s=travelProgress(u,t.route.flight.ramp),v=t.reverse?1-s:s;
  camera.position.copy(t.route.curve.getPointAt(v));
  if(t.elapsed<.9)camera.position.lerpVectors(t.origin,camera.position,progress(t.elapsed/.9));
  const frame=flightFrame(t.route.curve.getTangentAt(v).multiplyScalar(t.reverse?-1:1),t.heading);t.heading=frame.heading;
  // Exponential response removes sample jitter; the angular bound also covers a
  // heading reversal when a synthetic curve crosses the exact vertical pole.
  const angle=t.base.angleTo(frame.rotation),turn=Math.min(1-Math.exp(-step*10),angle>1e-8?step*2.5/angle:1);
  t.base.slerp(frame.rotation,turn);
  const envelope=progress((u-.04)/.12)*(1-progress((u-.72)/.18));
  // Camera-relative steering uses the route frame, independently of free look.
  velocity.x+=(maneuver.x*3.2-displacement.x*2-velocity.x*3)*step;
  velocity.y+=(maneuver.y*3.2-displacement.y*2-velocity.y*3)*step;
  displacement.addScaledVector(velocity,step);if(displacement.length()>1.15){displacement.setLength(1.15);const outward=velocity.dot(displacement)/displacement.lengthSq();if(outward>0)velocity.addScaledVector(displacement,-outward);}
  right.set(1,0,0).applyQuaternion(t.base);up.set(0,1,0).applyQuaternion(t.base);
  camera.position.addScaledVector(right,displacement.x*envelope).addScaledVector(up,displacement.y*envelope);
  bank=T.MathUtils.damp(bank,reduced?0:-maneuver.x*.065*envelope,5,step);
  const response=1-Math.exp(-step*12);yaw+=(targetYaw-yaw)*response;pitch+=(targetPitch-pitch)*response;
  camera.quaternion.copy(t.rotation).slerp(t.base,progress(t.elapsed/.9));
  offset.setFromEuler(new T.Euler(pitch,yaw,0,'YXZ'));camera.quaternion.multiply(bankRotation.setFromAxisAngle(flightAxis,bank)).multiply(offset);
  // Level the complete view, including free-look pitch/roll, before ownership
  // returns to walking. Retain the player's chosen yaw instead of recentering it.
  standing.setFromEuler(new T.Euler(0,t.arrivalHeading+yaw,0,'YXZ'));
  camera.quaternion.slerp(standing,progress((u-.82)/.18));
  if(u===1){const destination=t.reverse?t.route.from:t.route.to;trip=null;return destination;}
 },cancel(){trip=null;resetManeuver();}};
}

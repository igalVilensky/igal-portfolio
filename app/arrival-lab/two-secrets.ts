import * as T from 'three';
import { createAbyssal, abyssalStation } from './abyssal';
import { createSubterranean, depthConnections } from './subterranean';
import { discoveryCopy } from './discovery-copy';

/** The Tidal Archive and Abyssal Labyrinth share the transition veil and input handoff. */
export function createTwoSecrets(scene:T.Scene,allSolids:T.Mesh[]=[]) {
 const depth=createSubterranean(scene,allSolids);
 const abyss=createAbyssal(scene,allSolids);
 const veilMat=new T.MeshBasicMaterial({color:'#b6dfff',transparent:true,opacity:0,side:T.BackSide,depthTest:false,depthWrite:false});
 const veil=new T.Mesh(new T.SphereGeometry(.7,16,12),veilMat);
 veil.renderOrder=1000;veil.visible=false;scene.add(veil);
 let active=false,world:'undercroft'|'abyssal'='undercroft';
 const savedPosition=new T.Vector3(),savedLook=new T.Quaternion(),targetPosition=new T.Vector3();
 const visibility=new Map<T.Object3D,boolean>();
 let savedFog=scene.fog,savedBackground=scene.background;
 let transition:{time:number;switched:boolean;apply:()=>void}|null=null;
 function isolate(){
  const room=world==='abyssal'?abyss:depth;
  for(const object of scene.children)if(object!==room.root&&object!==veil)object.visible=false;
  room.root.visible=true;scene.fog=room.fog;scene.background=world==='abyssal'?abyss.fog.color:undergroundBackground;
 }
 const undergroundBackground=new T.Color('#020515');
 function restoreWorld(){visibility.forEach((v,o)=>o.visible=v);visibility.clear();depth.root.visible=false;abyss.root.visible=false;abyss.reset();scene.fog=savedFog;scene.background=savedBackground;}
 function begin(apply:()=>void){if(transition)return false;transition={time:0,switched:false,apply};return true;}
 function leave(camera:T.PerspectiveCamera){return begin(()=>{active=false;restoreWorld();camera.position.copy(savedPosition);camera.quaternion.copy(savedLook);});}
 const exitOffset=new T.Vector3(0,0,2.85);
 const targets=[...depth.targets,...abyss.targets];
 return {
  depth,abyss,targets,
  get active(){return active;},
  get inAbyss(){return active&&world==='abyssal';},
  get inDepth(){return active&&world==='undercroft';},
  get ownsMotion(){return !!transition;},
  get busy(){return active||!!transition;},
  setLocale(locale:string){depth.setLocale(locale);},
  swim(dt:number,camera:T.PerspectiveCamera,intent:{x:number;z:number;vertical:number;boost:boolean}){abyss.swim(dt,camera,intent);},
  hint(action:string,locale='en'){
   if(action.startsWith('abyss:'))return action==='abyss:enter'?'Enter The Abyssal Labyrinth · flooded exploration':'Return to the island';
   const copy=discoveryCopy[locale==='de'||locale==='ru'?locale:'en'];
   const connection=depthConnections[Number(action.split(':')[2])];
   return (action.includes(':exit:')?copy.ascend:copy.descend)+' · '+(connection?.name[locale==='de'?1:locale==='ru'?2:0]||copy.archive);
  },
  pick(ray:T.Raycaster){
   return ray.intersectObjects(targets,false).find(hit=>{
    for(let node:T.Object3D|null=hit.object;node;node=node.parent)if(!node.visible)return false;
    return true;
   });
  },
  canActivate(action:string,p:T.Vector3){
   if(transition)return false;
   if(action==='abyss:enter')return !active&&p.distanceTo(abyssalStation)<6;
   if(action==='abyss:exit')return this.inAbyss&&p.distanceTo(targetPosition.copy(abyss.spawn).add(exitOffset))<6;
   const [kind,direction,index]=action.split(':');
   const connection=depthConnections[Number(index)];
   if(kind!=='depth'||!connection)return false;
   if(direction==='exit')return this.inDepth&&p.distanceTo(targetPosition.fromArray(connection.below))<5;
   return direction==='enter'&&!active&&p.distanceTo(targetPosition.fromArray(connection.surface))<5;
  },
  activate(action:string,camera:T.PerspectiveCamera){
   if(!this.canActivate(action,camera.position))return false;
   if(action==='abyss:exit')return leave(camera);
   if(action==='abyss:enter')return begin(()=>{savedPosition.copy(camera.position);savedLook.copy(camera.quaternion);savedFog=scene.fog;savedBackground=scene.background;scene.children.forEach(o=>visibility.set(o,o.visible));active=true;world='abyssal';abyss.reset();camera.position.copy(abyss.spawn);camera.lookAt(abyss.spawn.clone().add(new T.Vector3(0,0,-10)));isolate();});
   if(action.startsWith('depth:')){const c=depthConnections[Number(action.split(':')[2])]!;if(action.includes(':exit:'))return begin(()=>{active=false;restoreWorld();camera.position.fromArray(c.surface);camera.lookAt(c.surface[0],c.surface[1],c.surface[2]+8);});return begin(()=>{savedPosition.copy(camera.position);savedLook.copy(camera.quaternion);savedFog=scene.fog;savedBackground=scene.background;scene.children.forEach(o=>visibility.set(o,o.visible));active=true;world='undercroft';camera.position.fromArray(c.below);camera.lookAt(2,-57,2);isolate();});}
   return false;
  },
  returnHome(camera:T.PerspectiveCamera){return active&&leave(camera);},
  move(p:T.Vector3,delta:T.Vector3){if(this.inDepth)depth.move(p,delta);},
  update(dt:number,reduced:boolean,camera:T.PerspectiveCamera,paused=false){
   let restored=false;
   if(!active&&!transition)return {changed:false,restored};
   if(active)isolate();
   if(paused)return {changed:false,restored};
   dt=Math.min(Math.max(0,dt),.1);
   if(transition){
    transition.time+=dt;
    const t=Math.min(1,transition.time/(reduced?.65:1.6));
    veil.visible=true;veil.position.copy(camera.position);veilMat.opacity=Math.sin(Math.PI*t);
    if(t>=.5&&!transition.switched){transition.switched=true;transition.apply();restored=true;veil.position.copy(camera.position);}
    if(t>=1){transition=null;veil.visible=false;}
   }
   if(this.inDepth)depth.update(dt,reduced,camera.position);
   if(this.inAbyss)abyss.update(dt,reduced);
   return {changed:true,restored};
  },
  dispose(){
   if(active)restoreWorld();
   depth.dispose();abyss.dispose();veil.removeFromParent();veil.geometry.dispose();veilMat.dispose();
  },
 };
}

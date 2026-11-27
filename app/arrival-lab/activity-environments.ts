import * as T from 'three';
import {createCollision} from './collision';
export const activityEntrances = [
 {id:'creation-yard',names:{en:'Creation Studio',de:'Kreativstudio',ru:'Студия творчества'},point:[-82,1.65,62],lookAt:[-82,2,59],spawn:[-166,1.65,118]},
 {id:'print-lab',names:{en:'Print Atelier',de:'Druckatelier',ru:'Печатная мастерская'},point:[267,1.65,65],lookAt:[267,2,62],spawn:[-60,1.65,61]},
 {id:'living-lagoon',names:{en:'Living Lagoon',de:'Lebendige Lagune',ru:'Живая лагуна'},point:[-120,1.65,62],lookAt:[-123,2,62],spawn:[-134,1.65,62]},
] as const;
export function onLagoonTerrace(x:number,z:number){return ((x+182)/53)**2+((z-65)/43)**2<=1||(x>=-132&&x<=-107&&Math.abs(z-62)<=3);}
export type ActivityEnvironment = typeof activityEntrances[number]['id'];
/** Sole owner for these three mutually exclusive destinations. Entry is forbidden while
 * any legacy isolated destination owns traversal, so visibility snapshots cannot nest. */
export function createActivityEnvironments(scene:T.Scene){
 const indoorFog=new T.Fog('#172c38',60,140),aquaticFog=new T.Fog('#608f91',80,210);
 const roots=new Map<ActivityEnvironment,{root:T.Group;solids:T.Mesh[];move:ReturnType<typeof createCollision>}>();
 const visibility=new Map<T.Object3D,boolean>();
 const position=new T.Vector3(),rotation=new T.Quaternion();let fog=scene.fog,background=scene.background;
 let active:ActivityEnvironment|null=null,activeCamera:T.PerspectiveCamera|undefined;
 const entranceRoot=new T.Group();entranceRoot.name='Activity entrances and restored terrace';scene.add(entranceRoot);
 const targets:T.Mesh[]=[];const labels:{canvas:HTMLCanvasElement;texture:T.CanvasTexture;names:typeof activityEntrances[number]['names']}[]=[];
 const stone=new T.MeshStandardMaterial({color:'#d8ddd1',roughness:.75}),metal=new T.MeshStandardMaterial({color:'#316d72',metalness:.5,roughness:.35});
 function box(root:T.Group,w:number,h:number,d:number,x:number,y:number,z:number,mat:T.Material){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);root.add(mesh);return mesh;}
 for(const e of activityEntrances){
  box(entranceRoot,5,.16,5,e.point[0],-.08,e.point[2]-1,stone);
  for(const dx of [-1.9,1.9])box(entranceRoot,.3,3.8,.4,e.point[0]+dx,1.9,e.point[2]-2,metal);
  const door=box(entranceRoot,3.5,2.8,.2,e.point[0],1.4,e.point[2]-2,metal);door.userData.activityEntrance=e.id;targets.push(door);
  box(entranceRoot,4.5,.3,3,e.point[0],4,e.point[2]-2,stone);
  const canvas=document.createElement('canvas');canvas.width=768;canvas.height=128;const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;labels.push({canvas,texture,names:e.names});const sign=new T.Mesh(new T.PlaneGeometry(4,2/3),new T.MeshBasicMaterial({map:texture}));sign.position.set(e.point[0],3.3,e.point[2]-1.86);entranceRoot.add(sign);
 }
 // The original expansion footprint remains walkable; no open basin or yard platform.
 const terrace=new T.Mesh(new T.CylinderGeometry(53,53,.6,64),stone);terrace.scale.z=43/53;terrace.position.set(-182,-.3,65);entranceRoot.add(terrace);
 box(entranceRoot,26,.5,6,-120,-.25,62,stone);
 box(entranceRoot,48,.5,40,-166,-.25,132,stone);
 box(entranceRoot,28,.5,16,-166,-.25,106,stone);
 function restore(camera:T.PerspectiveCamera){if(!active)return false;visibility.forEach((v,o)=>o.visible=v);visibility.clear();for(const value of roots.values())value.root.visible=false;scene.fog=fog;scene.background=background;camera.position.copy(position);camera.quaternion.copy(rotation);active=null;activeCamera=undefined;return true;}
 function setLocale(locale:string){for(const label of labels){const ctx=label.canvas.getContext('2d')!;ctx.fillStyle='#183c47';ctx.fillRect(0,0,768,128);ctx.fillStyle='#e7f5dc';ctx.font='bold 50px sans-serif';ctx.textAlign='center';ctx.fillText(label.names[locale==='de'||locale==='ru'?locale:'en'],384,82);label.texture.needsUpdate=true;}}
 setLocale('en');
 return {entranceRoot,targets,setLocale,get active(){return active;},
  register(id:ActivityEnvironment,root:T.Group,solids:T.Mesh[]){if(roots.has(id))throw new Error('Duplicate environment '+id);root.visible=false;root.updateMatrixWorld(true);roots.set(id,{root,solids,move:createCollision(solids,'activity:'+id)});},
  enter(id:ActivityEnvironment,camera:T.PerspectiveCamera,available:boolean){const env=roots.get(id),entry=activityEntrances.find(e=>e.id===id);if(active||!available||!env||!entry||camera.position.distanceTo(new T.Vector3(...entry.point))>7)return false;position.copy(camera.position);rotation.copy(camera.quaternion);fog=scene.fog;background=scene.background;scene.children.forEach(o=>visibility.set(o,o.visible));active=id;activeCamera=camera;this.enforce();camera.position.set(entry.spawn[0],entry.spawn[1],entry.spawn[2]);camera.lookAt(id==='creation-yard'?new T.Vector3(-166,2,132):id==='print-lab'?new T.Vector3(-66,2,52):new T.Vector3(-182,-2,65));return true;},
  enforce(){if(!active)return;const env=roots.get(active)!;for(const child of scene.children)child.visible=child===env.root;scene.fog=active==='living-lagoon'?aquaticFog:indoorFog;scene.background=scene.fog.color;},
  move(p:T.Vector3,delta:T.Vector3){if(!active)return;roots.get(active)!.move(p,delta);if(active==='creation-yard'){p.x=T.MathUtils.clamp(p.x,-188.5,-143.5);p.z=T.MathUtils.clamp(p.z,113,151);}if(active==='print-lab'){p.x=T.MathUtils.clamp(p.x,-75,-57);p.z=T.MathUtils.clamp(p.z,49,67);}},
  leave:restore,
  dispose(){if(activeCamera)restore(activeCamera);visibility.clear();roots.clear();entranceRoot.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});labels.forEach(l=>l.texture.dispose());entranceRoot.traverse(o=>{if(o instanceof T.Mesh&&o.material!==stone&&o.material!==metal)(o.material as T.Material).dispose();});stone.dispose();metal.dispose();entranceRoot.removeFromParent();active=null;},
 };
}

export function buildCreationStudio(scene:T.Scene,solids:T.Mesh[]){
 const root=new T.Group();root.name='Creation Studio';scene.add(root);
 const materials=[new T.MeshStandardMaterial({color:'#244554',roughness:.7}),new T.MeshStandardMaterial({color:'#c3d1cb',roughness:.7}),new T.MeshStandardMaterial({color:'#cfa56c',metalness:.5,roughness:.4})];
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,m=0)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),materials[m]);o.position.set(x,y,z);o.userData.room='creation-studio';root.add(o);solids.push(o);return o;};
 box(48,.18,40,-166,-.09,132,1);box(48,1,40,-166,14,132);
 for(const x of [-190,-142])box(.5,14,40,x,7,132);
 for(const z of [112,152])box(48,14,.5,-166,7,z);
 for(const z of [115,124,140,149]){for(const x of [-189,-143])box(1,13,1,x,6.5,z,2);box(47,.5,.6,-166,12.5,z,2);}
 const grid=new T.GridHelper(40,40,'#b1dacb','#51767b');grid.position.set(-166,.01,132);grid.scale.z=.8;root.add(grid);
 const light=new T.HemisphereLight('#d9f3ff','#35414c',3);root.add(light);for(const z of [120,144]){const l=new T.PointLight('#ffddae',220,45);l.position.set(-166,10,z);root.add(l);}
 const station=box(2,1.4,1,-166,.7,114,2);station.userData.creationYard=true;
 return {root,dispose(){root.children.forEach(o=>{if(o instanceof T.Mesh||o instanceof T.LineSegments)o.geometry.dispose();});materials.forEach(m=>m.dispose());(grid.material as T.Material).dispose();root.removeFromParent();}};
}

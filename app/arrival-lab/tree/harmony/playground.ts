import * as T from 'three';
import {standardMaterial} from '../visual-foundation';
import type {Locale} from '../topology';

export const playgroundCopy={
 en:{swing:'Sit on swing',ladder:'Climb ladder',wall:'Climb wall',down:'Climb down',slide:'Slide down',exit:'Get off',release:'Return to ground',swingHelp:'W / forward: pump · S / back: brake · E: get off',climbHelp:'W / forward: up · S / back: down · E: return',slideHelp:'Sliding · look around freely'},
 de:{swing:'Auf die Schaukel setzen',ladder:'Leiter hochsteigen',wall:'Kletterwand besteigen',down:'Hinunterklettern',slide:'Rutschen',exit:'Absteigen',release:'Zum Boden zurück',swingHelp:'W / vorwärts: Schwung · S / rückwärts: bremsen · E: absteigen',climbHelp:'W / vorwärts: hoch · S / rückwärts: runter · E: zurück',slideHelp:'Rutschen · frei umsehen'},
 ru:{swing:'Сесть на качели',ladder:'Подняться по лестнице',wall:'Подняться по скалодрому',down:'Спуститься',slide:'Скатиться с горки',exit:'Сойти',release:'Вернуться на землю',swingHelp:'W / вперёд: разгон · S / назад: тормоз · E: сойти',climbHelp:'W / вперёд: вверх · S / назад: вниз · E: вернуться',slideHelp:'Спуск · можно осматриваться'},
} satisfies Record<Locale,Record<string,string>>;
type TargetId='swing0'|'swing1'|'ladder'|'ladderDown'|'wall'|'wallDown'|'slide';
type Activity={type:'swing';i:number;angle:number;speed:number}|{type:'climb';wall:boolean;y:number}|{type:'slide';s:number;speed:number};

/** Equipment adapter: no renderer, listeners, clock or replacement player controller. */
export function createPlayground(parent:T.Group,obstacles:{bounds:T.Box3;mesh:T.Mesh}[],supportMeshes:T.Mesh[]){
 const root=new T.Group();root.name='Harmony · outdoor playground';root.position.set(-8.3,-.08,26.8);parent.add(root);
 const resources=new Set<{dispose:()=>void}>(),own=<V extends {dispose:()=>void}>(v:V)=>{resources.add(v);return v;};
 const mat=(c:string)=>own(standardMaterial(c,.8));
 const wood=mat('#bd9872'),dark=mat('#795b42'),teal=mat('#2faaa4'),sage=mat('#81968a'),yellow=mat('#e3b959'),sand=mat('#dfc29a'),rope=mat('#e3d3aa');
 const unit=own(new T.BoxGeometry(1,1,1)),cylinder=own(new T.CylinderGeometry(1,1,1,8));
 const staticMeshes:T.Mesh[]=[],batches:T.InstancedMesh[]=[];
 function mesh(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number,p:T.Object3D=root){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.userData={home:true,noCollision:true};p.add(o);return o;}
 function solid(o:T.Mesh){root.updateWorldMatrix(true,true);o.geometry.computeBoundingBox();const matrix=new T.Matrix4().copy(parent.matrixWorld).invert().multiply(o.matrixWorld);obstacles.push({bounds:o.geometry.boundingBox!.clone().applyMatrix4(matrix),mesh:o});o.userData.noCollision=false;return o;}
 function box(w:number,h:number,d:number,x:number,y:number,z:number,m=wood,collision=false,p:T.Object3D=root){const o=mesh(unit,m,x,y,z,p);o.scale.set(w,h,d);if(collision)solid(o);else if(p===root)staticMeshes.push(o);return o;}
 function cyl(r:number,h:number,x:number,y:number,z:number,m=wood,p:T.Object3D=root){const o=mesh(cylinder,m,x,y,z,p);o.scale.set(r,h,r);if(p===root)staticMeshes.push(o);return o;}
 // Deterministic bark flecks, with the foundation's color-map convention.
 const pixels=new Uint8Array(64*64*4);let seed=613;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<64*64;i++){pixels.set([176,139,96,255],i*4);}
 for(let i=0;i<360;i++){const x=Math.floor(random()*64),y=Math.floor(random()*64),w=1+Math.floor(random()*4),shade=.65+random()*.6;for(let dx=0;dx<w;dx++)for(let dy=0;dy<2;dy++){const k=(((y+dy)%64)*64+(x+dx)%64)*4;pixels.set([Math.round(176*shade),Math.round(139*shade),Math.round(96*shade),255],k);}}
 const chipTexture=own(new T.DataTexture(pixels,64,64));chipTexture.colorSpace=T.SRGBColorSpace;chipTexture.wrapS=chipTexture.wrapT=T.RepeatWrapping;chipTexture.repeat.set(9,8);chipTexture.needsUpdate=true;
 const chips=mat('#ffffff');chips.map=chipTexture;
 // The thin bed is flush with the existing cap; there is no perimeter movement clamp.
 const bed=mesh(own(new T.CylinderGeometry(1,1,1,32)),chips,0,-.006,0);bed.scale.set(5.65,.034,4.7);bed.name='Playground · wood-chip bed';
 const deck=box(1.8,.12,1.8,-3,1.14,-2);deck.name='Playground · tower deck';solid(deck);supportMeshes.push(deck);
 for(const x of [-3.78,-2.22])for(const z of [-2.78,-1.22])solid(cyl(.07,2.9,x,1.45,z));
 const roof=mesh(own(new T.ConeGeometry(1.44,.7,4)),teal,-3,3.25,-2);roof.rotation.y=Math.PI/4;roof.name='Playground · turquoise roof';
 box(.04,.3,.04,-3,3.75,-2,dark);box(.3,.18,.02,-2.85,3.8,-2,yellow);
 box(1.65,.48,.06,-3,1.48,-2.86,sage,true);box(1.8,.07,.10,-3,1.75,-2.86,dark);
 // South rail leaves an opening above the climbing wall; west leaves the ladder opening.
 for(const x of [-3.66,-2.34])box(.38,.48,.06,x,1.48,-1.14,sage,true);
 for(const z of [-2.66,-1.34])box(.06,.48,.38,-3.86,1.48,z,sage,true);
 for(const z of [-2.32,-1.68])box(.07,1.6,.07,-3.97,.8,z,dark,true);
 for(let i=0;i<5;i++)box(.07,.06,.64,-3.97,.22+i*.235,-2,i%2?teal:yellow);
 // A compact wall shares the climb mechanism and has a real opening onto the deck.
 box(.94,1.2,.09,-3,.6,-1.1,dark,true).name='Playground · climbing wall';
 const holdGeometry=own(new T.IcosahedronGeometry(.095,0));
 for(let i=0;i<8;i++){const hold=mesh(holdGeometry,i%3===0?yellow:i%3===1?teal:sage,-3+(i%2?-.25:.25),.17+Math.floor(i/2)*.27,-1.02);hold.rotation.z=(i%3-1)*.35;}
 const curve=new T.CatmullRomCurve3([[-2.25,1.2],[-1.8,1.16],[-.9,.86],[.1,.5],[1,.3],[1.8,.22],[2.8,.12],[3.3,.08]].map(([x,y])=>new T.Vector3(x,y,-2)));
 const length=curve.getLength(),points=curve.getSpacedPoints(32),positions:number[]=[],indices:number[]=[];
 points.forEach(p=>positions.push(p.x,p.y+.02,p.z-.30,p.x,p.y+.02,p.z+.30,p.x,p.y+.19,p.z-.35,p.x,p.y+.19,p.z+.35));
 for(let i=0;i<32;i++){const a=i*4,b=a+4;indices.push(a,a+1,b,a+1,b+1,b,a,a+2,b,a+2,b+2,b,a+1,b+1,a+3,a+3,b+1,b+3);}
 const trough=own(new T.BufferGeometry());trough.setAttribute('position',new T.Float32BufferAttribute(positions,3));trough.setIndex(indices);trough.computeVertexNormals();
 const slideMaterial=own(teal.clone());slideMaterial.side=T.DoubleSide;mesh(trough,slideMaterial,0,0,0).name='Playground · curved slide';
 // Small segment bounds match the visible trajectory; no coarse whole-slide AABB.
 for(let i=0;i<points.length-1;i++){const a=points[i]!,b=points[i+1]!;box(b.x-a.x+.035,Math.abs(b.y-a.y)+.20,.7,(a.x+b.x)/2,(a.y+b.y)/2+.07,-2,teal,true).visible=false;}
 for(const x of [-1,.2]){const p=points.reduce((a,b)=>Math.abs(a.x-x)<Math.abs(b.x-x)?a:b);for(const z of [-2.28,-1.72])box(.07,p.y,.07,x,p.y/2,z,dark);}
 const swings:{group:T.Group;settle:number;from:number}[]=[];
 for(const x of [2.4,4.6])for(const side of [-1,1]){const leg=cyl(.08,2.56,x,1.2,2.5+side*.45);leg.rotation.x=-side*.359;solid(leg);}
 const beam=cyl(.09,2.4,3.5,2.4,2.5);beam.rotation.z=Math.PI/2;
 for(const x of [2.9,4.1]){const group=new T.Group();group.position.set(x,2.35,2.5);root.add(group);for(const dx of [-.23,.23])cyl(.014,1.75,dx,-.875,0,rope,group);box(.5,.06,.25,0,-1.75,0,yellow,false,group);box(.5,.025,.26,0,-1.79,0,sage,false,group);swings.push({group,settle:0,from:0});}
 // House-local (-6.5, 23): between radial paths, north of the swing/slide runouts.
 // Construct at the final pose so collider bounds and batched matrices agree.
 const sandX=1.8,sandZ=-3.8;
 for(const dz of [-.9,.9])box(2.4,.22,.12,sandX,.11,sandZ+dz,dark,true);
 for(const dx of [-1.2,1.2])box(.12,.22,1.9,sandX+dx,.11,sandZ,dark,true);
 const sandbox=box(2.3,.16,1.7,sandX,.10,sandZ,sand);sandbox.name='Playground · raised sand surface';
 for(const dz of [-.9,.9])box(2.4,.08,.12,sandX,.215,sandZ+dz,wood);
 for(const dx of [-1.2,1.2])box(.12,.08,1.9,sandX+dx,.215,sandZ,wood);
 box(1.7,.08,.45,-.5,.46,4.1,wood,true).name='Playground · garden bench';box(1.7,.38,.07,-.5,.72,4.28,sage,true);for(const x of [-1.15,.15])box(.09,.46,.32,x,.23,4.1,dark,true);
 // Batch only non-colliding static boxes/cylinders. Collision meshes keep their real transforms.
 for(const g of [unit,cylinder])for(const m of [wood,dark,teal,sage,yellow]){const list=staticMeshes.filter(o=>o.geometry===g&&o.material===m&&o.userData.noCollision&&o!==deck);if(list.length<2)continue;const batch=new T.InstancedMesh(g,m,list.length);batch.userData.noCollision=true;list.forEach((o,i)=>{o.updateMatrix();batch.setMatrixAt(i,o.matrix);o.removeFromParent();});batch.computeBoundingSphere();root.add(batch);batches.push(batch);}
 const targets:{id:TargetId;point:T.Vector3;deck:boolean;key:'swing'|'ladder'|'down'|'wall'|'slide';radius:number}[]=[
  {id:'ladder',point:new T.Vector3(-4.5,.08,-2),deck:false,key:'ladder',radius:.85},
  {id:'ladderDown',point:new T.Vector3(-3.48,1.2,-2),deck:true,key:'down',radius:.55},
  {id:'wall',point:new T.Vector3(-3,.08,-.55),deck:false,key:'wall',radius:.85},
  {id:'wallDown',point:new T.Vector3(-3,1.2,-1.6),deck:true,key:'down',radius:.45},
  {id:'slide',point:new T.Vector3(-2.45,1.2,-2),deck:true,key:'slide',radius:.6},
  ...([0,1] as const).map(i=>({id:`swing${i}` as TargetId,point:new T.Vector3(i?4.1:2.9,.08,2.5),deck:false,key:'swing' as const,radius:.85})),
 ];
 let activity:Activity|undefined,disposed=false,cooldown=0;
 const local=new T.Vector3(),point=new T.Vector3(),tangent=new T.Vector3();
 function feet(eye:T.Vector3){root.updateWorldMatrix(true,false);root.worldToLocal(local.copy(eye));local.y-=1.65;return local;}
 function nearest(eye:T.Vector3){if(disposed||activity||cooldown>0)return;const p=feet(eye);let best:typeof targets[number]|undefined,distance=Infinity;for(const t of targets){if(Math.abs(p.y-t.point.y)>.3)continue;const d=Math.hypot(p.x-t.point.x,p.z-t.point.z);if(d<t.radius&&d<distance){best=t;distance=d;}}return best;}
 function put(camera:T.Camera,p:T.Vector3,eyeHeight=1.65){point.copy(p);point.y+=eyeHeight;camera.position.copy(root.localToWorld(point));}
 function exit(camera:T.Camera,canExit:(p:T.Vector3)=>boolean){if(!activity)return false;const a=activity;
  if(a.type==='swing')point.set(a.i?4.1:2.9,.08,.55);else if(a.type==='slide')point.set(3.65,.08,-2);else point.set(a.wall?-3:-4.65,.08,a.wall?-.45:-2);
  const base=point.clone();let found=false;
  // Use the ordinary collision owner for each ground landing, including placed objects.
  for(const [dx,dz] of [[0,0],[.7,0],[-.7,0],[0,.7],[0,-.7]]){point.copy(base);point.x+=dx!;point.z+=dz!;point.y+=1.65;root.localToWorld(point);if(canExit(point)){found=true;break;}}
  if(!found)return false;const destination=point;
  camera.position.copy(destination);if(a.type==='swing'){const s=swings[a.i]!;s.from=s.group.rotation.x;s.settle=1.2;}
  activity=undefined;cooldown=.5;return true;
 }
 function interact(camera:T.Camera,canExit:(p:T.Vector3)=>boolean){if(disposed||cooldown>0)return false;if(activity)return activity.type!=='slide'&&exit(camera,canExit);const t=nearest(camera.position);if(!t)return false;cooldown=.35;
  if(t.id.startsWith('swing')){const i=t.id==='swing0'?0:1;swings[i]!.settle=0;activity={type:'swing',i,angle:-swings[i]!.group.rotation.x,speed:.15};}
  else if(t.id==='slide')activity={type:'slide',s:0,speed:.55};
  else activity={type:'climb',wall:t.id.startsWith('wall'),y:t.deck?1.2:.08};
  const a=activity;const direction=new T.Vector3(a.type==='slide'||(a.type==='climb'&&!a.wall)?1:0,0,a.type==='slide'||(a.type==='climb'&&!a.wall)?0:-1).transformDirection(root.matrixWorld);camera.lookAt(point.copy(camera.position).add(direction));return true;
 }
 function update(dt:number,input:number,camera:T.Camera,canExit:(p:T.Vector3)=>boolean,enabled:boolean){if(disposed||(!activity&&cooldown===0&&swings[0]!.settle===0&&swings[1]!.settle===0))return false;
  dt=Number.isFinite(dt)?T.MathUtils.clamp(dt,0,.05):0;cooldown=Math.max(0,cooldown-dt);
  // Far-island handling resets the finite settling job; idle equipment never simulates.
  for(const s of swings)if(s.settle>0){s.settle=enabled?Math.max(0,s.settle-dt):0;const u=s.settle/1.2;s.group.rotation.x=s.settle>0?s.from*u*u*(3-2*u):0;}
  const a=activity;if(!a||!enabled)return false;const f=T.MathUtils.clamp(input,-1,1);
  if(a.type==='swing'){for(let t=0;t<dt;){const h=Math.min(1/120,dt-t);const pump=f>0?f*1.9*(Math.abs(a.speed)<.05?1:Math.sign(a.speed)):0;a.speed+=(-9.81/1.75*Math.sin(a.angle)-(.14+Math.max(0,-f)*3)*a.speed+pump)*h;a.angle+=a.speed*h;if(Math.abs(a.angle)>1.05){a.angle=Math.sign(a.angle)*1.05;a.speed*=-.2;}t+=h;}
   const s=swings[a.i]!;s.group.rotation.x=-a.angle;s.group.updateWorldMatrix(true,false);camera.position.copy(s.group.localToWorld(point.set(0,-1.75+.75,0)));
  }else if(a.type==='climb'){
   a.y=T.MathUtils.clamp(a.y+f*.85*dt,.08,1.2);
   // Endpoint completion requires directional intent, so entering from rest remains attached.
   if(a.y>=1.2&&f>0){put(camera,point.set(a.wall?-3:-3.4,1.2,a.wall?-1.65:-2));activity=undefined;cooldown=.5;return true;}
   if(a.y<=.08&&f<0){exit(camera,canExit);return true;}
   put(camera,point.set(a.wall?-3:-4.35,a.y,a.wall?-.65:-2));
  }else{const u=Math.min(1,a.s/length);curve.getTangentAt(u,tangent);a.speed=T.MathUtils.clamp(a.speed+(9.81*Math.max(0,-tangent.y)*.5-.35*a.speed)*dt,.55,3.6);if(u>.72)a.speed=T.MathUtils.lerp(a.speed,.7,1-Math.exp(-4*dt));a.s=Math.min(length,a.s+a.speed*dt);curve.getPointAt(a.s/length,point);put(camera,point,1.65-.6*T.MathUtils.smoothstep(a.s/length,0,.12)+.6*T.MathUtils.smoothstep(a.s/length,.78,1));if(a.s>=length)exit(camera,canExit);}
  return true;
 }
 function support(x:number,z:number,y:number){const px=x-root.position.x,pz=z-root.position.z,deckY=root.position.y+1.2;return px>=-3.9&&px<=-2.1&&pz>=-2.9&&pz<=-1.1&&y>=deckY-.3?deckY:undefined;}
 return {root,swings,targets,curve,length,nearest,interact,update,exit,support,get active(){return !!activity;},get kind(){return activity?.type;},prompt(eye:T.Vector3,lang:Locale){const c=playgroundCopy[lang];if(activity)return activity.type==='slide'?'':activity.type==='swing'?c.exit:c.release;const t=nearest(eye);return t?c[t.key]:'';},dispose(){if(disposed)return;disposed=true;activity=undefined;root.removeFromParent();batches.forEach(b=>b.dispose());resources.forEach(r=>r.dispose());resources.clear();}};
}

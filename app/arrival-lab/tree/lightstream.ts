import * as T from 'three';
import {routes,progress,type IslandId,type Route} from './topology';

/** The route curve is authoritative for travel, tube sections, strands and portal attachments. */
export const streamSection={radius:3.25,strandRadius:2.96,segments:128,radialSegments:32};
const routeFrames=new WeakMap<Route,ReturnType<T.Curve<T.Vector3>['computeFrenetFrames']>>();
export function lightstreamSection(route:Route,u:number){
 let frames=routeFrames.get(route);if(!frames){frames=route.curve.computeFrenetFrames(streamSection.segments,false);routeFrames.set(route,frames);}
 const f=T.MathUtils.clamp(u,0,1)*streamSection.segments,a=Math.floor(f),b=Math.min(streamSection.segments,a+1),tangent=route.curve.getTangentAt(u).normalize();
 const normal=frames.normals[a]!.clone().lerp(frames.normals[b]!,f-a).projectOnPlane(tangent).normalize(),binormal=new T.Vector3().crossVectors(tangent,normal).normalize();
 const center=route.curve.getPointAt(u),rotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(normal,binormal,tangent));
 return {center,tangent,normal,binormal,rotation,radius:streamSection.radius};
}
export function portalAttachment(route:Route,endpoint:0|1){const section=lightstreamSection(route,endpoint);return {...section,endpoint,platform:section.center.clone().add(new T.Vector3(0,-1.65+.08,0))};}

/** One indexed ribbon batch per route: UV.x is physical distance, UV.y crosses a ribbon. */
export function ribbonGeometry(route:Route){
 const segments=streamSection.segments;
 const positions:number[]=[],uv:number[]=[],tones:number[]=[],indices:number[]=[];
 for(let strand=0;strand<8;strand++)for(let j=0;j<=segments;j++){
  const u=j/segments,section=lightstreamSection(route,u),center=section.center,angle=strand*Math.PI/4;
  for(const side of [-1,1]){
   const a=angle+side*.065,p=center.clone().addScaledVector(section.normal,Math.cos(a)*streamSection.strandRadius).addScaledVector(section.binormal,Math.sin(a)*streamSection.strandRadius);
   positions.push(p.x,p.y,p.z);uv.push(u*route.length/28,(side+1)/2);tones.push(strand%3===0?1:0);
  }
  if(j<segments){const n=(strand*(segments+1)+j)*2;indices.push(n,n+1,n+2,n+1,n+3,n+2);}
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setAttribute('streamTone',new T.Float32BufferAttribute(tones,1));geometry.setIndex(indices);geometry.computeBoundingSphere();return geometry;
}
function currentMaterial(){const material=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,toneMapped:false,
 uniforms:{phase:{value:0},energy:{value:0}},
 vertexShader:'attribute float streamTone;varying float tone;varying vec2 vUv; void main(){tone=streamTone;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying float tone;varying vec2 vUv;uniform float phase;uniform float energy;
 void main(){float edge=abs(vUv.y*2.-1.);float core=exp(-edge*edge*20.);float halo=pow(1.-edge,1.4);
 float wave=fract(vUv.x-phase);float head=exp(-pow((wave-.72)*16.,2.));float trail=smoothstep(.12,.72,wave)*(1.-smoothstep(.72,.8,wave));
 float pulse=head*.85+trail*.25;vec3 color=mix(vec3(.40,.76,1.),vec3(1.,.79,.38),tone);
 float light=.38+core*.8+pulse*(1.6+energy*1.8);gl_FragColor=vec4(color*light,(halo*.38+core*.45)*( .75+pulse+energy*.22));}`});material.forceSinglePass=true;return material;}
export function createLightstream(root:T.Group){
 const glass=new T.MeshBasicMaterial({color:'#add9e6',transparent:true,opacity:.035,depthWrite:false,side:T.DoubleSide});glass.forceSinglePass=true;
 const metal=new T.MeshBasicMaterial({color:'#c7c9b4',transparent:true,opacity:.55});
 const ringGeometry=new T.TorusGeometry(streamSection.radius,.04,4,streamSection.radialSegments),dummy=new T.Object3D(),axis=new T.Vector3(0,0,1);
 const networks=routes.map(route=>{
  const group=new T.Group();group.name=`Lightstream ${route.id}`;root.add(group);
  const near=new T.Group();group.add(near);
  const tunnel=new T.Mesh(new T.TubeGeometry(route.curve,streamSection.segments,streamSection.radius,streamSection.radialSegments,false),glass);near.add(tunnel);
  const rings=new T.InstancedMesh(ringGeometry,metal,17);
  for(let j=0;j<17;j++){const section=lightstreamSection(route,j/16);dummy.position.copy(section.center);dummy.quaternion.copy(section.rotation);dummy.updateMatrix();rings.setMatrixAt(j,dummy.matrix);}near.add(rings);
  const material=currentMaterial(),ribbons=new T.Mesh(ribbonGeometry(route),material);group.add(ribbons);
  const farGeometry=new T.TubeGeometry(route.curve,64,.30,4,false),farUv=farGeometry.getAttribute('uv');for(let j=0;j<farUv.count;j++)farUv.setX(j,farUv.getX(j)*route.length/28);
  farGeometry.setAttribute('streamTone',new T.Float32BufferAttribute(new Float32Array(farUv.count),1));
  const far=new T.Mesh(farGeometry,material);group.add(far);
  return {route,tunnel,rings,midpoint:route.curve.getPointAt(.5),near,ribbons,far,material,energy:0,phase:0,speed:.32,tier:'FULL'};
 });
 const vessel=new T.Group();vessel.name='Passenger light envelope';root.add(vessel);
 const envelope=new T.MeshBasicMaterial({color:'#c1eeff',transparent:true,opacity:.10,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});envelope.forceSinglePass=true;
 const arc=new T.MeshBasicMaterial({color:'#fff0c1',transparent:true,opacity:.7,depthWrite:false,toneMapped:false});
 const shell=new T.Mesh(new T.CylinderGeometry(2.55,2.55,2.8,32,1,true),envelope);shell.rotation.x=Math.PI/2;vessel.add(shell);
 const leading=new T.Mesh(new T.TorusGeometry(2.5,.045,5,48,Math.PI*1.5),arc);leading.position.z=1.25;vessel.add(leading);
 const bead=new T.Mesh(new T.SphereGeometry(.32,8,6),arc);bead.position.set(0,2.5,0);vessel.add(bead);
 let previous=0,lastRoute:string|undefined;
 return {networks,update(time:number,current:IslandId,position:T.Vector3,activeRoute?:string,reduced=false,fraction=0){
  const dt=Math.min(.05,Math.max(0,time-previous));previous=time;
  for(const n of networks){
   const active=n.route.id===activeRoute,distance=Math.min(position.distanceTo(n.route.start),position.distanceTo(n.route.end),position.distanceTo(n.midpoint));
   const target=active?(fraction===0?.45:(.65+.35*Math.sin(Math.PI*fraction))*(1-progress((fraction-.85)/.15))):0;
   n.energy+=(target-n.energy)*(1-Math.exp(-dt*4));
   const speed=(.32+n.energy*1.5)*(active&&current===n.route.to?-1:1);n.speed+=(speed-n.speed)*(1-Math.exp(-dt*3));
   if(!reduced)n.phase+=dt*n.speed;
   n.material.uniforms.phase!.value=reduced?0:n.phase;n.material.uniforms.energy!.value=reduced?0:n.energy;
   n.tier=active||distance<(n.tier==='FULL'?210:190)?'FULL':distance<(n.tier==='DORMANT'?500:540)?'REDUCED':'DORMANT';
   n.near.visible=n.tier==='FULL';n.ribbons.visible=n.tier!=='DORMANT';n.far.visible=n.tier==='DORMANT';
  }
  if(activeRoute)lastRoute=activeRoute;
  const vesselEnergy=networks.find(n=>n.route.id===lastRoute)?.energy||0;
  vessel.visible=!!activeRoute||(!reduced&&vesselEnergy>.005);
  envelope.opacity=reduced?.07:vesselEnergy*.13;arc.opacity=reduced?.5:vesselEnergy*.85;
  if(activeRoute){const route=routes.find(r=>r.id===activeRoute)!;const reverse=current===route.to,u=reverse?1-progress(fraction):progress(fraction);
   vessel.position.copy(position);vessel.quaternion.setFromUnitVectors(axis,route.curve.getTangentAt(u).multiplyScalar(reverse?-1:1));

  }
 }};
}

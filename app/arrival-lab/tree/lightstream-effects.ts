import * as T from 'three';
import {type Route,type IslandId,travelProgress,travelVelocity} from './topology';
import {effectPatterns} from './lightstream-patterns';
export type EffectFamily=keyof typeof effectPatterns;
export type StreamConfig={family:EffectFamily;colors:[string,string];intensity:number;particles:number;complexity:number;exterior:number;journey:number;speed:number};
export const endpointPalette:Record<IslandId,string>={keter:'#eee9d9',chokhmah:'#b9e3ed',binah:'#bdb5e3',chesed:'#a8d7ce',gevurah:'#e0ac9b',tiferet:'#ecd398',netzach:'#80cec0',hod:'#94bce0',yesod:'#c3b4e1',malkhut:'#d4bd96'};
export function streamPreset(route:Route):StreamConfig{
 const family:EffectFamily=route.effect?.preset&&route.effect.preset in effectPatterns?route.effect.preset as EffectFamily:route.letter.category==='double'?'duality':route.letter.category==='simple'?'geometry':route.letter.name==='Alef'?'air':route.letter.name==='Mem'?'water':'fire';
 const seed=[...route.id].reduce((n,c)=>n+c.charCodeAt(0),0)%17/16;
 const colors:[string,string]=family==='air'?['#eef4ff','#bed9ef']:family==='water'?['#39cdbd','#345cb8']:family==='fire'?['#ffd994','#ee9949']:[endpointPalette[route.from],endpointPalette[route.to]];
 return {family,colors,intensity:.9+seed*.1,particles:.8+seed*.2,complexity:.45+seed*.25,exterior:.85,journey:1,speed:.7+seed*.4};
}
export function journeyState(fraction:number,reverse:boolean,ramp=.2){const physical=travelProgress(fraction,ramp);return {u:reverse?1-physical:physical,direction:reverse?-1:1,velocity:travelVelocity(fraction,ramp)*(1-ramp),energy:Math.sin(Math.PI*T.MathUtils.clamp(fraction,0,1))**1.3};}
const common=`uniform float uT,uRich,uEn,uLen,uFlow,uInt,uCamU,uDir,uPar,uLocal,uSpeed;uniform vec3 uC0,uC1;`;
const colorOutput=`
#include <tonemapping_fragment>
#include <colorspace_fragment>
`;
// Every effect uses the same Tree root coordinates, including shader-displaced vertices.
const isolationFragment=`
varying vec3 vStreamPosition;
uniform vec3 uIsolationStart, uIsolationAxis;
uniform float uIsolationLength, uIsolationRadiusSquared;

void clipForeignStream(vec3 streamPosition) {
 if (uIsolationLength <= 0.) return;
 vec3 offset = streamPosition - uIsolationStart;
 float along = dot(offset, uIsolationAxis);
 if (along < 0. || along > uIsolationLength) return;
 vec3 radial = offset - along * uIsolationAxis;
 if (dot(radial, radial) < uIsolationRadiusSquared) discard;
}
`;

export function createStreamEffect(route:Route,section:(u:number)=>{center:T.Vector3;normal:T.Vector3;binormal:T.Vector3},radius:number){
 let config=streamPreset(route);const group=new T.Group();group.name='Effect '+route.id;
 const samples=Array.from({length:65},(_,i)=>section(i/64));
 const data=new Float32Array(65*3*4);samples.forEach((s,i)=>[s.center,s.normal,s.binormal].forEach((v,row)=>data.set([v.x,v.y,v.z,1],(row*65+i)*4)));
 const texture=new T.DataTexture(data,65,3,T.RGBAFormat,T.FloatType);texture.needsUpdate=true;texture.minFilter=texture.magFilter=T.NearestFilter;texture.colorSpace=T.NoColorSpace;
 const uniforms={uSpeed:{value:1},uT:{value:0},uRich:{value:0},uEn:{value:0},uLen:{value:route.length},uFlow:{value:0},uInt:{value:1},uCamU:{value:0},uDir:{value:1},uPar:{value:0},uLocal:{value:0},uC0:{value:new T.Color()},uC1:{value:new T.Color()},uCurve:{value:texture},uPx:{value:500},uIsolationStart:{value:new T.Vector3()},uIsolationAxis:{value:new T.Vector3()},uIsolationLength:{value:0},uIsolationRadiusSquared:{value:radius*radius}};
 const positions:number[]=[],normals:number[]=[],bins:number[]=[],params:number[]=[],indices:number[]=[];
 for(let strand=0;strand<6;strand++)for(let j=0;j<=128;j++){
  const s=section(j/128);for(const side of [-1,1]){positions.push(...s.center.toArray());normals.push(...s.normal.toArray());bins.push(...s.binormal.toArray());params.push(j/128,strand,side,6);}
  if(j<128){const k=(strand*129+j)*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
 }
 const geo=new T.BufferGeometry();for(const [name,array,size] of [['position',positions,3],['aN',normals,3],['aB',bins,3],['aP',params,4]] as const)geo.setAttribute(name,new T.Float32BufferAttribute(array,size));geo.setIndex(indices);geo.computeBoundingBox();geo.boundingBox!.expandByScalar(5);geo.computeBoundingSphere();geo.boundingSphere!.radius+=5;
 const pg=new T.BufferGeometry(),seeds:number[]=[];let seed=17;for(let i=0;i<768*4;i++){seed=seed*16807%2147483647;seeds.push(seed/2147483647*(i%4===2?Math.PI*2:1));}pg.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(768*3),3));pg.setAttribute('aS',new T.Float32BufferAttribute(seeds,4));pg.boundingBox=geo.boundingBox!.clone();pg.boundingSphere=geo.boundingSphere!.clone();
 const ribbon=new T.Mesh(geo),particles=new T.Points(pg);
 // The shell is always present, including distant, low-quality and reduced-motion views.
 // It uses the same authoritative centerline and radius as the entrance portals.
 const shellGeometry=new T.TubeGeometry(route.curve,1,radius,32,false);
 const shellMaterial=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.NormalBlending,
 vertexShader:`varying vec3 vStreamPosition;varying vec3 vN,vV;varying vec2 vUv;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vStreamPosition=position;vN=normalMatrix*normal;vV=-mv.xyz;vUv=uv;gl_Position=projectionMatrix*mv;}`,
 fragmentShader:common+isolationFragment+`varying vec3 vN,vV;varying vec2 vUv;void main(){clipForeignStream(vStreamPosition);float u=vUv.x;float edge=pow(1.-abs(dot(normalize(vN),normalize(vV))),1.6);float ring=pow(.5+.5*cos(u*uLen*1.0472-uFlow*2.7),6.);vec3 c=mix(mix(uC0,uC1,smoothstep(0.,1.,u)),vec3(1.),.2+ring*.4);float mouth=smoothstep(0.,1.5,u*uLen)*smoothstep(0.,1.5,(1.-u)*uLen);gl_FragColor=vec4(c,(.2+.32*edge+.32*ring)*uInt*mouth);`+colorOutput+`}`});
 shellMaterial.forceSinglePass=true;
 const shell=new T.Mesh(shellGeometry,shellMaterial);shell.name='Continuous tube '+route.id;
 shell.renderOrder=1;ribbon.renderOrder=2;particles.renderOrder=3;group.add(shell,ribbon,particles);(ribbon.material as T.Material).dispose();(particles.material as T.Material).dispose();
 function material(vs:string,fs:string){const m=new T.ShaderMaterial({uniforms,vertexShader:common+`varying vec3 vStreamPosition;`+vs,fragmentShader:common+isolationFragment+fs,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending});m.forceSinglePass=true;return m;}
 function build(){const fx=effectPatterns[config.family];
 ribbon.material=material(`attribute vec3 aN,aB;attribute vec4 aP;varying vec2 vUv;varying float vI,vU,vK;`+fx.rib+`void main(){vec4 r=rib(aP.x,aP.y,aP.w,uT,uEn);float rad=r.y;float a=r.x+aP.z*mix(.85,r.z,smoothstep(0.,.65,uRich))/rad;vec3 p=position+(aN*cos(a)+aB*sin(a))*rad;vUv=vec2(aP.x*uLen/26.,aP.z*.5+.5);vI=aP.y;vU=aP.x;vK=aP.y<2.?1.:uRich;vStreamPosition=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 `varying vec2 vUv;varying float vI,vU,vK;`+fx.pat+`void main(){clipForeignStream(vStreamPosition);float edge=abs(vUv.y*2.-1.);float core=exp(-edge*edge*5.);vec3 col=uPar>.5?(mod(vI,2.)<.5?uC0:uC1):mix(uC0,uC1,smoothstep(0.,1.,vU));float pattern=pat(vUv,vI,uT,uFlow,uEn);float local=exp(-pow((vU-uCamU)*12.,2.))*uEn;float alpha=core*pattern*uInt*(.35+uRich*.22)*vK*(1.+local*.35)*smoothstep(0.,.025,vU)*(1.-smoothstep(.975,1.,vU));gl_FragColor=vec4(col,alpha);`+colorOutput+`}`);
 particles.material=material(`attribute vec4 aS;uniform sampler2D uCurve;uniform float uPx,uIsolationLength;varying vec3 vPointRight,vPointUp;varying float vA,vU;`+fx.pm+`vec3 sampleCurve(float u,float row){float f=u*64.;float i=min(floor(f),63.);return mix(texture2D(uCurve,vec2((i+.5)/65.,row)).xyz,texture2D(uCurve,vec2((i+1.5)/65.,row)).xyz,f-i);}void main(){float span=min(1.,90./uLen);float moving=fract(aS.x+uFlow*(.6+aS.y*.8)*12./(uLen*mix(1.,span,uLocal)));float u=clamp(mix(moving,uCamU+(moving-.5)*span,uLocal),.001,.999);vec3 c=sampleCurve(u,1./6.),n=normalize(sampleCurve(u,.5)),b=normalize(sampleCurve(u,5./6.));vec4 q=pm(u,aS,uT,uEn);vec3 p=c+(n*cos(q.x)+b*sin(q.x))*q.y;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(q.z*uPx/max(1.,-mv.z),2.4,16.);vStreamPosition=p;
 // Expand the point's screen-aligned footprint at its depth so clipping
 // applies to the visible sprite fragments as well as the particle center.
 if (uIsolationLength > 0.) {
  float size = gl_PointSize * -mv.z / uPx;
  mat3 viewToStream = transpose(mat3(modelViewMatrix));
  vPointRight = viewToStream[0] * size;
  vPointUp = viewToStream[1] * size;
 }
 vA=q.w*(.5+.5*aS.w)*uRich*smoothstep(0.,.03,u)*(1.-smoothstep(.97,1.,u));vU=u;}`,
 `varying vec3 vPointRight,vPointUp;varying float vA,vU;void main(){float r=length((gl_PointCoord-.5)*vec2(uSpeed,1.))*2.;if(r>1.)discard;
 if (uIsolationLength > 0.) {
  vec2 offset = gl_PointCoord - .5;
  clipForeignStream(vStreamPosition + offset.x * vPointRight - offset.y * vPointUp);
 }
 gl_FragColor=vec4(mix(mix(uC0,uC1,vU),vec3(1.),.4*(1.-r)),pow(1.-r,1.6)*vA*uInt*1.4);`+colorOutput+`}`);
 }
 function apply(value:Partial<StreamConfig>){const next={...config,...value};if(!(next.family in effectPatterns))throw Error('Invalid stream family');for(const key of ['intensity','particles','complexity','exterior','journey','speed'] as const)if(!Number.isFinite(next[key])||next[key]<0||next[key]>(key==='speed'?3:key==='intensity'?1.5:1))throw Error('Invalid stream '+key);if(!Array.isArray(next.colors)||next.colors.length!==2||next.colors.some(c=>!/^#[0-9a-f]{6}$/i.test(c)))throw Error('Invalid endpoint colors');const changed=next.family!==config.family;config={...next,colors:[...next.colors]};if(changed){(ribbon.material as T.Material).dispose();(particles.material as T.Material).dispose();build();}uniforms.uC0.value.set(config.colors[0]);uniforms.uC1.value.set(config.colors[1]);uniforms.uPar.value=config.family==='duality'?1:0;}
 build();apply({});let detail=0,flow=0;
 return {group,shell,ribbon,particles,uniforms,get config(){return {...config,colors:[...config.colors]};},apply,
 update(dt:number,time:number,position:T.Vector3,active:boolean,fraction:number,reverse:boolean,reduced:boolean,quality:'low'|'medium'|'high',travelSpeed=1){
 let d=Infinity;for(let i=0;i<samples.length;i+=2)d=Math.min(d,position.distanceToSquared(samples[i]!.center));const near=1-T.MathUtils.smoothstep(Math.sqrt(d),12,95),state=journeyState(fraction,reverse,route.flight.ramp);
 uniforms.uSpeed.value=active&&!reduced?T.MathUtils.clamp(travelSpeed,1,1.35):1;
 const target=active?config.journey:near*.85;detail+=(target-detail)*(1-Math.exp(-dt*3));if(!reduced)flow+=dt*config.speed*(active?state.direction*(.35+state.velocity*2*uniforms.uSpeed.value):.45);uniforms.uFlow.value=flow;uniforms.uT.value=reduced?0:time*config.speed;uniforms.uRich.value=detail;uniforms.uEn.value=active?state.energy:0;uniforms.uCamU.value=state.u;uniforms.uLocal.value=active?1:0;uniforms.uDir.value=state.direction;uniforms.uInt.value=config.intensity*(config.exterior+(1-config.exterior)*Math.max(near,detail));
 const count=Math.floor((quality==='low'?192:quality==='medium'?384:768)*config.particles);pg.setDrawRange(0,Math.min(768,count));particles.visible=detail>.015&&!reduced;geo.setDrawRange(0,(detail<.015?2:2+2*Math.floor(config.complexity*2))*128*6);
 },dispose(){shellGeometry.dispose();shellMaterial.dispose();texture.dispose();geo.dispose();pg.dispose();(ribbon.material as T.Material).dispose();(particles.material as T.Material).dispose();group.removeFromParent();}};
}

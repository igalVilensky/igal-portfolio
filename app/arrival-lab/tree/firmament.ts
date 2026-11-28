import * as T from 'three';
import {disposeTree} from './world';
export function createFirmament(scene:T.Scene){
 const previousFog=scene.fog,root=new T.Group();root.name='Living Firmament · sea / sanctuary / storm / canopy';scene.add(root);
 const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,depthTest:false,toneMapped:false,uniforms:{time:{value:0},altitude:{value:0}},vertexShader:'varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec3 p;uniform float time;uniform float altitude;
 void main(){
  vec3 d=normalize(p);float h=d.y;float a=atan(d.z,d.x);
  // Luminous sea: overlapping broad currents, never a reflective physical water surface.
  float drift=sin(d.x*9.+d.z*5.+time*.018)*sin(d.z*12.-time*.012);
  float shelves=pow(.5+.5*sin(h*34.+drift*.8),5.)*.035*(1.-smoothstep(-.55,-.06,h));
  vec3 sea=mix(vec3(.42,.57,.67),vec3(.76,.73,.61),.5+.5*sin(d.x*3.+d.z*2.+time*.009));
  sea+=shelves;
  vec3 sanctuary=vec3(.40,.52,.60);
  vec3 canopy=mix(vec3(.13,.24,.37),vec3(.075,.13,.25),smoothstep(.12,.95,h));
  vec3 c=mix(sea,sanctuary,smoothstep(-.38,-.04,h));c=mix(c,canopy,smoothstep(.07,.8,h));
  // The sanctuary band stays quiet; distant curtains live above it, away from station mouths.
  float stormBand=smoothstep(.10,.22,h)*(1.-smoothstep(.36,.65,h));
  float curtains=pow(.5+.5*sin(a*9.+sin(h*8.+time*.009)+time*.012),12.);
  float mass=.5+.5*sin(a*3.-h*7.+time*.007);
  c+=vec3(.065,.09,.12)*curtains*stormBand*(.4+.6*mass);
  // One broad, rare discharge every 42 seconds; a smooth multi-second envelope prevents flashes.
  float cycle=mod(time,42.);float breath=smoothstep(30.,34.,cycle)*(1.-smoothstep(35.,40.,cycle));
  float branch=exp(-abs(sin(a*2.+h*9.+sin(h*23.)*.13))*150.);
  float sector=pow(max(0.,cos(a-2.3)),16.);
  c+=vec3(.15,.19,.22)*branch*sector*stormBand*breath;
  float crown=pow(max(0.,dot(d,normalize(vec3(0.,.78,-1.)))),24.);
  float tracery=pow(.5+.5*sin(a*5.+h*19.-time*.008),32.)*smoothstep(.45,.85,h)*.018;
  c+=vec3(.16,.15,.11)*crown*(1.+altitude*.24)+vec3(.5,.7,.85)*tracery;
  gl_FragColor=vec4(c,1.);
 }`});
 const dome=new T.Mesh(new T.SphereGeometry(5000,40,24),material);dome.renderOrder=-100;dome.frustumCulled=false;root.add(dome);
 const points=Array.from({length:90},(_,i)=>{const a=i*2.39996,y=.38+(i%23)/40,r=Math.sqrt(1-y*y);return new T.Vector3(Math.cos(a)*r*4200,y*4200,Math.sin(a)*r*4200);});
 const stars=new T.PointsMaterial({color:'#c7dadd',size:2.8,sizeAttenuation:true,transparent:true,opacity:.32,depthWrite:false,fog:false});
 root.add(new T.Points(new T.BufferGeometry().setFromPoints(points),stars));
 // Light enough for the complete 1,340-unit Tree to stay legible from overview.
 scene.fog=new T.FogExp2('#91a8b7',.00015);
 return {update(time:number,reduced:boolean,position?:T.Vector3){material.uniforms.time!.value=reduced?0:time;material.uniforms.altitude!.value=position?T.MathUtils.clamp((-position.z-600)/400,0,1):0;},dispose(){scene.fog=previousFog;disposeTree(root);}};
}

import * as T from 'three';
export const groups=['ceiling','feature','walls','window','canopy','stars'] as const;
export const presets=['dream','rainbow','universe','forest','waterfall','party','warm','off'] as const;
export const patterns=['chase','wave','twinkle','rainbow','waterfall','breathing','constellation','celebration'] as const;
export const palettes=['scene','candy','aurora','gold'] as const;
export type Preset=typeof presets[number];
export const storageKey='harmony.adriel.lights.v1';
export function lighting(){return {preset:'dream' as Preset,pattern:'breathing' as typeof patterns[number],power:true,palette:'scene' as typeof palettes[number],speed:1,brightness:.85,color:'#d4b3ff',mobilePaused:false,ceiling:true,feature:true,walls:true,window:true,canopy:true,stars:true};}
const scenes={dream:[5,'#d4b3ff',.76],rainbow:[3,'#ff88c9',.0],universe:[6,'#9aaeff',.58],forest:[1,'#b6ed79',.26],waterfall:[4,'#81dfff',.52],party:[7,'#ff91c8',.91],warm:[2,'#ffd394',.1],off:[5,'#ffd394',.1]} as const;
export function preset(s:ReturnType<typeof lighting>,p:Preset){s.preset=p;s.power=p!=='off';s.pattern=patterns[scenes[p][0]]!;s.color=scenes[p][1];for(const g of groups)s[g]=p!=='off';}
export function restore(raw:string|null){const s=lighting();try{const v=JSON.parse(raw||'null');if(v&&presets.includes(v.preset)){preset(s,v.preset);for(const g of [...groups,'power','mobilePaused'] as const)if(typeof v[g]==='boolean')s[g]=v[g];if(palettes.includes(v.palette))s.palette=v.palette;if(patterns.includes(v.pattern))s.pattern=v.pattern;if(/^#[\da-f]{6}$/i.test(v.color))s.color=v.color;for(const k of ['brightness','speed'] as const)if(Number.isFinite(v[k]))s[k]=T.MathUtils.clamp(v[k],k==='speed'?.15:0,k==='speed'?2:1);}}catch{}return s;}
/** Authored local-space layout. Window glass and the portrait rectangle remain open. */
export function garlandLayout(){
 const points:{p:T.Vector3;zone:number;form:number;path:number;phase:number}[]=[],lines:number[]=[];
 const v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
 function strand(zone:number,control:T.Vector3[],count:number,form=0){const c=new T.CatmullRomCurve3(control),path=points.length*.037;const wire=c.getPoints(Math.max(12,count*2));for(let i=1;i<wire.length;i++)lines.push(...wire[i-1]!.toArray(),...wire[i]!.toArray());for(let i=0;i<=count;i++)points.push({p:c.getPoint(i/count),zone,form:form===8?i%6:form,path:i/count,phase:path});}
 const arc=(zone:number,a:T.Vector3,b:T.Vector3,sag:number,n:number,f=0)=>strand(zone,[a,a.clone().lerp(b,.5).add(v(0,-sag,0)),b],n,f);
 const corners=[v(4.28,8,3.28),v(17.7,8,3.28),v(17.7,8,13.7),v(4.28,8,13.7)];
 for(let layer=0;layer<3;layer++)for(let i=0;i<4;i++)arc(0,corners[i]!.clone().add(v(0,-layer*.16,0)),corners[(i+1)%4]!.clone().add(v(0,-layer*.16,0)),.12+layer*.12,64,layer===1?1:0);
 for(let j=0;j<9;j++){const z=3.7+j*1.2;arc(0,v(4.45,7.9,z),v(17.5,7.9,z),.45+(j%3)*.15,48,j%2);}
 for(let j=0;j<7;j++)arc(0,v(5+j*1.9,7.95,3.5),v(17-j*1.8,7.95,13.5),.75,42,8);
 // West partition: dense asymmetric droplet curtain, visible on entering.
 for(let j=0;j<35;j++){const z=3.65+j*.285,end=4.65+.75*(.5+.5*Math.sin(j*.71));strand(1,[v(4.27,7.85,z),v(4.34,6.7,z+.035),v(4.27,end,z)],18,j%4===0?5:4);}
 // North wall scallops remain above the wardrobe; south wall frames the portrait.
 for(let j=0;j<4;j++)for(let layer=0;layer<3;layer++)arc(2,v(7.9+j*2.35,7.8-layer*.18,3.28),v(10.2+j*2.35,7.8-layer*.18,3.28),.3,14,layer===1?2:1);
 for(const [a,b] of [[4.4,6.5],[9.5,17.5]])for(let layer=0;layer<2;layer++)arc(2,v(a!,7.8-layer*.3,13.68),v(b!,7.8-layer*.3,13.68),.4,35,8);
 // Portrait frame: outside its 2.4-wide panel, never across the photograph.
 strand(2,[v(6.65,5.25,13.5),v(6.65,7.25,13.5),v(9.35,7.25,13.5),v(9.35,5.25,13.5)],38,0);
 // East and south glazing: sill/head and mullion outlines only.
 for(const y of [5.08,7.72]){strand(3,[v(17.72,y,3.4),v(17.72,y,13.6)],60,1);strand(3,[v(10.1,y,13.72),v(17.6,y,13.72)],44,0);}
 for(const z of [5.6,8.4,11.2,13.6])strand(3,[v(17.72,5.1,z),v(17.72,7.7,z)],15,4);
 for(const c of corners)strand(3,[c.clone(),v(c.x,6.4,c.z),v(c.x,4.6,c.z)],22,8);
 strand(3,[v(5.25,4.35,3.28),v(5.25,7.17,3.28),v(7.75,7.17,3.28),v(7.75,4.35,3.28)],48,0);
 // Headboard, canopy and shelf edges, clear of walkable floor and table toys.
 for(let j=0;j<4;j++)arc(4,v(14.1,7.8,9.15+j*.75),v(16.9,7.8,9.15+j*.75),.6,20,j%2?3:2);
 strand(4,[v(14.85,4.95,9.13),v(14.85,5.5,9.13),v(16.15,5.5,9.13),v(16.15,4.95,9.13)],24,0);
 for(const y of [4.6,5.25,5.9])strand(4,[v(10.8,y,13.05),v(13.2,y,13.05)],18,0);
 // Connected celestial necklace lives above head clearance on the west and south.
 const constellation=[v(5.4,7.3,13.4),v(6.2,7.65,13.4),v(7.1,7.4,13.4),v(8,7.7,13.4),v(9,7.45,13.4),v(10,7.7,13.4),v(11,7.25,13.4)];strand(5,constellation,24,2);
 for(let j=0;j<12;j++)strand(5,[v(5.2+j,7.9,6+(j%3)*2.5),v(5.2+j,7.05,6+(j%3)*2.5)],2,j%2?3:5);
 return {points,lines};
}
const vertex=`attribute vec4 bulb; varying vec4 data; varying vec2 q; void main(){data=bulb;q=uv;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);if(bulb.w>.5){p=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);p.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));}gl_Position=projectionMatrix*p;}`;
const fragment=`uniform float time,mode,previousMode,modeBlend,power,brightness,rainbow;uniform vec3 tint;varying vec4 data;varying vec2 q;
float animate(float m){float u=data.x,z=data.y,seed=data.z;float t=time;if(m>6.5)return .3+.7*(.5+.5*sin(u*15.-t*1.3+z))*(.7+.3*sin(u*5.+t*.45+seed));float pulse=.7+.3*sin(t*.65);if(m<.5)pulse=.25+.75*pow(.5+.5*cos(u*25.-t*2.8+seed),6.);else if(m<1.5)pulse=.4+.6*(.5+.5*sin(u*8.+z*.8-t*1.4));else if(m<2.5)pulse=.58+.42*pow(.5+.5*sin(t*(.6+fract(seed)) + seed*13.),3.);else if(m<3.5)pulse=.8;else if(m<4.5)pulse=.2+.8*pow(.5+.5*cos(u*19.-t*2.3+seed),5.);else if(m>5.5)pulse=.25+.75*smoothstep(-.6,.8,sin(u*12.-t+seed*.08));
return pulse;}
void main(){float u=data.x,z=data.y,seed=data.z;float t=time;float pulse=mix(animate(previousMode),animate(mode),modeBlend);vec3 spectrum=.55+.45*cos(6.28318*(vec3(0.,.33,.67)+u*.6+z*.09+seed*.03-t*.045));vec3 c=mix(tint,spectrum,rainbow);float halo=data.w;float alpha=halo>.5?exp(-dot(q-.5,q-.5)*22.)*.24:1.;gl_FragColor=vec4(c*(halo>.5?1.:1.4+.25*sin(q.y*3.14))*brightness*pulse,power*alpha);
#include <colorspace_fragment>
}`;
export function createGarland(root:T.Group,state:ReturnType<typeof lighting>,own:<V extends {dispose:()=>void}>(v:V)=>V){
 const installation=new T.Group();installation.name='adriel · layered celestial installation';root.add(installation);
 const layout=garlandLayout(),wireGeo=own(new T.BufferGeometry());wireGeo.setAttribute('position',new T.Float32BufferAttribute(layout.lines,3));installation.add(new T.LineSegments(wireGeo,own(new T.LineBasicMaterial({color:'#806b89',transparent:true,opacity:.48}))));
 function shape(star:boolean){const s=new T.Shape();if(star){for(let i=0;i<10;i++){const a=i*Math.PI/5,r=i%2?.43:1;i?s.lineTo(Math.sin(a)*r,Math.cos(a)*r):s.moveTo(0,1);}s.closePath();}else{s.absarc(0,0,1,Math.PI*.3,Math.PI*1.7,false);s.quadraticCurveTo(-.35,0,Math.cos(Math.PI*.3),Math.sin(Math.PI*.3));}return own(new T.ExtrudeGeometry(s,{depth:.18,bevelEnabled:false}));}
 const geometries=[own(new T.SphereGeometry(1,8,6)),own(new T.SphereGeometry(1,12,8)),shape(true),shape(false),own(new T.SphereGeometry(1,8,8)),own(new T.OctahedronGeometry(1))];
 const materials:T.ShaderMaterial[]=[],transform=new T.Object3D();
 for(let zone=0;zone<6;zone++)for(let form=0;form<6;form++){
  const entries=layout.points.filter(p=>p.zone===zone&&p.form===form);if(!entries.length)continue;
  for(const halo of [false,true]){const geo=own((halo?new T.PlaneGeometry(1,1):geometries[form]!.clone()));geo.setAttribute('bulb',new T.InstancedBufferAttribute(new Float32Array(entries.flatMap(p=>[p.path,zone,p.phase,halo?1:0])),4));
   const material=own(new T.ShaderMaterial({uniforms:{time:{value:0},mode:{value:5},previousMode:{value:5},modeBlend:{value:1},power:{value:1},brightness:{value:.85},rainbow:{value:.35},tint:{value:new T.Color(state.color)}},vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false}));material.userData.zone=zone;materials.push(material);
   const mesh=own(new T.InstancedMesh(geo,material,entries.length));mesh.name=`adriel · ${groups[zone]} ${halo?'glow':form===0?'beads':`ornament ${form}`}`;mesh.userData.noCollision=true;
   entries.forEach((p,i)=>{transform.position.copy(p.p);const size=form===0?.032:form===1?.065:form===4?.055:.14;transform.scale.set(halo?.48:size,halo?.48:size*(form===4?1.9:1),halo?1:size);transform.rotation.set(0,zone===1?Math.PI/2:0,form===5?.25:0);transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);});installation.add(mesh);
  }
 }
 for(let j=0;j<5;j++){
  const path=new T.CatmullRomCurve3([new T.Vector3(4.4,7.85,4+j*2),new T.Vector3(11,7.15,5+j*1.8),new T.Vector3(17.5,7.85,4+j*2)]);
  const geo=own(new T.TubeGeometry(path,72,.018,4,false));const count=geo.getAttribute('position').count;
  geo.setAttribute('bulb',new T.Float32BufferAttribute(Array.from({length:count},(_,n)=>[geo.getAttribute('uv').getX(n),0,j*.8,0]).flat(),4));
  const material=own(materials[0]!.clone());material.userData.zone=0;materials.push(material);
  const ribbon=own(new T.InstancedMesh(geo,material,1));ribbon.setMatrixAt(0,new T.Matrix4());ribbon.name='adriel · flowing colored ribbon';ribbon.userData.noCollision=true;installation.add(ribbon);
 }
 // A large, recognizable director pedestal beside the entry, outside its walking path.
 const pedestal=new T.Mesh(own(new T.BoxGeometry(.8,.8,.45)),own(new T.MeshStandardMaterial({color:'#493957',roughness:.5})));pedestal.position.set(8.6,4.6,3.75);installation.add(pedestal);
 const panel=new T.Mesh(own(new T.BoxGeometry(.9,.07,.55)),own(new T.MeshStandardMaterial({color:'#e7b8e9',emissive:'#a984d0',emissiveIntensity:.3})));panel.position.set(8.6,5.04,3.75);installation.add(panel);
 const fills=[new T.PointLight('#ffd394',12,12,2),new T.PointLight('#b9adff',10,10,2)];fills[0]!.position.set(7,7,8);fills[1]!.position.set(15,7,10);installation.add(...fills);
 // Broad, transparent cove ribbons provide architectural color without covering glass.
 const coveMat=own(new T.MeshBasicMaterial({color:state.color,transparent:true,opacity:.28,blending:T.AdditiveBlending,depthWrite:false}));for(const z of [3.3,13.65]){const o=new T.Mesh(own(new T.BoxGeometry(13,.035,.08)),coveMat);o.position.set(11,8.04,z);installation.add(o);}
 let time=0,showTime=-1,blend=1,lastMode=5,previousMode=5,modeBlend=1;const tint=new T.Color(state.color);
 return {startShow(){showTime=0;},stopShow(){showTime=-1;},get show(){return showTime>=0;},update(dt:number,active:boolean,reduced:boolean){fills.forEach(l=>l.visible=active);if(!active)return;const delta=T.MathUtils.clamp(dt,0,.1);if(!reduced){time+=delta*state.speed;if(showTime>=0)showTime+=delta;}else if(showTime>=0)showTime+=delta;
  if(showTime>=40||!state.power||state.preset==='off')showTime=-1;
  const show=showTime>=0&&state.power,phase=show?showTime:0;
  const ambientTint=state.palette==='scene'?state.color:state.palette==='candy'?'#ff8dd8':state.palette==='aurora'?'#72e9be':'#ffd394';
  const targetTint=new T.Color(show?(phase<8?'#d4b3ff':phase<18?'#98dcff':phase<28?'#65bfff':phase<35?'#ffadce':ambientTint):ambientTint);tint.lerp(targetTint,1-Math.exp(-delta*2));blend=T.MathUtils.damp(blend,state.power&&state.preset!=='off'?1:0,5,delta);
  const mode=show?(phase<8?5:phase<18?1:phase<28?4:phase<35?7:patterns.indexOf(state.pattern)):patterns.indexOf(state.pattern);
  if(mode!==lastMode){previousMode=lastMode;lastMode=mode;modeBlend=0;}modeBlend=Math.min(1,modeBlend+delta/1.5);
  for(const m of materials){const z=m.userData.zone as number,target=state.power&&state.preset!=='off'&&state[groups[z]!]?(show&&phase<8?T.MathUtils.smoothstep(phase,z*.9,z*.9+2):1):0;const u=m.uniforms;u.power!.value=T.MathUtils.damp(u.power!.value,target,6,delta);if(target===0&&u.power!.value<.001)u.power!.value=0;u.time!.value=reduced||z===5&&state.mobilePaused?0:time;u.mode!.value=reduced?5:mode;u.previousMode!.value=reduced?5:previousMode;u.modeBlend!.value=modeBlend;u.tint!.value.copy(tint);if(state.preset==='dream'&&!show&&(z===0||z===4))u.tint!.value.lerp(new T.Color('#ffd394'),.75);if(state.preset==='forest'&&!show&&z%2)u.tint!.value.lerp(new T.Color('#ffbe65'),.65);u.brightness!.value=state.brightness;u.rainbow!.value=T.MathUtils.damp(u.rainbow!.value,show&&phase<35?.85:mode===3||state.palette==='candy'||state.preset==='rainbow'||state.preset==='party'?1:state.palette==='gold'?.04:state.preset==='universe'?.5:.24,4,delta);}
  (panel.material as T.MeshStandardMaterial).emissiveIntensity=blend>.001?blend*.3:0;
  const any=groups.some(g=>state[g]);fills.forEach((l,i)=>{l.color.copy(tint);l.intensity=any&&blend>.001?blend*state.brightness*(i?10:14)*(reduced?1:.85+.15*Math.sin(time*.65)):0;});coveMat.color.copy(tint);coveMat.opacity=state.ceiling&&blend>.001?blend*state.brightness*.3:0;
 }};
}

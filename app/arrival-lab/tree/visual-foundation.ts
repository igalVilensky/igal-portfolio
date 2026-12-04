import * as T from 'three';

export const qualityPresets = {
 low: { pixelRatio: 1, shadowSize: 512, anisotropy: 2 },
 medium: { pixelRatio: 1.25, shadowSize: 1024, anisotropy: 4 },
 high: { pixelRatio: 1.7, shadowSize: 1024, anisotropy: 4 },
} as const;
export type VisualConfig = { exposure:number; sun:number; ambient:number; interior:number; shadows:boolean; quality:keyof typeof qualityPresets };
export const defaultVisualConfig:VisualConfig = { exposure:1.2, sun:2.5, ambient:.6, interior:1, shadows:true, quality:'high' };
export function validateVisualConfig(value:unknown):VisualConfig {
 if(!value || typeof value!=='object')throw new Error('Expected visual configuration');
 const v=value as Record<string,unknown>, result={...defaultVisualConfig};
 for(const [key,min,max] of [['exposure',.3,2],['sun',0,6],['ambient',0,3],['interior',0,3]] as const){
  if(v[key]!==undefined){if(typeof v[key]!=='number'||!Number.isFinite(v[key])||v[key]<min||v[key]>max)throw new Error(`Invalid ${key}`);result[key]=v[key];}
 }
 if(v.shadows!==undefined){if(typeof v.shadows!=='boolean')throw new Error('Invalid shadows');result.shadows=v.shadows;}
 if(v.quality!==undefined){if(!Object.hasOwn(qualityPresets,String(v.quality)))throw new Error('Invalid quality');result.quality=v.quality as VisualConfig['quality'];}
 return result;
}
export function standardMaterial(color:T.ColorRepresentation,roughness=.75,metalness=0,extra:T.MeshStandardMaterialParameters={}) {
 return new T.MeshStandardMaterial({color,roughness,metalness,...extra});
}
/** Caller owns the texture. Color maps are sRGB; scalar maps stay untagged. */
export function surfaceTexture(kind:'wood'|'weave'|'plaster',base:string,repeatX=1,repeatY=1){
 const size=256,data=new Uint8Array(size*size*4),c=new T.Color(base),color=new T.Color();
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const row=Math.floor(y/32),joint=(x+(row%2)*113)%128,noise=((x*73+y*151+x*y*3)%101)/101-.5;
  const grain=Math.sin(x*.11+Math.sin(y*.4)*2)*.018+noise*.025;
  const v=kind==='wood'?(y%32<2||joint<1?-.22:((row*17)%9-4)*.014+grain):kind==='weave'?((x%3===0||y%3===0)?-.055:.025)+noise*.035:noise*.035;
  const i=(y*size+x)*4;color.copy(c).offsetHSL(0,0,v).convertLinearToSRGB();
  data[i]=Math.round(color.r*255);data[i+1]=Math.round(color.g*255);data[i+2]=Math.round(color.b*255);data[i+3]=255;
 }
 const t=new T.DataTexture(data,size,size);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeatX,repeatY);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}

/** One pipeline for all viewpoints. Position affects shadow coverage only. */
export function createVisualFoundation(renderer:T.WebGLRenderer,scene:T.Scene,coarse=false){
 let config:VisualConfig={...defaultVisualConfig,quality:coarse?'low' as const:'high' as const};
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.localClippingEnabled=true;renderer.shadowMap.type=T.PCFShadowMap;
 const ambient=new T.HemisphereLight('#e7f5ff','#77715d',config.ambient);
 const sun=new T.DirectionalLight('#fff1d6',config.sun);sun.position.set(-250,600,150);
 sun.castShadow=true;sun.shadow.normalBias=.035;sun.shadow.bias=-.0003;
 Object.assign(sun.shadow.camera,{left:-65,right:65,top:65,bottom:-65,near:1,far:1000});
 scene.add(ambient,sun,sun.target);
 const direction=new T.Vector3(-250,600,150),center=new T.Vector3();
 function update(position:T.Vector3){
  // Snap the shadow projection to texels; sunlight direction never changes.
  const step=130/qualityPresets[config.quality].shadowSize;
  center.copy(position);center.x=Math.round(center.x/step)*step;center.z=Math.round(center.z/step)*step;center.y=0;
  sun.target.position.copy(center);sun.position.copy(center).add(direction);
 }
 const lights=new Map<T.Light,number>(),textures=new Set<T.Texture>();
 function register(root:T.Object3D){root.traverse(o=>{
  if(o instanceof T.Light&&o!==ambient&&o!==sun&&!lights.has(o))lights.set(o,o.intensity);
  if(o instanceof T.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(m instanceof T.MeshStandardMaterial&&m.map)textures.add(m.map);
  }
 });apply(config);}
 function apply(value:unknown){config=validateVisualConfig(value);const q=qualityPresets[config.quality];
  renderer.toneMappingExposure=config.exposure;renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,q.pixelRatio));
  renderer.shadowMap.enabled=config.shadows;renderer.shadowMap.needsUpdate=true;
  if(sun.shadow.mapSize.x!==q.shadowSize){sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(q.shadowSize,q.shadowSize);}
  ambient.intensity=config.ambient;sun.intensity=config.sun;
  for(const [light,base] of lights){light.intensity=base*config.interior;
   const shadow=(light as T.SpotLight).shadow;if(shadow&&shadow.mapSize.x!==q.shadowSize){shadow.map?.dispose();shadow.map=null;shadow.mapSize.set(q.shadowSize,q.shadowSize);}
  }
  for(const texture of textures){texture.anisotropy=Math.min(q.anisotropy,renderer.capabilities.getMaxAnisotropy());texture.needsUpdate=true;}
 }
 apply(config);
 return {register,apply,update,get config(){return {...config};},exportJSON:()=>JSON.stringify({version:1,...config},null,2),dispose(){scene.remove(ambient,sun,sun.target);sun.shadow.dispose();lights.clear();textures.clear();}};
}

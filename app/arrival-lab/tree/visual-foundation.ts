import * as T from 'three';

export const qualityPresets = {
 low: { pixelRatio: 1, anisotropy: 2 },
 medium: { pixelRatio: 1.25, anisotropy: 4 },
 high: { pixelRatio: 1.7, anisotropy: 4 },
} as const;
export type VisualConfig = { exposure:number; sun:number; ambient:number; interior:number; quality:keyof typeof qualityPresets };
export const defaultVisualConfig:VisualConfig = { exposure:1.2, sun:2.5, ambient:.6, interior:1, quality:'high' };
export function validateVisualConfig(value:unknown):VisualConfig {
 if(!value || typeof value!=='object')throw new Error('Expected visual configuration');
 const v=value as Record<string,unknown>, result={...defaultVisualConfig};
 for(const [key,min,max] of [['exposure',.3,2],['sun',0,6],['ambient',0,3],['interior',0,3]] as const){
  if(v[key]!==undefined){if(typeof v[key]!=='number'||!Number.isFinite(v[key])||v[key]<min||v[key]>max)throw new Error(`Invalid ${key}`);result[key]=v[key];}
 }
 // Older exported presets may contain shadows:false; dynamic shadows cannot be enabled.
 if(v.shadows!==undefined&&v.shadows!==false)throw new Error('Dynamic shadows are not supported');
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

/** Fixed authored lighting, independent of player position. No shadow render passes. */
export function createVisualFoundation(renderer:T.WebGLRenderer,scene:T.Scene,coarse=false){
 let config:VisualConfig={...defaultVisualConfig,quality:coarse?'low' as const:'high' as const};
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.localClippingEnabled=true;
 renderer.shadowMap.enabled=false;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;
 const ambient=new T.HemisphereLight('#e7f5ff','#77715d',config.ambient);
 const sun=new T.DirectionalLight('#fff1d6',config.sun);sun.position.set(-250,600,150);
 scene.add(ambient,sun,sun.target);
 const lights=new Map<T.Light,number>(),textures=new Set<T.Texture>();
 function register(root:T.Object3D){root.traverse(o=>{
  if(o instanceof T.Light&&o!==ambient&&o!==sun&&!lights.has(o))lights.set(o,o.intensity);
  if(o instanceof T.Mesh)for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(m instanceof T.MeshStandardMaterial&&m.map)textures.add(m.map);
  }
 });apply(config);}
 function apply(value:unknown){config=validateVisualConfig(value);const q=qualityPresets[config.quality];
  renderer.toneMappingExposure=config.exposure;renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio||1,q.pixelRatio));
  ambient.intensity=config.ambient;sun.intensity=config.sun;
  for(const [light,base] of lights)light.intensity=base*config.interior;
  for(const texture of textures){texture.anisotropy=Math.min(q.anisotropy,renderer.capabilities.getMaxAnisotropy());texture.needsUpdate=true;}
 }
 apply(config);
 return {register,apply,get config(){return {...config};},exportJSON:()=>JSON.stringify({version:1,...config},null,2),dispose(){scene.remove(ambient,sun,sun.target);lights.clear();textures.clear();}};
}

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import * as T from 'three';
const api={};new Function('require','exports',ts.transpileModule(readFileSync(new URL('./visual-foundation.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(()=>T,api);
test('configuration rejects invalid values, unknown qualities and nonfinite numbers',()=>{
 for(const v of [{exposure:NaN},{sun:Infinity},{ambient:-1},{interior:4},{shadows:1},{quality:'__proto__'}])assert.throws(()=>api.validateVisualConfig(v));
 assert.equal(api.validateVisualConfig({exposure:1.15}).exposure,1.15);
});
test('quality changes retain light ratios and own no room-dependent renderer state',()=>{
 const renderer={shadowMap:{},capabilities:{getMaxAnisotropy:()=>2},setPixelRatio(v){this.ratio=v;}},scene=new T.Scene();
 const foundation=api.createVisualFoundation(renderer,scene,true),lamp=new T.PointLight('white',12);scene.add(lamp);foundation.register(lamp);
 assert.equal(renderer.ratio,1);assert.deepEqual(renderer.shadowMap,{enabled:false,autoUpdate:false,needsUpdate:false});
 foundation.apply({...foundation.config,interior:2});assert.equal(lamp.intensity,24);foundation.apply(foundation.config);assert.equal(lamp.intensity,24);
 const before={exposure:renderer.toneMappingExposure,tone:renderer.toneMapping,color:renderer.outputColorSpace};
 const sun=scene.children.find(o=>o.isDirectionalLight),pose=sun.position.clone(),target=sun.target.position.clone();
 assert.equal(foundation.update,undefined,'there is no camera-following shadow projection');
 foundation.apply({...foundation.config,quality:'high'});
 assert.ok(sun.position.equals(pose)&&sun.target.position.equals(target));
 assert.equal(sun.castShadow,false);assert.equal(sun.shadow.map,null);
 assert.throws(()=>foundation.apply({...foundation.config,shadows:true}),/Dynamic shadows/);
 assert.equal(Object.hasOwn(foundation.config,'shadows'),false);
 assert.deepEqual({exposure:renderer.toneMappingExposure,tone:renderer.toneMapping,color:renderer.outputColorSpace},before);
 assert.equal(JSON.parse(foundation.exportJSON()).version,1);foundation.dispose();assert.deepEqual(scene.children,[lamp]);
});
test('procedural surfaces are deterministic sRGB textures with explicit ownership',()=>{
 const a=api.surfaceTexture('wood','#bd9872',2,3),b=api.surfaceTexture('wood','#bd9872',2,3);
 assert.deepEqual(a.image.data,b.image.data);assert.equal(a.colorSpace,T.SRGBColorSpace);assert.deepEqual(a.repeat.toArray(),[2,3]);a.dispose();b.dispose();
});

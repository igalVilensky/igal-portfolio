import * as T from 'three';
/** Scene-owned portal ornament. The caller retains renderer, controls and transition ownership. */
export const worldPortalCopy={
 en:{enter:'Enter Arrival Lab',back:'Return to Inner World',held:'Place held objects safely before entering the portal.'},
 de:{enter:'Arrival Lab betreten',back:'Zurück zur Inneren Welt',held:'Lege getragene Gegenstände sicher ab, bevor du das Portal betrittst.'},
 ru:{enter:'Войти в Arrival Lab',back:'Вернуться во Внутренний мир',held:'Перед входом в портал безопасно положите предметы из рук.'},
};
export function createWorldPortal(parent:T.Object3D,radius:number,threshold:T.Vector3){
 const group=new T.Group();group.name='Two-way world portal · activation';parent.add(group);
 const material=new T.MeshBasicMaterial({color:'#d8ebdf',transparent:true,opacity:.08,depthWrite:false,side:T.DoubleSide,toneMapped:false});
 const geometry=new T.TorusGeometry(radius,.045,6,96),ring=new T.Mesh(geometry,material);group.add(ring);
 const veilGeometry=new T.CircleGeometry(radius,64),veilMaterial=material.clone();veilMaterial.opacity=.012;group.add(new T.Mesh(veilGeometry,veilMaterial));
 const point=new T.Vector3();let strength=0;
 return {group,get threshold(){return parent.localToWorld(point.copy(threshold)).clone();},near(p:T.Vector3){return p.distanceTo(parent.localToWorld(point.copy(threshold)))<3;},update(dt:number,p:T.Vector3,reduced:boolean){const distance=p.distanceTo(parent.localToWorld(point.copy(threshold)));const target=distance<8?1:0;const previous=strength;strength=Math.abs(strength-target)<.002||reduced?target:T.MathUtils.damp(strength,target,3,Math.max(0,Math.min(dt,.1)));material.opacity=.06+strength*.24;veilMaterial.opacity=.008+strength*.025;ring.scale.setScalar(reduced?1:1+Math.sin(strength*Math.PI)*.003);return strength!==previous;},dispose(){group.removeFromParent();geometry.dispose();veilGeometry.dispose();material.dispose();veilMaterial.dispose();}};
}

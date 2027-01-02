import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const PI=Math.PI,V=T.Vector3;
// Independent caches for each live scene and for the offline light bake.
export function createWorkshop(scene){
const materials=new Map(),geos=new Map();
function mat(c){
 if(typeof c!=='string')return c;
 if(!materials.has(c)) materials.set(c,new T.MeshStandardMaterial({color:c,roughness:.82}));
 return materials.get(c)
}
const geo=(k,fn)=>{if(!geos.has(k))geos.set(k,fn());return geos.get(k)};
function group(g,x=0,y=0,z=0,scale=1,rot=0){let a=new T.Group();a.position.set(x,y,z);a.scale.setScalar(scale);a.rotation.y=rot;g.add(a);return a}
function put(g,shape,c,x,y,z,w=1,h=1,d=1){
 const o=new T.Mesh(shape,mat(c));o.position.set(x,y,z);o.scale.set(w,h,d);
 o.castShadow=o.receiveShadow=true;g.add(o);return o
}
function box(g,x,y,z,w,h,d,c,r=0){
 if(!r)return put(g,geo('box',()=>new T.BoxGeometry()),c,x,y,z,w,h,d);
 return put(g,geo([w,h,d,r].join(':'),()=>new RoundedBoxGeometry(w,h,d,1,r)),c,x,y,z)
}
function ball(g,x,y,z,r,h,d,c,s=1){
 return put(g,geo('ball'+s,()=>s===0?new T.IcosahedronGeometry(1,0):new T.DodecahedronGeometry(1,s)),c,x,y,z,r,h,d)
}
function cyl(g,x,y,z,r,h,c,top=r,n=12){return put(g,geo('c'+[top/r,n],()=>new T.CylinderGeometry(top/r,1,1,n)),c,x,y,z,r,h,r)}
function bar(g,a,b,r,c,n=8){
 let from=new V(...a),to=new V(...b),v=to.clone().sub(from);
 let ob=cyl(g,...from.lerp(to,.5).toArray(),r,v.length(),c,r,n);ob.quaternion.setFromUnitVectors(new V(0,1,0),v.normalize());return ob
}
function torus(g,x,y,z,r,t,c,flat=false){
 let o=put(g,geo('tor'+r+','+t,()=>new T.TorusGeometry(r,t,7,24)),c,x,y,z);if(flat)o.rotation.x=PI/2;return o
}
// Bake the surface colours and transforms of each rigid part together. Pivots
// stay independent, so each wheel can spin without submitting all its spokes.
const coat=new T.MeshStandardMaterial({roughness:.47,vertexColors:true});
function pack(g){
 g.updateWorldMatrix(true,true);
 const inv=g.matrixWorld.clone().invert(), parts=[];
 let size=0,count=0;
 g.traverse(o=>{
   if(!o.isMesh||!o.material.isMeshStandardMaterial||o.material.map||o.material.vertexColors)return;
   parts.push(o);
   const shape=o.geometry;
   size+=shape.attributes.position.count;
   count+=shape.index?.count??shape.attributes.position.count;
 });
 if(!parts.length)return;
 const joined=new T.BufferGeometry();
 const pos=new Float32Array(size*3), normals=new Float32Array(size*3), rgb=new Float32Array(size*3);
 const idx=new (size>65535?Uint32Array:Uint16Array)(count);
 let off=0,start=0;
 for(const o of parts){
   const {geometry:shape,material}=o;
   const {position,normal}=shape.attributes;
   const transform=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);
   const nm=new T.Matrix3().getNormalMatrix(transform);
   const v=new V();
   for(let i=0;i<position.count;i++){
     const j=(off+i)*3;
     v.fromBufferAttribute(position,i).applyMatrix4(transform).toArray(pos,j);
     v.fromBufferAttribute(normal,i).applyNormalMatrix(nm).toArray(normals,j);
     material.color.toArray(rgb,j)
   }
   const n=shape.index?.count??position.count;
   for(let i=0;i<n;i++)idx[start++]=off+(shape.index?shape.index.getX(i):i);
   off+=position.count;
   o.removeFromParent()
 }
 joined.setAttribute('position',new T.BufferAttribute(pos,3));
 joined.setAttribute('normal',new T.BufferAttribute(normals,3));
 joined.setAttribute('color',new T.BufferAttribute(rgb,3));
 joined.setIndex(new T.BufferAttribute(idx,1));
 return put(g,joined,coat,0,0,0)
}
return {T:{Color:T.Color,MeshStandardMaterial:T.MeshStandardMaterial,
  CircleGeometry:T.CircleGeometry,Shape:T.Shape,ExtrudeGeometry:T.ExtrudeGeometry,TorusGeometry:T.TorusGeometry,
  BufferGeometry:T.BufferGeometry,Float32BufferAttribute:T.Float32BufferAttribute,
  CatmullRomCurve3:T.CatmullRomCurve3,TubeGeometry:T.TubeGeometry,SphereGeometry:T.SphereGeometry,
  Group:T.Group,Vector3:T.Vector3,MeshBasicMaterial:T.MeshBasicMaterial,MathUtils:T.MathUtils},
  scene,group,put,ball,box,cyl,bar,torus,geo,mat,pack};
}

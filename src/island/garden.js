import * as T from 'three';

// Round basalt, washed smoother on the top and wider on the beach.
export function pebble(){
 const stone=new T.SphereGeometry(1,16,10);
 const p=stone.attributes.position;
 for(let j=0;j<p.count;j++){
   let x=p.getX(j),y=p.getY(j),z=p.getZ(j);
   const wobble=1+.074*Math.sin(4*x-2*y+z)+.052*Math.cos(5*z+x);
   x*=wobble*(1-y*.153);
   z*=wobble;
   p.setXYZ(j,x,Math.tanh(1.4*y)+x*.103,z);
 }
 const direction=stone.attributes.normal.clone(),n=new T.Vector3(),radial=new T.Vector3();
 stone.computeVertexNormals();
 const normals=stone.attributes.normal;
 for(let i=0;i<p.count;i++){
   radial.fromBufferAttribute(direction,i);
   n.fromBufferAttribute(normals,i).lerp(radial,.20).normalize();
   if(Math.abs(radial.y)>.999)n.copy(radial);
   normals.setXYZ(i,n.x,n.y,n.z)
 }
 // Weld the normals across the texture seam on each latitude.
 for(let j=0;j<=10;j++){
   n.fromBufferAttribute(normals,j*17).add(radial.fromBufferAttribute(normals,j*17+16)).normalize();
   for(const i of [j*17,j*17+16])normals.setXYZ(i,n.x,n.y,n.z)
 }
 return stone
}

// A soft, warm upper crown and cool green reflected from the ground.
// All plants/pebbles still share one instanced buffer per geometry.
export function outdoorMaterial(stone,field){
 const material=new T.MeshStandardMaterial({roughness:stone?.74:.56});
 material.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <color_vertex>',`
     #include <color_vertex>
     float tip=smoothstep(-.73,.88,position.y);
     vColor.rgb*=mix(vec3(.48,.59,.69),vec3(1.21,1.08,.89),tip);
   `)
 };
 if(stone){
   const base=material.onBeforeCompile;
   material.onBeforeCompile=s=>{
     base(s);
     s.uniforms.vesicles={value:field};
     s.vertexShader='varying vec3 rockLocal;\n'+s.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       rockLocal=position;`);
     s.fragmentShader='varying vec3 rockLocal; uniform sampler2D vesicles;\n'+s.fragmentShader.replace('#include <color_fragment>',`
       #include <color_fragment>
       vec2 stoneUV=vec2(rockLocal.x+.29*rockLocal.z,rockLocal.y-.49*rockLocal.z);
       vec4 grain=texture2D(vesicles,stoneUV*.246);
       vec4 cloud=texture2D(vesicles,stoneUV*.099+.25);
       float pore=smoothstep(.6,.87,grain.r+.143*(grain.g-.5));
       diffuseColor.rgb*=.66+.61*cloud.b+.39*(grain.a-.5)-.34*pore;
       diffuseColor.rgb+=vec3(.033,.032,.025)*smoothstep(.62,.91,grain.g);
     `);
   }
 }
 return material
}

export function wildflowers({put,geo},fixed,stops){
 let seed=137;
 const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const petal=geo('petal',()=>new T.SphereGeometry(1,7,4));
 // Little islands of daisies and buttercups at the shop corners.
 for(const [x,z] of stops)for(const side of [-1,1]){
   for(let i=0;i<9;i++){
     const dx=x+side*(1.96+next()*.715),dz=z+1.52+next()*.427;
     const direction=side*(.68+next()*.46);
     const h=.085+next()*.135;
     put(fixed,petal,i%2?'#579a29':'#87b930',dx,.868,dz,.088,h,.086).rotation.z=direction;
     put(fixed,petal,'#347c46',dx,.882,dz+.026,.066,h,.085).rotation.z=-direction;
     if(i%3===1)continue;
     const r=.076+next()*.072;
     const y=.917+h*.76;
     for(let j=0;j<6;j++){
        const a=1.0472*j+i*.61;
        put(fixed,petal,i%5?'#fffbee':'#ffbd16',dx+Math.cos(a)*r*.57,y+Math.sin(a)*r*.54,dz,.49*r,.281*r,.23*r).rotation.z=a
     }
     put(fixed,petal,'#ffac14',dx,y,dz+r*.18,.375*r,.375*r,.26*r)
   }
 }
}

// Soft, overlapping stitched panels instead of a pointed cone.
export function parasol({put,group,geo},fixed,x,z,color){
 const {cos,sin,PI}=Math;
 const g=group(fixed,x,1.955,z);
 const panel=geo('parasol',()=>{
   const v=[],indices=[];
   const curve=[[.001,.358],[.18,.341],[.315,.302],[.458,.245],[.587,.141],[.659,.046],[.66,.012],[.64,-.008],[.579,.029],[.412,.166],[.21,.263],[.001,.282]];
   for(const [r,h] of curve)for(let i=0;i<=5;i++){
     const a=PI*i/25,t=Math.sin(a*5);
     const n=v.length/3;
     v.push(r*cos(a),h+.043*t*r,r*sin(a));
     if(n>5&&i>0)indices.push(n-7,n-6,n-1,n-1,n-6,n)
   }
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
   geo.setIndex(indices);geo.computeVertexNormals();
   return geo
 });
 for(let i=0;i<10;i++)put(g,panel,i%2?color:'#fff7dd',0,0,0).rotation.y=i*Math.PI/5;
 put(g,geo('finial',()=>new T.SphereGeometry(.063,9,6)),'#ffba44',0,.368,0)
}

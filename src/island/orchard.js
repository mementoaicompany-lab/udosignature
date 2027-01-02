import * as T from 'three';

const {sin,cos,PI}=Math;

// Smooth ceramic leaves. The broad base and small crease catch light on
// opposite sides of the midrib, including at the close-up camera stops.
function leafBlade(){
 const shape=new T.SphereGeometry(1,6,4),p=shape.attributes.position;
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   p.setXYZ(i,x*(1-.23*y),y,z+.54*(1-Math.abs(x))+.73*y*y)
 }
 shape.computeVertexNormals();
 return shape
}

// A subtly uneven outline with rounded rather than faceted highlights.
function cloud(n,m){
 const shape=new T.SphereGeometry(1,n,m),p=shape.attributes.position;
 const v=new T.Vector3(),origin=new T.Vector3();
 for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
   const r=1+.035*cos(5*x+2*y)*sin(4*z-y)+.025*cos(6*y+x+z);
   p.setXYZ(i,x*r*(1-.064*y)+.045*y,y*r,z*r)
 }
 // Preserve the seam and pole normals of the original continuous sphere.
 const old=shape.attributes.normal.clone();
 shape.computeVertexNormals();
 for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(shape.attributes.normal,i).multiplyScalar(.58);
   v.addScaledVector(origin.fromBufferAttribute(old,i),.42).normalize();
   if(i%(n+1)===0||i%(n+1)===n||Math.abs(old.getY(i))>.999)v.fromBufferAttribute(old,i);
   shape.attributes.normal.setXYZ(i,v.x,v.y,v.z)
 }
 return shape
}

export function createOrchard(kit,fixed,rand,road,time){
 const {put,cyl,bar,pack}=kit;
 const leaf=leafBlade(),main=cloud(16,11),puff=cloud(11,7);
 const fruit=new T.SphereGeometry(1,8,5),bud=new T.SphereGeometry(1,6,4);
 // Each prototype carries its own baked colour variation. Instancing the
 // whole plant keeps the number of submissions independent of patch size.
 const material=new T.MeshStandardMaterial({roughness:.57,vertexColors:true});
 // Animate just the upper petals. Root positions and the static shadows
 // stay put, including on resize, pauses and reduced-motion displays.
 const flowering=material.clone();
 flowering.onBeforeCompile=shader=>{
   shader.uniforms.breeze=time;
   shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     float gust=sin(breeze*2.27+instanceMatrix[3].x*.93+instanceMatrix[3].z*.47);
     transformed.x+=.186*gust*position.y*position.y;
     transformed.z+=.062*gust*position.y*position.y;
   `)
 };
 const models=[];
 function model(draw,h,coat=material){
   const g=new T.Group();draw(g);
   const shape=pack(g).geometry,{position:p,color:c}=shape.attributes;
   for(let i=0;i<p.count;i++){
     const tip=T.MathUtils.smoothstep(p.getY(i)/h,.07,.94);
     c.setXYZ(i,c.getX(i)*(.53+.9*tip),c.getY(i)*(.66+.52*tip),c.getZ(i)*(1.03-.19*tip))
   }
   const instances=[];models.push({shape,instances,coat});
   return (parent,x,y,z,angle,w,height,d,tint)=>{
     const transform=new T.Matrix4().makeRotationY(angle).scale(new T.Vector3(w,height,d)).setPosition(x,y,z);
     instances.push({parent,transform,tint})
   }
 }
 function sprig(g,x,y,z,s,angle){
   for(const side of [-1,1]){
     const a=angle+side*.82;
     put(g,leaf,side>0?'#a3d840':'#73b936',x-.074*s*sin(a),y+.068*s*cos(a),z,
       .058*s,.122*s,.021*s).rotation.z=a
   }
 }
 const trees=[false,false,true].map((citrus,variant)=>model(g=>{
   cyl(g,0,.47,0,.096,.99,'#985731',.065,8);
   for(const side of [-1,1])bar(g,[0,.44,0],[side*.30,.88,.11],.048,'#b76c36',6);
   put(g,main,citrus?'#319747':'#47ac62',0,1.36,-.045,.550,.78,.506);
   put(g,puff,citrus?'#6fbc36':'#7ac749',-.307,1.152,.197,.377,.477,.372);
   put(g,puff,citrus?'#249e54':'#379953',.313,1.012,.211,.359,.443,.357);
   if(variant===1){
     sprig(g,.217,1.935,.247,.89,-.72);
     sprig(g,-.346,1.353,.507,.73,.39)
   }else{
     sprig(g,-.179,1.801,.352,.92,.62);
     sprig(g,.394,1.319,.443,.79,-1.14)
   }
   if(citrus){
     for(const [x,y,z] of [[-.38,1.344,.522],[.227,1.618,.36],[.172,.97,.551]]){
       put(g,fruit,'#ff880d',x,y,z,.106,.099,.106);
       put(g,leaf,'#9fce34',x+.038,y+.095,z+.045,.036,.073,.018).rotation.z=-1.08
     }
   }
 },2.18));
 const shrub=model(g=>{
   put(g,puff,'#5ebc44',-.395,.22,.144,.491,.49,.476);
   put(g,puff,'#89c740',.042,.235,.106,.461,.66,.483);
   put(g,puff,'#35a963',.424,.197,.162,.48,.428,.478);
   sprig(g,.052,.67,.506,.9,-.31)
 },.91);
 function tree(g,x,y,z,s){
   const h=.56+.6*rand(),tone=rand();
   const citrus=z>-.26&&tone<.53;
   const tint=citrus?'#fff8e1':['#86c9ff','#e3ffd7','#b1ffdb','#fffeb7','#75e2ee'][Math.floor(5*tone)];
   trees[citrus?2:(tone>.5?1:0)](g,x,y,z,.36*sin(x*8+z*2),s,s*(.56+.51*h),s,tint)
 }
 function bush(g,x,y,z,s){
   // Use the same six draws as the original three lobes. Other scenery
   // shares this seed, so its houses, clouds and birds stay in place.
   const a=rand()-.5,h=(rand()+rand()+rand())/3;
   shrub(g,x,y,z,.28*a,s*(.95+.10*rand()),s*(.77+.39*h),s,rand()<.55?'#e9ffbd':'#94ecff')
 }
 // Two tiers of cross-shaped flowers and closed buds, tilted toward the
 // sea. Their raised orange centres stay visible from above and in profile.
 const stem=model(g=>{
   const blade=(x,y,z,a,c)=>{put(g,leaf,c,x,y,z,.064,.138,.036).rotation.z=a};
   blade(.072,.106,0,-.91,'#478f37');blade(-.086,.114,.01,1.01,'#73b735');
   blade(.013,.137,.045,.31,'#84bc33');blade(-.05,.218,-.03,.92,'#6eae29');
   bar(g,[0,-.036,0],[.021,.436,0],.014,'#7eac23',5);
   bar(g,[.01,.217,0],[-.109,.341,.054],.011,'#7eac23',5);
   bar(g,[.01,.227,0],[.134,.353,.036],.011,'#8db523',5);
   put(g,bud,'#ffbf05',.132,.354,.036,.038,.052,.036);
   put(g,bud,'#ffdf21',.093,.381,.018,.028,.04,.03);
   for(const [x,y,z,s,phase] of [[.021,.436,0,1,.31],[-.109,.341,.054,.72,1.11]]){
     const blossom=kit.group(g,x,y,z,s);blossom.rotation.set(-.76,0,phase);
     for(let i=0;i<4;i++){
       const a=i*PI/2;
       const petal=put(blossom,bud,i%2?'#ffd412':'#ffeb44',-.071*sin(a),.071*cos(a),.009,.055,.073,.025);
       petal.rotation.set(.30,0,a,'ZXY')
     }
     put(blossom,bud,'#ff9511',0,0,.023,.039,.039,.031)
   }
 },.52,flowering);
 function canola(){
   // Leave the foot of the pier clear. At either end the flower beds
   // follow the verge where the ellipse lies safely inside the cliff.
   for(let i=0;i<105;i++){
     const t=rand(),v=rand();
     const a=i<61?1.611+(i+t)/61*.415:2.451+(i-61+t)/44*.407;
     const [x,,z]=road(a,1.131+(.032+.064*Math.max(0,Math.cos((a-1.621)*5.7)))*v);
     const s=1.069+.18*sin(i*8)+.108*cos(a*39);
     stem(fixed,x,.818,z,(v-.5)*1.42,s,s*(.9+.16*cos(i*11)),s,
       ['#fff9cb','#ffeeb5','#ffffe6'][i%3])
   }
   for(const {shape,instances,coat} of models){
     if(!instances.length)continue;
     const batch=new T.InstancedMesh(shape,coat,instances.length);
     batch.castShadow=batch.receiveShadow=true;
     instances.forEach(({transform,tint},i)=>{
       batch.setMatrixAt(i,transform);batch.setColorAt(i,new T.Color(tint))
     });
     instances[0].parent.add(batch)
   }
 }
 return {tree,bush,canola}
}
